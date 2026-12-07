import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Select, ToggleButton } from '@fluentui/react-components';
import { DEMO_ROLLEN, useApp, type DemoRol } from '../state/store';
import { fmtDatum, VANDAAG } from '../lib/datum';
import { menuVoor } from './navigatie';

export function AppShell() {
  const { rol, ik, setRol, reset, meld } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [taal, setTaal] = useState<'NL' | 'EN'>('NL');
  const menu = menuVoor(rol);
  const start = DEMO_ROLLEN.find((r) => r.id === rol)!.start;

  // Elk scherm begint bovenaan.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const wisselRol = (nieuw: DemoRol) => {
    setRol(nieuw);
    setMenuOpen(false);
    navigate(DEMO_ROLLEN.find((r) => r.id === nieuw)!.start);
  };

  // Het langste passende pad is het actieve menu-item (zodat /beheer niet bij elke beheerpagina oplicht).
  const paden = menu.flatMap((g) => g.items.map((i) => i.pad));
  const actief = paden.filter((p) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b.length - a.length)[0];

  return (
    <div className="shell">
      <header className="kopbalk">
        <Button className="menuknop" appearance="outline" size="small" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          Menu
        </Button>
        <Link to={start} className="woordmerk">
          Visser &amp; Visser <span>University</span>
        </Link>
        <span className="label">Mock-up, demodatum {fmtDatum(VANDAAG)}</span>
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
        <span className="klein">
          <span className="vet">{ik.naam}</span>
        </span>
        <div className="rij" role="group" aria-label="Taal (placeholder)">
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
          Demo resetten
        </Button>
      </header>
      <div className="shell-body">
        <nav className={`zijmenu${menuOpen ? ' zijmenu--open' : ''}`} aria-label="Hoofdmenu">
          {menu.map((groep) => (
            <div className="zijmenu__groep" key={groep.titel}>
              <div className="zijmenu__kop">{groep.titel}</div>
              {groep.items.map((item) => (
                <NavLink
                  key={item.id}
                  to={item.pad}
                  onClick={() => setMenuOpen(false)}
                  className={`${item.sub ? 'sub' : ''}${actief === item.pad ? ' actief' : ''}`}
                  aria-current={actief === item.pad ? 'page' : undefined}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <main className="inhoud">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
