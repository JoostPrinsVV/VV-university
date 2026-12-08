/** Vaste demodatum, zodat termijnen in de dummydata altijd kloppen. */
export const VANDAAG = '2026-12-07';
export const NU = `${VANDAAG}T12:45:00`;

const DAG = 24 * 60 * 60 * 1000;

function alsDatum(iso: string): Date {
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
}

/** Aantal dagen van de demodatum tot de gegeven datum (negatief = verleden). */
export function dagenTot(iso: string): number {
  return Math.round((alsDatum(iso.slice(0, 10)).getTime() - alsDatum(VANDAAG).getTime()) / DAG);
}

export function maandenGeleden(iso: string): number {
  const d = alsDatum(iso);
  const v = alsDatum(VANDAAG);
  return (v.getFullYear() - d.getFullYear()) * 12 + (v.getMonth() - d.getMonth()) - (v.getDate() < d.getDate() ? 1 : 0);
}

export function plusDagen(iso: string, dagen: number): string {
  const d = alsDatum(iso.slice(0, 10));
  d.setDate(d.getDate() + dagen);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function plusMaanden(iso: string, maanden: number): string {
  const d = alsDatum(iso.slice(0, 10));
  d.setMonth(d.getMonth() + maanden);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const datumFmt =new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
const dagFmt = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
const tijdFmt = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' });

export function fmtDatum(iso: string | null | undefined): string {
  return iso ? datumFmt.format(alsDatum(iso)) : 'Niet bekend';
}

export function fmtDag(iso: string): string {
  return dagFmt.format(alsDatum(iso));
}

export function fmtTijd(iso: string): string {
  return tijdFmt.format(alsDatum(iso));
}

/** "ma 7 dec, 13:00–17:00" */
export function fmtMoment(start: string, eind: string): string {
  return `${fmtDag(start)}, ${fmtTijd(start)}–${fmtTijd(eind)}`;
}

/** "over 14 dagen", "vandaag", "3 dagen te laat" */
export function fmtTermijn(iso: string): string {
  const d = dagenTot(iso);
  if (d === 0) return 'vandaag';
  if (d === 1) return 'morgen';
  if (d > 1) return `over ${d} dagen`;
  if (d === -1) return '1 dag te laat';
  return `${-d} dagen te laat`;
}

export function isVandaag(iso: string): boolean {
  return iso.slice(0, 10) === VANDAAG;
}

export function fmtEuro(bedrag: number): string {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(bedrag);
}
