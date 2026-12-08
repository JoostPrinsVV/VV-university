// Certificaten: afgeleid van de leerrecords, zodat er één bron van waarheid blijft (LO-16, LO-17).
import type { Catalogusitem, Db, Id, Leerrecord, Persoon } from '../data';
import { normaliseerNummer } from '../lib/certificaat';
import { dagenTot, fmtDatum, plusMaanden } from '../lib/datum';
import { itemVan, teamVan, type Toon } from './selectors';
import type { DemoRol } from './store';

export type Certificaatsoort = 'Diploma' | 'Certificaat' | 'Deelnamebewijs' | 'Extern certificaat';
export type Certificaatstatus = 'geldig' | 'verloopt' | 'verlopen' | 'vervangen';

export interface Certificaat {
  record: Leerrecord;
  item: Catalogusitem | undefined;
  soort: Certificaatsoort;
  /** Laatste dag waarop het bewijs geldig is; null als het niet verloopt. */
  geldigTot: string | null;
  status: Certificaatstatus;
  toon: Toon;
  label: string;
}

/** Dagen vóór de verloopdatum waarop een bewijs aandacht vraagt. */
const BINNENKORT = 30;

export const certificaatPad = (recordId: Id): string => `/leerdossier/certificaat/${recordId}`;
export const controlePad = (nummer: string): string => `/controleer/${nummer}`;

/** Een record heeft een bewijs als V&V University er een uitgaf of als de medewerker er zelf een uploadde. */
export const heeftBewijs = (record: Leerrecord): boolean => Boolean(record.certificaatnummer) || (record.bronType === 'extern' && Boolean(record.bewijsDocument));

export function certificaatVan(db: Db, record: Leerrecord): Certificaat {
  const item = record.bronType === 'item' ? itemVan(db, record.bronId) : undefined;
  const soort: Certificaatsoort =
    record.bronType === 'extern' ? 'Extern certificaat' : item?.type === 'leerlijn' ? 'Diploma' : item?.toets ? 'Certificaat' : 'Deelnamebewijs';
  const geldigTot = item?.geldigheidMaanden ? plusMaanden(record.datum, item.geldigheidMaanden) : null;
  // Een nieuwere afronding van hetzelfde item vervangt het oude bewijs.
  const vervangen = record.bronType === 'item' && db.leerrecords.some(
    (r) => r.id !== record.id && r.persoonId === record.persoonId && r.bronType === 'item' && r.bronId === record.bronId && r.datum > record.datum,
  );
  const resterend = geldigTot ? dagenTot(geldigTot) : null;

  if (vervangen) return { record, item, soort, geldigTot, status: 'vervangen', toon: 'neutraal', label: 'Vervangen door een nieuwer bewijs' };
  if (resterend !== null && resterend < 0) return { record, item, soort, geldigTot, status: 'verlopen', toon: 'te-laat', label: `Verlopen op ${fmtDatum(geldigTot)}` };
  if (resterend !== null && resterend <= BINNENKORT) return { record, item, soort, geldigTot, status: 'verloopt', toon: 'let-op', label: `Verloopt op ${fmtDatum(geldigTot)}` };
  return { record, item, soort, geldigTot, status: 'geldig', toon: 'goed', label: geldigTot ? `Geldig tot ${fmtDatum(geldigTot)}` : 'Geldig' };
}

const VOLGORDE: Record<Certificaatstatus, number> = { verloopt: 0, verlopen: 1, geldig: 2, vervangen: 3 };

/** Alle bewijzen van een persoon; wat aandacht vraagt staat vooraan, daarna de nieuwste eerst. */
export function certificatenVan(db: Db, persoonId: Id): Certificaat[] {
  return db.leerrecords
    .filter((r) => r.persoonId === persoonId && heeftBewijs(r))
    .map((r) => certificaatVan(db, r))
    .sort((a, b) => VOLGORDE[a.status] - VOLGORDE[b.status] || b.record.datum.localeCompare(a.record.datum));
}

/** Zoekt een bewijs op het nummer dat een derde invoert. */
export function zoekCertificaat(db: Db, invoer: string): Certificaat | undefined {
  const nummer = normaliseerNummer(invoer);
  const record = nummer ? db.leerrecords.find((r) => r.certificaatnummer === nummer) : undefined;
  return record ? certificaatVan(db, record) : undefined;
}

/** Laatste bewijs van een persoon voor een item, bijvoorbeeld voor de knop op de itempagina. */
export function laatsteBewijs(db: Db, persoonId: Id, itemId: Id): Leerrecord | undefined {
  return db.leerrecords
    .filter((r) => r.persoonId === persoonId && r.bronType === 'item' && r.bronId === itemId && r.certificaatnummer)
    .sort((a, b) => a.datum.localeCompare(b.datum))
    .pop();
}

const BEHEERROLLEN: DemoRol[] = ['hrLo', 'functioneelBeheerder'];

/** Een bewijs is van de medewerker zelf; mentor, leidinggevende en HR kijken mee (RR-01). */
export function magCertificaatZien(db: Db, rol: DemoRol, ik: Persoon, record: Leerrecord): boolean {
  if (record.persoonId === ik.id) return true;
  if (BEHEERROLLEN.includes(rol)) return true;
  if (rol === 'leidinggevende' || rol === 'mentor') return teamVan(db, ik.id, rol).some((p) => p.id === record.persoonId);
  return false;
}
