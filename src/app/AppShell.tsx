import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger, Select } from '@fluentui/react-components';
import { Avatar, Leeg, Pagina } from '../components/ui';
import { DEMO_ROLLEN, useApp, type DemoRol } from '../state/store';
import { fmtDatum, VANDAAG } from '../lib/datum';
import { functieNaam, voorkeurenVan } from '../state/selectors';
import { LOKAAL_BEELDMERK, LOKALE_LOGOS } from '../theme/huisstijlLokaal';
import { Meldingen } from './Meldingen';
import { magOpenen, menuVoor } from './navigatie';
import { Zoekpalet } from './Zoekpalet';

const smalScherm = () => window.matchMedia('(max-width: 900px)').matches;

/** Snelkoppelingen voor de onderbalk op een smal scherm, in volgorde van voorkeur. */
const ONDERBALK = ['/start', '/team', '/beheer', '/ontdekken', '/agenda', '/extern/sessie', '/welkom'];

export function AppShell() {
  const { db, rol, ik, setRol, reset, meld } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(() => !smalScherm());
  const [dicht, setDicht] = useState<Record<string, boolean>>({});
  // Bewaard in de browser: bij een opname blijven de ID's ook na herladen verborgen.
  const [eisen, setEisen] = useState(() => localStorage.getItem('vv-university-eisen') !== 'verborgen');
  useEffect(() => {
    localStorage.setItem('vv-university-eisen', eisen ? 'zichtbaar' : 'verborgen');
  }, [eisen]);
  const [zoeken, setZoeken] = useState(false);
  // Het beeldmerk staat alleen lokaal; ontbreekt het bestand, dan blijft het woordmerk tekst.
  const [beeldmerk, setBeeldmerk] = useState(LOKAAL_BEELDMERK);
  // Het logo van de University: het eerste bestand dat lokaal bestaat. Bij een fout proberen we het volgende.
  const [logoIndex, setLogoIndex] = useState(0);
  const logo = LOKALE_LOGOS[logoIndex];
  const menu = menuVoor(rol);
  const start = DEMO_ROLLEN.find((r) => r.id === rol)!.start;
  const opProfiel = pathname === '/profiel' || pathname.startsWith('/profiel/');
  const rustig = voorkeurenVan(db, ik.id).minderBeweging;

  // Elk scherm begint bovenaan; op een smal scherm sluit de lade na een keuze.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (smalScherm()) setMenuOpen(false);
  }, [pathname]);

  // Wissel je van smal naar breed scherm (of andersom), dan volgt het menu.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const volg = () => setMenuOpen(!media.matches);
    media.addEventListener('change', volg);
    return () => media.removeEventListener('change', volg);
  }, []);

  // Ctrl+K (of Cmd+K) opent het zoekpalet.
  useEffect(() => {
    const toets = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setZoeken(true);
      }
    };
    window.addEventListener('keydown', toets);
    return () => window.removeEventListener('keydown', toets);
  }, []);

  const wisselRol = (nieuw: DemoRol) => {
    setRol(nieuw);
    navigate(DEMO_ROLLEN.find((r) => r.id === nieuw)!.start);
  };

  // Het langste passende pad is het actieve menu-item (zodat /beheer niet bij elke beheerpagina oplicht).
  const items = menu.flatMap((g) => g.items);
  const paden = items.map((i) => i.pad);
  const actief = paden.filter((p) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0];
  // Zit je op een subpagina, dan licht het hoofditem erboven op en krijgt de subpagina een omlijning.
  const actiefItem = items.find((i) => i.pad === actief);
  const hoofdVanActief = actiefItem?.sub ? items.slice(0, items.indexOf(actiefItem)).reverse().find((i) => !i.sub)?.pad : undefined;
  const snel = ONDERBALK.flatMap((pad) => items.filter((i) => i.pad === pad)).slice(0, 3);

  return (
    <div className={`shell${menuOpen ? '' : ' shell--menu-dicht'}${eisen ? '' : ' shell--zonder-eisen'}${rustig ? ' shell--rustig' : ''}`}>
      <aside className={`zijmenu${logo?.opLicht ? ' zijmenu--logo-licht' : ''}`}>
        <div className="zijmenu__binnen">
          <Link to={start} className="woordmerk">
            {logo ? (
              <img
                className="woordmerk__logo"
                src={logo.src}
                alt="Visser & Visser University"
                onError={() => setLogoIndex((i) => i + 1)}
              />
            ) : (
              <>
                {beeldmerk && <img className="woordmerk__beeld" src={beeldmerk} alt="" onError={() => setBeeldmerk(null)} />}
                <span className="woordmerk__tekst">Visser &amp; Visser <span>University</span></span>
              </>
            )}
          </Link>
          <nav aria-label="Hoofdmenu">
            {menu.map((groep) => {
              const open = !dicht[groep.titel];
              return (
                <div key={groep.titel}>
                  <button type="button" className="zijmenu__kop" aria-expanded={open} onClick={() => setDicht((d) => ({ ...d, [groep.titel]: open }))}>
                    {groep.titel}
                    <span className="chevron" aria-hidden="true" />
                  </button>
                  <div className={`vouw${open ? '' : ' vouw--dicht'}`}>
                    <div className="zijmenu__links">
                      {groep.items.map((item) => {
                        const hier = actief === item.pad;
                        const klasse = [item.sub ? 'sub' : '', hier && item.sub ? 'actief-sub' : '', (hier && !item.sub) || hoofdVanActief === item.pad ? 'actief' : ''];
                        return (
                          <NavLink key={item.id} to={item.pad} className={klasse.filter(Boolean).join(' ')} aria-current={hier ? 'page' : undefined}>
                            {item.label}
                          </NavLink>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>
          <Link
            to="/profiel"
            className={`zijmenu__ik${opProfiel ? ' zijmenu__ik--actief' : ''}`}
            aria-current={opProfiel ? 'page' : undefined}
            aria-label={`${ik.naam}: open je profiel en instellingen`}
          >
            <Avatar naam={ik.naam} />
            <div className="zijmenu__naam">
              <div className="vet">{ik.naam}</div>
              <div className="klein">{ik.functieId ? functieNaam(db, ik) : DEMO_ROLLEN.find((r) => r.id === rol)!.label}</div>
            </div>
            <span className="pijl pijl--rechts" aria-hidden="true" />
          </Link>
        </div>
      </aside>
      <div className="shell__overlay" aria-hidden="true" onClick={() => setMenuOpen(false)} />

      <div className="hoofd">
        <header className="kopbalk">
          <button
            type="button"
            className="menuknop"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Klap het menu in' : 'Klap het menu uit'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="hamburger" aria-hidden="true"><span /><span /><span /></span>
          </button>
          <button type="button" className="zoekknop" onClick={() => setZoeken(true)}>
            <span>Zoek een scherm of training</span>
            <span className="toets" aria-hidden="true">Ctrl K</span>
          </button>
          <div className="kopbalk__ruimte" />
          <label className="kopbalk__rol">
            <span>Bekijk als</span>
            <Select size="small" value={rol} onChange={(_, d) => wisselRol(d.value as DemoRol)} aria-label="Rol wisselen">
              {DEMO_ROLLEN.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </Select>
          </label>
          <Meldingen />
          <Menu>
            <MenuTrigger disableButtonEnhancement>
              <Button size="small" appearance="outline" className="alleen-breed">Demo</Button>
            </MenuTrigger>
            <MenuPopover>
              <MenuList>
                <MenuItem disabled>Mock-up · demodatum {fmtDatum(VANDAAG)}</MenuItem>
                <MenuItem onClick={() => setEisen((e) => !e)}>{eisen ? 'Verberg de eisen-ID’s' : 'Toon de eisen-ID’s'}</MenuItem>
                <MenuItem onClick={() => navigate('/profiel/voorkeuren')}>Taal en voorkeuren</MenuItem>
                <MenuItem
                  onClick={() => {
                    reset();
                    meld('De demodata staan weer op de beginstand.', 'info');
                  }}
                >
                  Reset de demo
                </MenuItem>
              </MenuList>
            </MenuPopover>
          </Menu>
        </header>
        <main className="inhoud">
          <div key={pathname} className="pagina-in">
            {magOpenen(rol, pathname) ? (
              <Outlet />
            ) : (
              <Pagina id="Geen toegang" titel="Dit scherm hoort niet bij je rol" eisen="RR-01, RR-03">
                <Leeg>
                  Rechten volgen uit je rollen. Dit scherm is er voor een andere rol dan {DEMO_ROLLEN.find((r) => r.id === rol)!.label.toLowerCase()}.{' '}
                  <Link to={DEMO_ROLLEN.find((r) => r.id === rol)!.start}>Ga naar je startscherm</Link>.
                </Leeg>
              </Pagina>
            )}
          </div>
        </main>
      </div>

      {/* Smal scherm: zwevende balk met de belangrijkste bestemmingen. */}
      <nav className="onderbalk" aria-label="Snel naar">
        {snel.map((item) => (
          <Link key={item.id} to={item.pad} className={actief === item.pad ? 'actief' : ''} aria-current={actief === item.pad ? 'page' : undefined}>
            {item.label.replace('Teamoverzicht', 'Team').replace('Mijn sessie', 'Sessie')}
          </Link>
        ))}
        <button type="button" onClick={() => setZoeken(true)}>Zoek</button>
        <button type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>Menu</button>
      </nav>

      <Zoekpalet open={zoeken} sluit={() => setZoeken(false)} />
    </div>
  );
}
