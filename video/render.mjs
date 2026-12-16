// Rendert commercial.html beeld voor beeld naar een mp4 (H.264), zonder ffmpeg:
// Edge tekent elk beeld op een vaste tijd, en codeert het daarna met de ingebouwde encoder.
//
//   node render.mjs                     hele video, 30 beelden per seconde
//   node render.mjs --fps 60            vloeiender, duurt twee keer zo lang
//   node render.mjs --stills 2,6.5,12   losse beelden als png, om te controleren
//   node render.mjs --van 8 --tot 14    alleen een stuk
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const WORTEL = path.resolve(HIER, '..');
const UIT = path.join(HIER, 'uit');
fs.mkdirSync(UIT, { recursive: true });

const arg = (naam, standaard) => { const i = process.argv.indexOf('--' + naam); return i > 0 ? process.argv[i + 1] : standaard; };
const FPS = +arg('fps', 30);
const STILLS = arg('stills', '');
const NAAM = arg('uit', 'vv-university-commercial');
const B = 1920, H = 1080;

// Kleine bestandsserver op de hoofdmap, zodat de pagina op localhost draait (nodig voor de encoder).
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const bestand = path.join(WORTEL, decodeURIComponent(req.url.split('?')[0]));
  if (!bestand.startsWith(WORTEL) || !fs.existsSync(bestand) || fs.statSync(bestand).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPEN[path.extname(bestand)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(bestand).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASIS = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: B, height: H }, deviceScaleFactor: 1 });
const pagina = await ctx.newPage();
pagina.on('pageerror', (e) => console.error('paginafout:', e.message));
await pagina.goto(`${BASIS}/video/commercial.html?render`);
await pagina.evaluate(() => window.klaar);
const DUUR = await pagina.evaluate(() => window.DUUR);

// Rechtstreeks via het protocol van de browser: verliesvrij, en veel sneller dan de gewone schermafdruk.
const cdp = await ctx.newCDPSession(pagina);
const schiet = async (t) => {
  await pagina.evaluate((s) => window.seek(s), t);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
  return data; // base64
};

if (STILLS) {
  for (const t of STILLS.split(',').map(Number)) {
    const naam = path.join(UIT, `still-${t.toFixed(2).padStart(5, '0')}.png`);
    fs.writeFileSync(naam, Buffer.from(await schiet(t), 'base64'));
    console.log('still', t);
  }
  await browser.close(); server.close();
  process.exit(0);
}

const VAN = +arg('van', 0), TOT = +arg('tot', DUUR);
const aantal = Math.round((TOT - VAN) * FPS);

// De encoder draait in een tweede tabblad.
const enc = await ctx.newPage();
enc.on('pageerror', (e) => console.error('encoderfout:', e.message));
await enc.goto(`${BASIS}/video/encoder.html`);
await enc.evaluate(({ B, H, FPS }) => window.begin(B, H, FPS), { B, H, FPS });

const start = Date.now();
for (let i = 0; i < aantal; i++) {
  const b64 = await schiet(VAN + i / FPS);
  await enc.evaluate(({ b64, i }) => window.beeld(b64, i), { b64, i });
  if (i % FPS === 0) process.stdout.write(`\r${(i / FPS).toFixed(0)} van ${(aantal / FPS).toFixed(0)} s  (${((Date.now() - start) / 1000).toFixed(0)} s bezig)   `);
}
await enc.evaluate(() => window.sluitBeeld());
const DEEL = 6 * 1024 * 1024;
const schrijf = async (bestand, geluidsduur) => {
  const grootte = await enc.evaluate((d) => window.verpak(d), geluidsduur);
  const doel = path.join(UIT, bestand);
  const fd = fs.openSync(doel, 'w');
  for (let van = 0; van < grootte; van += DEEL) {
    const b64 = await enc.evaluate(({ van, DEEL }) => window.deel(van, DEEL), { van, DEEL });
    fs.writeSync(fd, Buffer.from(b64, 'base64'));
  }
  fs.closeSync(fd);
  console.log(`\n${doel} (${(grootte / 1e6).toFixed(1)} MB)`);
};
const heel = VAN === 0 && TOT === DUUR;
await schrijf(`${NAAM}${heel ? '-zonder-geluid' : '-deel'}.mp4`, 0);
// De soundtrack loopt gelijk met de scènes, dus alleen bij de hele video.
if (heel) await schrijf(`${NAAM}.mp4`, DUUR);
// Proef: een los stuk met geluid, om de audio-encoder te testen zonder de hele video te renderen.
if (!heel && process.argv.includes('--proefgeluid')) await schrijf(`${NAAM}-proef.mp4`, DUUR);
console.log(`klaar: ${aantal} beelden in ${((Date.now() - start) / 1000).toFixed(0)} s`);
await browser.close();
server.close();
