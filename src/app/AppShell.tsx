import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Select, ToggleButton } from '@fluentui/react-components';
import { DEMO_ROLLEN, useApp, type DemoRol } from '../state/store';
import { fmtDatum, VANDAAG } from '../lib/datum';
import { functieNaam } from '../state/selectors';
import { Meldingen } from './Meldingen';
import { menuVoor } from './navigatie';

const smalScherm = () => window.matchMedia('(max-width: 900px)').matches;

export function AppShell() {
  const { db, rol, ik, setRol, reset, meld } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(() => !smalScherm());
  const [dicht, setDicht] = useState<Record<string, boolean>>({});
  const [eisen, setEisen] = useState(true);
  const [taal, setTaal] = useState<'NL' | 'EN'>('NL');
  const menu = menuVoor(rol);
  const start = DEMO_ROLLEN.find((r) => r.id === rol)!.start;
  const initialen = ik.naam.split(' ').filter((deel) => /^[A-Z]/.test(deel)).map((deel) => deel[0]).slice(0, 2).join('');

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

  const wisselRol = (nieuw: DemoRol) => {
    setRol(nieuw);
    navigate(DEMO_ROLLEN.find((r) => r.id === nieuw)!.start);
  };

  // Het langste passende pad is het actieve menu-item (zodat /beheer niet bij elke beheerpagina oplicht).
  const paden = menu.flatMap((g) => g.items.map((i) => i.pad));
  const actief = paden.filter((p) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0];

  return (
    <div className={`shell${menuOpen ? '' : ' shell--menu-dicht'}${eisen ? '' : ' shell--zonder-eisen'}`}>
      <aside className="zijmenu">
        <div className="zijmenu__binnen">
          <Link to={start} className="woordmerk">
            Visser &amp; Visser <span>University</span>
          </Link>
          <nav aria-label="Hoofdmenu">
            {menu.map((groep) => {
              const open = !dicht[groep.titel];
              return (
                <div key={groep.titel}>
                  <button
                    type="button"
                    className="zijmenu__kop"
                    aria-expanded={open}
                    onClick={() => setDicht((d) => ({ ...d, [groep.titel]: open }))}
                  >
                    {groep.titel}
                    <span className="chevron" aria-hidden="true" />
                  </button>
                  <div className={`vouw${open ? '' : ' vouw--dicht'}`}>
                    <div className="zijmenu__links">
                      {groep.items.map((item) => (
                        <NavLink
                          key={item.id}
                          to={item.pad}
                          className={`${item.sub ? 'sub' : ''}${actief === item.pad ? ' actief' : ''}`}
                          aria-current={actief === item.pad ? 'page' : undefined}
                        >
                          {item.label}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>
          <div className="zijmenu__ik">
            <span className="avatar" aria-hidden="true">{initialen}</span>
            <div>
              <div className="vet">{ik.naam}</div>
              <div className="klein">{ik.functieId ? functieNaam(db, ik) : DEMO_ROLLEN.find((r) => r.id === rol)!.label}</div>
            </div>
          </div>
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
          <span className="label">Mock-up · {fmtDatum(VANDAAG)}</span>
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
          <ToggleButton size="small" appearance="subtle" checked={eisen} onClick={() => setEisen((e) => !e)} title="Toon of verberg de scherm- en eisen-ID's uit het ontwerpdocument">
            Eisen-ID&rsquo;s
          </ToggleButton>
          <div className="kopbalk__taal" role="group" aria-label="Taal (placeholder)">
            {(['NL', 'EN'] as const).map((t) => (
              <ToggleButton
                key={t}
                size="small"
                appearance="subtle"
                checked={taal === t}
                onClick={() => {
                  setTaal(t);
                  if (t === 'EN') meld('Engels is in de mock-up nog niet beschikbaar (NF-04).', 'info');
                }}
              >
                {t}
              </ToggleButton>
            ))}
          </div>
          <Button
            size="small"
            appearance="outline"
            onClick={() => {
              reset();
              meld('De demodata staan weer op de beginstand.', 'info');
            }}
          >
            Reset demo
          </Button>
        </header>
        <main className="inhoud">
          <div key={pathname} className="pagina-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
