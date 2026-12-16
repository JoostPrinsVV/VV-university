// Legt echte schermen van de mock-up vast als lagen voor de commercial:
// per scherm het hele beeld, het menu, de kopbalk, de inhoud over de volle hoogte en losse kaarten.
// Vereist: de ontwikkelserver op http://localhost:5173 (npm run dev in de hoofdmap).
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASIS = 'http://localhost:5173/';
const UIT = new URL('./schermen/', import.meta.url);
fs.mkdirSync(UIT, { recursive: true });
const pad = (naam) => new URL(naam, UIT).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const manifest = {};
const VERBERG_SCHIL = '.zijmenu, .kopbalk, .onderbalk, .zweefbalk { visibility: hidden !important; }';

async function nieuweContext(browser, opties) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', ...opties });
  // Eisen-ID's uit: de commercial toont het product, niet het ontwerpdocument.
  await ctx.addInitScript(() => localStorage.setItem('vv-university-eisen', 'verborgen'));
  return ctx;
}

async function klaar(p) {
  await p.waitForSelector('main h1');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(700);
  await p.evaluate(() => window.scrollTo(0, 0));
}

/** Legt één scherm vast. `los` is een lijst [sleutel, selector, maximum]. */
async function leg(p, naam, route, los = []) {
  await p.goto(BASIS + route);
  await klaar(p);
  // De zwevende balk onderaan (bijvoorbeeld op het bewijs) zou over de losse kaarten vallen.
  await p.addStyleTag({ content: '.zweefbalk { display: none !important; }' });
  const info = { route, los: {} };
  await p.screenshot({ path: pad(`${naam}.png`) });
  await p.locator('.zijmenu').screenshot({ path: pad(`${naam}-menu.png`), omitBackground: true });
  await p.locator('.kopbalk').screenshot({ path: pad(`${naam}-kop.png`), omitBackground: true });
  info.maten = await p.evaluate(() => {
    const r = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; };
    return { venster: { w: innerWidth, h: innerHeight }, menu: r('.zijmenu'), kop: r('.kopbalk'), main: r('main') };
  });
  // Losse kaarten, met doorzichtige achtergrond, voor de zwevende lagen.
  for (const [sleutel, selector, max = 1] of los) {
    const alle = p.locator(selector);
    const n = Math.min(max, await alle.count());
    info.los[sleutel] = [];
    for (let i = 0; i < n; i++) {
      const el = alle.nth(i);
      const vak = await el.boundingBox();
      if (!vak || vak.width < 4 || vak.height < 4) continue;
      const bestand = `${naam}-${sleutel}-${i}.png`;
      await el.screenshot({ path: pad(bestand), omitBackground: true });
      info.los[sleutel].push({ bestand, w: Math.round(vak.width), h: Math.round(vak.height) });
    }
  }
  // De inhoud over de volle hoogte, zonder de zwevende schil eroverheen.
  await p.evaluate(() => window.scrollTo(0, 0));
  const stijl = await p.addStyleTag({ content: VERBERG_SCHIL });
  await p.locator('main').screenshot({ path: pad(`${naam}-main.png`) });
  await stijl.evaluate((s) => s.remove());
  manifest[naam] = info;
  console.log('vastgelegd', naam, `${Math.round(info.maten.main.h)} px hoog`, Object.entries(info.los).map(([k, v]) => `${k}:${v.length}`).join(' '));
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });

// ---------- Desktop: 1440 x 900, dubbele scherpte ----------
const ctx = await nieuweContext(browser, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto(BASIS + '#/start');
await klaar(p);

// Sanne legt een richting vast, zodat Ontdekken ook het aanbod bij haar volgende stap toont.
await p.goto(BASIS + '#/ontwikkeling/loopbaan/stap');
await klaar(p);
await p.getByRole('button', { name: 'Leg vast als je richting' }).click();
await p.waitForTimeout(5000); // tot de melding rechtsonder weg is

await leg(p, 'start', '#/start', [
  ['hero', '.paginakop--hero'],
  ['cijfer', '.herocijfer', 3],
  ['taken', 'main section.kaart', 1],
  ['taak', 'main section.kaart >> nth=0 >> ul.regels > li', 6],
]);
await leg(p, 'ontwikkeling', '#/ontwikkeling', [
  ['kaart', 'main .stapel--ruim > section.kaart', 3],
  ['doel', 'main .stapel--ruim > .stapel .raster--2 > *', 2],
]);
await leg(p, 'loopbaan', '#/ontwikkeling/loopbaan', [
  ['pad', 'main .stapel--ruim > section.kaart', 1],
  ['competentie', 'main .stapel--ruim > .stapel .raster--2 > *', 4],
]);
await leg(p, 'ontdekken', '#/ontdekken', [
  ['uitgelicht', 'main .stapel--ruim > a.itemkaart', 1],
  ['item', 'main .galerij a.itemkaart', 16],
]);
await leg(p, 'bewijs', '#/leerdossier/certificaat/lr-6', [['blad', '.certblad', 1]]);
await leg(p, 'leerdossier', '#/leerdossier', []);
await leg(p, 'studies', '#/studies', [
  ['melding', 'main .melding--te-laat', 1],
  ['curriculum', 'main .tabel-scroll', 1],
]);
await leg(p, 'feedback', '#/ontwikkeling/feedback', []);

// Mark, leidinggevende
await p.selectOption('.kopbalk select', 'leidinggevende');
await leg(p, 'team', '#/team', [
  ['kpi', 'main .kpi-kaart', 4],
  ['persoon', 'main .persoonkaart', 8],
]);

// Fatima, HR
await p.selectOption('.kopbalk select', 'hrLo');
await leg(p, 'beheer', '#/beheer', [
  ['kpi', 'main .kpi-kaart', 4],
  ['kaart', 'main .raster--2 > section.kaart', 2],
]);
await leg(p, 'rapportages', '#/beheer/rapportages', []);
await leg(p, 'facturen', '#/beheer/studies', [
  ['kpi', 'main .kpi-kaart', 4],
  ['kaart', 'main .stapel--ruim > section.kaart', 1],
]);
await leg(p, 'regels', '#/beheer/toewijzingsregels', [['kaart', 'main .stapel--ruim > section.kaart', 1]]);
await ctx.close();

// ---------- Telefoon: 390 x 844 ----------
const mctx = await nieuweContext(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const m = await mctx.newPage();
for (const [naam, route] of [['mobiel-start', '#/start'], ['mobiel-ontdekken', '#/ontdekken']]) {
  await m.goto(BASIS + route);
  await klaar(m);
  await m.screenshot({ path: pad(`${naam}.png`) });
  manifest[naam] = { route, maten: { venster: { w: 390, h: 844 } } };
  console.log('vastgelegd', naam);
}
await mctx.close();
await browser.close();

fs.writeFileSync(pad('manifest.json'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(pad('manifest.js'), `window.SCHERMEN = ${JSON.stringify(manifest)};\n`);
console.log('klaar:', Object.keys(manifest).length, 'schermen');
