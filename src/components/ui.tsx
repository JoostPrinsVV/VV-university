// Kleine gedeelde bouwstenen. Stijl komt uit theme/global.css en de V&V-tokens.
import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Toon } from '../state/selectors';

/** Kop van een scherm, met scherm-ID en de eisen die het scherm toont. `hero` geeft een donkerblauw contrastblok. */
export function Pagina({ id, titel, intro, eisen, acties, hero, children }: {
  id: string;
  titel: string;
  intro?: ReactNode;
  eisen: string;
  acties?: ReactNode;
  hero?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <div className={`paginakop${hero ? ' paginakop--hero' : ''}`}>
        <div className="paginakop__rij">
          <h1 className="heading">{titel}</h1>
          {acties && <div className="rij">{acties}</div>}
        </div>
        {intro && <p>{intro}</p>}
        <div className="eisen" aria-label="Scherm en eisen uit het ontwerpdocument">
          <span className="eis eis--scherm">{id}</span>
          {eisen.split(',').map((e) => (
            <span className="eis" key={e}>{e.trim()}</span>
          ))}
        </div>
      </div>
      <div className="stapel stapel--ruim">{children}</div>
    </>
  );
}

/** Kaart; met `inklapbaar` vouwt de inhoud open en dicht via de titel. */
export function Kaart({ titel, extra, variant, children, className = '', inklapbaar, dicht }: {
  titel?: ReactNode;
  extra?: ReactNode;
  variant?: 'subtiel' | 'inverse';
  children: ReactNode;
  className?: string;
  inklapbaar?: boolean;
  dicht?: boolean;
}) {
  const [open, setOpen] = useState(!dicht);
  const id = useId();
  const klasse = `kaart${variant ? ` kaart--${variant}` : ''} ${className}`;

  if (!inklapbaar) {
    return (
      <section className={klasse}>
        {(titel || extra) && (
          <div className="kaart__kop">
            {titel && <h2 className="subheading">{titel}</h2>}
            {extra}
          </div>
        )}
        {children}
      </section>
    );
  }

  return (
    <section className={klasse}>
      <div className="kaart__kop">
        <h2 className="subheading">
          <button type="button" className="kaart__vouwknop" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
            {titel}
            <span className="chevron" aria-hidden="true" />
          </button>
        </h2>
        {extra}
      </div>
      <div id={id} className={`vouw${open ? '' : ' vouw--dicht'}`}>
        <div className="vouw__inhoud">{children}</div>
      </div>
    </section>
  );
}

export function Status({ toon, children }: { toon: Toon; children: ReactNode }) {
  return <span className={`status status--${toon}`}>{children}</span>;
}

export function Label({ children, verplicht }: { children: ReactNode; verplicht?: boolean }) {
  return <span className={`label${verplicht ? ' label--verplicht' : ''}`}>{children}</span>;
}

/** Mededeling in een getint vlak. */
export function Melding({ toon = 'info', children }: { toon?: Exclude<Toon, 'neutraal'>; children: ReactNode }) {
  return (
    <div className={`melding melding--${toon}`} role={toon === 'te-laat' ? 'alert' : 'status'}>
      <div>{children}</div>
    </div>
  );
}

/** AI-functies zijn in de mock-up alleen gelabelde suggesties (AI adviseert, mens beslist). */
export function AiLabel() {
  return <span className="ai-label">AI-suggestie</span>;
}

export function Voortgang({ pct, label, detail }: { pct: number; label?: string; detail?: string }) {
  return (
    <div className="voortgang">
      {(label || detail) && (
        <div className="voortgang__label">
          <span>{label}</span>
          <span>{detail ?? `${pct}%`}</span>
        </div>
      )}
      <div className="voortgang__baan" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Voortgang'}>
        <div className="voortgang__vulling" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Kpi({ waarde, label, toon, naar }: { waarde: ReactNode; label: string; toon?: Toon; naar?: string }) {
  const klasse = `kaart kpi-kaart${toon ? ` kpi-kaart--${toon}` : ''}`;
  const inhoud = (
    <>
      <div className="kpi">{waarde}</div>
      <div className="klein gedempt">{label}</div>
    </>
  );
  return naar ? (
    <Link to={naar} className={`${klasse} kaart--klik`}>{inhoud}</Link>
  ) : (
    <div className={klasse}>{inhoud}</div>
  );
}

export function Staaf({ label, waarde, max, tekst }: { label: string; waarde: number; max: number; tekst: string }) {
  return (
    <div className="staaf">
      <span>{label}</span>
      <div className="staaf__baan">
        <div className="staaf__vulling" style={{ width: `${Math.round((waarde / max) * 100)}%` }} />
      </div>
      <span className="klein">{tekst}</span>
    </div>
  );
}

export function Leeg({ children }: { children: ReactNode }) {
  return <p className="gedempt">{children}</p>;
}

export function Tabel({ koppen, children }: { koppen: ReactNode[]; children: ReactNode }) {
  return (
    <div className="tabel-scroll">
      <table className="tabel">
        <thead>
          <tr>
            {koppen.map((k, i) => (
              <th key={i} scope="col">{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
