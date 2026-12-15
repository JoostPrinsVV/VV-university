// Kleine gedeelde bouwstenen. Stijl komt uit theme/global.css en de V&V-tokens.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Toon } from '../state/selectors';

/** Een eis-ID in lopende tekst. Verdwijnt als de eisen-ID's in het demomenu zijn verborgen. */
export function Eis({ children }: { children: ReactNode }) {
  return <span className="eis-inline"> ({children})</span>;
}

const EIS_IN_TEKST = / \(((?:[A-Z]{2}-\d{2})(?:, [A-Z]{2}-\d{2})*)\)/;

/** Zet eis-ID's in een zin om naar <Eis>, zodat ze mee verbergen. */
function metEisen(tekst: string): ReactNode {
  const delen = tekst.split(EIS_IN_TEKST);
  if (delen.length === 1) return tekst;
  return delen.map((deel, i) => (i % 2 === 1 ? <Eis key={i}>{deel}</Eis> : deel));
}

/**
 * Kop van een scherm, met scherm-ID en de eisen die het scherm toont.
 * `hero` geeft een donkerblauw contrastblok, `heroInhoud` komt daarin, `boven` staat boven de kop (bijvoorbeeld een omslag).
 */
export function Pagina({ id, titel, intro, eisen, acties, hero, heroInhoud, boven, children }: {
  id: string;
  titel: string;
  intro?: ReactNode;
  eisen: string;
  acties?: ReactNode;
  hero?: boolean;
  heroInhoud?: ReactNode;
  boven?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      {boven}
      <div className={`paginakop${hero ? ' paginakop--hero' : ''}`}>
        <div className="paginakop__rij">
          <h1 className="heading">{titel}</h1>
          {acties && <div className="rij">{acties}</div>}
        </div>
        {intro && <p>{typeof intro === 'string' ? metEisen(intro) : intro}</p>}
        {heroInhoud}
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

/** Rondje met initialen; de kleur volgt uit de naam, zodat iemand overal dezelfde kleur heeft. */
export function Avatar({ naam, groot }: { naam: string; groot?: boolean }) {
  const initialen = naam.split(' ').filter((deel) => /^[A-Z]/.test(deel)).map((deel) => deel[0]).slice(0, 2).join('');
  const kleur = [...naam].reduce((som, teken) => som + teken.charCodeAt(0), 0) % 3;
  return <span className={`avatar avatar--${kleur}${groot ? ' avatar--groot' : ''}`} aria-hidden="true">{initialen}</span>;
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

/** Voortgang als ring: een pilaar die rond loopt. */
export function Ring({ pct, grootte = 72, label, tekst }: { pct: number; grootte?: number; label?: string; tekst?: ReactNode }) {
  return (
    <span className="ring" style={{ width: grootte, height: grootte }} role="img" aria-label={`${label ?? 'Voortgang'}: ${pct}%`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="ring__baan" cx="18" cy="18" r="15.5" pathLength={100} />
        {pct > 0 && <circle className="ring__vulling" cx="18" cy="18" r="15.5" pathLength={100} style={{ strokeDashoffset: 100 - pct }} />}
      </svg>
      <span className="ring__tekst" aria-hidden="true">{tekst ?? `${pct}%`}</span>
    </span>
  );
}

/** Getal dat optelt naar zijn waarde. Zonder beweging (of bij "minder beweging") staat de waarde er direct. */
export function Teller({ waarde, achter = '' }: { waarde: number; achter?: string }) {
  const [getoond, setGetoond] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setGetoond(waarde);
      return;
    }
    const duur = 700;
    const start = performance.now();
    let frame = 0;
    const stap = (nu: number) => {
      const deel = Math.min(1, (nu - start) / duur);
      setGetoond(Math.round(waarde * (1 - Math.pow(1 - deel, 3))));
      if (deel < 1) frame = requestAnimationFrame(stap);
    };
    frame = requestAnimationFrame(stap);
    // Vangnet: ook als de browser geen beeldjes tekent, staat de juiste waarde er.
    const vangnet = window.setTimeout(() => setGetoond(waarde), duur + 300);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(vangnet);
    };
  }, [waarde]);
  return <>{getoond.toLocaleString('nl-NL')}{achter}</>;
}

export function Kpi({ waarde, label, toon, naar }: { waarde: ReactNode; label: string; toon?: Toon; naar?: string }) {
  const klasse = `kaart kpi-kaart${toon ? ` kpi-kaart--${toon}` : ''}`;
  // Hele getallen (ook "77%" of "12 uur") tellen op.
  const telbaar = typeof waarde === 'number' && Number.isInteger(waarde) ? { getal: waarde, achter: '' }
    : typeof waarde === 'string' && /^\d+(%| uur)?$/.test(waarde) ? { getal: parseInt(waarde, 10), achter: waarde.replace(/^\d+/, '') }
    : null;
  const inhoud = (
    <>
      <div className="kpi">{telbaar ? <Teller waarde={telbaar.getal} achter={telbaar.achter} /> : waarde}</div>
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

/** Horizontale galerij: schuif met de knoppen, met de muis of met je vinger. */
export function Carrousel({ titel, extra, children }: { titel: ReactNode; extra?: ReactNode; children: ReactNode }) {
  const baan = useRef<HTMLDivElement>(null);
  const schuif = (richting: 1 | -1) => baan.current?.scrollBy({ left: richting * baan.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="carrousel">
      <div className="carrousel__kop">
        <h2 className="subheading">{titel}</h2>
        <div className="rij">
          {extra}
          <button type="button" className="rondknop" aria-label="Vorige" onClick={() => schuif(-1)}><span className="pijl pijl--links" aria-hidden="true" /></button>
          <button type="button" className="rondknop" aria-label="Volgende" onClick={() => schuif(1)}><span className="pijl pijl--rechts" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="carrousel__baan" ref={baan} tabIndex={0}>{children}</div>
    </section>
  );
}

/** Zwevende actiebalk onderaan een scherm; blijft in beeld terwijl je scrolt. */
export function Zweefbalk({ tekst, children }: { tekst?: ReactNode; children: ReactNode }) {
  return (
    <div className="zweefbalk" role="toolbar" aria-label="Acties">
      {tekst && <span className="zweefbalk__tekst">{tekst}</span>}
      <div className="zweefbalk__knoppen">{children}</div>
    </div>
  );
}

/** Datum als tegel: dagnummer groot, maand klein. */
export function Datumtegel({ iso, vandaag }: { iso: string; vandaag?: boolean }) {
  const d = new Date(iso);
  return (
    <span className={`datumtegel${vandaag ? ' datumtegel--nu' : ''}`} aria-hidden="true">
      <span className="datumtegel__dag">{d.getDate()}</span>
      <span>{new Intl.DateTimeFormat('nl-NL', { month: 'short' }).format(d).replace('.', '')}</span>
    </span>
  );
}

/**
 * Een groep vinkjes onder één kop. Gebruik hiervoor geen Field: die geeft al zijn vinkjes hetzelfde id,
 * waardoor een klik op een naam het eerste vinkje raakt en een schermlezer elk vinkje dezelfde naam geeft.
 */
export function Vinkgroep({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="vinkgroep">
      <span id={id} className="vinkgroep__label">{label}</span>
      {children}
      {hint && <span className="klein gedempt">{hint}</span>}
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
