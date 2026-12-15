// Studiekosten: terugbetaling bij uitdienst (SM-03) en budget per discipline en per medewerker (SM-14).
// De regeling en de bedragen zijn een voorstel; HR stelt ze in.
import type { Db, Factuur, Persoon, Studie } from '../data';
import { VANDAAG } from '../lib/datum';

/** Facturen die Visser & Visser betaalt of heeft betaald. */
const telt = (f: Factuur): boolean => f.status === 'vrijgegeven' || f.status === 'betaald';

const maandenTussen = (van: string, tot: string): number => {
  const a = new Date(`${van.slice(0, 10)}T00:00:00`);
  const b = new Date(`${tot.slice(0, 10)}T00:00:00`);
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0));
};

export interface Terugbetaling {
  /** Waarom er niets wordt terugbetaald; null als de regeling van toepassing is. */
  vrijgesteld: string | null;
  regels: { factuur: Factuur; maanden: number; terug: number }[];
  totaal: number;
}

/**
 * Wat de medewerker terugbetaalt bij uitdienst op de peildatum. Glijdende schaal: per factuur vervalt elke maand
 * een gelijk deel, tot na de ingestelde termijn niets meer openstaat. Verplichte scholing is vrijgesteld (art. 7:611a BW).
 */
export function terugbetaling(db: Db, studie: Studie, peildatum: string = VANDAAG): Terugbetaling {
  if (studie.verplichtVoorFunctie || !studie.studiekostenbeding) {
    return { vrijgesteld: 'Deze opleiding is verplicht voor de functie; een studiekostenbeding is dan niet toegestaan.', regels: [], totaal: 0 };
  }
  const termijn = db.instellingen.studie.terugbetaalMaanden;
  const regels = db.facturen
    .filter((f) => f.studieId === studie.id && telt(f))
    .map((factuur) => {
      const maanden = maandenTussen(factuur.datum, peildatum);
      return { factuur, maanden, terug: Math.round((factuur.bedrag * Math.max(0, termijn - maanden)) / termijn) };
    });
  return { vrijgesteld: null, regels, totaal: regels.reduce((som, r) => som + r.terug, 0) };
}

const besteedIn = (db: Db, jaar: number, studieIds: Set<string>): number =>
  db.facturen.filter((f) => studieIds.has(f.studieId) && telt(f) && f.datum.startsWith(String(jaar))).reduce((som, f) => som + f.bedrag, 0);

export interface Budgetregel {
  naam: string;
  budget: number;
  besteed: number;
  over: boolean;
}

/** Per discipline: het jaarbudget en wat er dit jaar is vrijgegeven of betaald. */
export function budgetPerDiscipline(db: Db, jaar: number): Budgetregel[] {
  return Object.entries(db.instellingen.studie.budgetPerDiscipline).map(([naam, budget]) => {
    const personen = new Set(db.personen.filter((p) => p.discipline === naam).map((p) => p.id));
    const besteed = besteedIn(db, jaar, new Set(db.studies.filter((s) => personen.has(s.persoonId)).map((s) => s.id)));
    return { naam, budget, besteed, over: besteed > budget };
  });
}

/** Per studie: de afgesproken kosten per jaar tegenover wat er dit jaar is vrijgegeven of betaald. */
export function budgetPerStudie(db: Db, jaar: number): (Budgetregel & { studie: Studie; persoon: Persoon | undefined })[] {
  return db.studies
    .filter((s) => s.status === 'actief' || s.status === 'afgerond')
    .map((studie) => {
      const besteed = besteedIn(db, jaar, new Set([studie.id]));
      return { studie, persoon: db.personen.find((p) => p.id === studie.persoonId), naam: studie.opleiding, budget: studie.kostenPerJaar, besteed, over: besteed > studie.kostenPerJaar };
    });
}

/** Begin van het lopende studiejaar: 1 september. */
export const studiejaarStart = (): string => {
  const jaar = Number(VANDAAG.slice(0, 4));
  return VANDAAG.slice(5) >= '09-01' ? `${jaar}-09-01` : `${jaar - 1}-09-01`;
};
