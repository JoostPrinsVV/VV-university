// Functieprofiel en loopbaanpad: wat een functie vraagt en wat een volgende functie daaraan toevoegt.
// Een hulpmiddel voor het gesprek. Het platform beoordeelt niet: er is geen score van de leidinggevende,
// geen percentage en geen rangorde (de beoordeling blijft in AFAS, PC-07).
import type { Catalogusitem, Db, Functie, Functieeis, Gesprek, Id, Leerdoel, Leerrecord, Loopbaanprofiel, Niveau, Persoon } from '../data';
import { dagenTot, fmtDatum } from '../lib/datum';
import { actieveCyclus, afrondstatus, heeftAfgerond, itemVan, matchendeItems, teamVan, type Toon } from './selectors';
import type { DemoRol } from './store';

export const LOOPBAAN_PAD = '/ontwikkeling/loopbaan';

export const functieVan = (db: Db, id: Id | null | undefined): Functie | undefined => db.functies.find((f) => f.id === id);

export const loopbaanprofielVan = (db: Db, persoonId: Id): Loopbaanprofiel | undefined =>
  db.loopbaanprofielen.find((p) => p.persoonId === persoonId);

/** Het hele pad waar een functie in zit, van de eerste tot de laatste stap. */
export function loopbaanpad(db: Db, functieId: Id | null | undefined): Functie[] {
  let eerste = functieVan(db, functieId);
  if (!eerste) return [];
  const gezien = new Set<Id>([eerste.id]);
  // Terug naar het begin van het pad.
  for (;;) {
    const vorige = db.functies.find((f) => f.volgendeFunctieId === eerste!.id && !gezien.has(f.id));
    if (!vorige) break;
    gezien.add(vorige.id);
    eerste = vorige;
  }
  const pad: Functie[] = [];
  const inPad = new Set<Id>();
  for (let f: Functie | undefined = eerste; f && !inPad.has(f.id); f = functieVan(db, f.volgendeFunctieId)) {
    pad.push(f);
    inPad.add(f.id);
  }
  return pad;
}

/** De functie waar de medewerker naartoe kijkt: de vastgelegde richting, en anders de volgende stap in het pad. */
export function doelfunctieVan(db: Db, persoon: Persoon): { functie: Functie | undefined; vastgelegd: boolean } {
  const eigen = functieVan(db, loopbaanprofielVan(db, persoon.id)?.doelFunctieId);
  if (eigen) return { functie: eigen, vastgelegd: true };
  return { functie: functieVan(db, functieVan(db, persoon.functieId)?.volgendeFunctieId), vastgelegd: false };
}

export type Verschilsoort = 'nieuw' | 'zwaarder' | 'gelijk' | 'lichter' | 'vervalt';

export interface Verschil {
  competentieId: Id;
  van: Niveau | null;
  naar: Niveau | null;
  soort: Verschilsoort;
}

/** Legt twee functies naast elkaar, per competentie. */
export function vergelijkFuncties(db: Db, van: Functie, naar: Functie): Verschil[] {
  return db.competenties
    .filter((k) => k.id in van.niveaus || k.id in naar.niveaus)
    .map((k) => {
      const a = van.niveaus[k.id] ?? null;
      const b = naar.niveaus[k.id] ?? null;
      const soort: Verschilsoort = a === null ? 'nieuw' : b === null ? 'vervalt' : b > a ? 'zwaarder' : b < a ? 'lichter' : 'gelijk';
      return { competentieId: k.id, van: a, naar: b, soort };
    });
}

export const VERSCHILTITEL: Record<Verschilsoort, string> = {
  nieuw: 'Komt erbij',
  zwaarder: 'Wordt zwaarder',
  gelijk: 'Blijft gelijk',
  lichter: 'Vraagt minder',
  vervalt: 'Vraagt deze functie niet',
};

/** Competenties waarin de doelfunctie meer vraagt dan de huidige functie. */
export function groeicompetenties(db: Db, persoon: Persoon): Id[] {
  const van = functieVan(db, persoon.functieId);
  const naar = doelfunctieVan(db, persoon).functie;
  if (!van || !naar) return [];
  return vergelijkFuncties(db, van, naar).filter((v) => v.soort === 'nieuw' || v.soort === 'zwaarder').map((v) => v.competentieId);
}

/** Status van een overige eis voor één persoon, uit Mijn studies, het leerdossier en AFAS. */
export function eisStatus(db: Db, persoon: Persoon, eis: Functieeis): { toon: Toon; label: string; link: string | null } {
  if (eis.soort === 'training') {
    const item = itemVan(db, eis.itemId);
    const link = item ? (item.type === 'leerlijn' ? `/ontdekken/leerlijn/${item.id}` : `/ontdekken/item/${item.id}`) : null;
    const status = item ? afrondstatus(db, persoon.id, item.id) : null;
    return status ? { ...status, link } : { toon: 'neutraal', label: 'Nog niet afgerond', link };
  }
  if (eis.soort === 'studie') {
    const studies = db.studies.filter((x) => x.persoonId === persoon.id && eis.studieNiveaus.includes(x.niveau));
    const klaar = studies.find((x) => x.status === 'afgerond');
    if (klaar) return { toon: 'goed', label: 'Afgerond', link: '/studies' };
    const bezig = studies.find((x) => x.status === 'actief' || x.status === 'overeenkomst getekend' || x.status === 'goedgekeurd');
    if (bezig) return { toon: 'info', label: `Bezig, verwacht einde ${fmtDatum(bezig.verwachtEind)}`, link: '/studies' };
    return { toon: 'neutraal', label: 'Niet bekend in Mijn studies', link: '/studies' };
  }
  // Een ingeschreven accountant is PE-plichtig; dat gegeven komt uit AFAS.
  return persoon.pePlichtig ? { toon: 'goed', label: 'Ingeschreven', link: null } : { toon: 'neutraal', label: 'Nog niet ingeschreven', link: null };
}

/** Wat iemand met één competentie doet: doelen in de lopende cyclus, afgeronde activiteiten en de eigen inschatting. */
export function competentiebeeld(db: Db, persoon: Persoon, competentieId: Id): {
  doelen: Leerdoel[];
  afgerond: Leerrecord[];
  inschatting: Loopbaanprofiel['inschattingen'][number] | undefined;
} {
  const cyclus = actieveCyclus(db, persoon.id);
  const doelen = cyclus ? db.leerdoelen.filter((d) => d.cyclusId === cyclus.id && d.competentieId === competentieId) : [];
  const afgerond = db.leerrecords
    .filter((r) => r.persoonId === persoon.id && r.bronType === 'item' && (itemVan(db, r.bronId)?.competentieIds.includes(competentieId) ?? false))
    .sort((a, b) => b.datum.localeCompare(a.datum));
  const inschatting = loopbaanprofielVan(db, persoon.id)?.inschattingen.find((i) => i.competentieId === competentieId);
  return { doelen, afgerond, inschatting };
}

/** Passend aanbod bij een competentie dat de medewerker nog niet heeft afgerond. */
export const openAanbod = (db: Db, persoon: Persoon, competentieId: Id): Catalogusitem[] =>
  matchendeItems(db, competentieId, persoon).filter((c) => !heeftAfgerond(db, persoon.id, c.id));

/** Het eerstvolgende gesprek van de medewerker; daar gaat de vergelijking naartoe als voorbereiding. */
export function volgendGesprek(db: Db, persoonId: Id): Gesprek | undefined {
  const cyclusIds = new Set(db.cycli.filter((c) => c.persoonId === persoonId).map((c) => c.id));
  return db.gesprekken
    .filter((g) => cyclusIds.has(g.cyclusId) && !!g.datum && dagenTot(g.datum) >= 0)
    .sort((a, b) => (a.datum ?? '').localeCompare(b.datum ?? ''))[0];
}

/** De eigen inschatting en de richting zijn er voor de medewerker, de mentor en de leidinggevende; niet voor HR of andere rollen. */
export function magLoopbaanZien(db: Db, rol: DemoRol, ik: Persoon, persoonId: Id): boolean {
  if (persoonId === ik.id) return true;
  if (rol === 'leidinggevende' || rol === 'mentor') return teamVan(db, ik.id, rol).some((p) => p.id === persoonId);
  return false;
}

/** Functies per discipline, in de volgorde van het pad; voor keuzelijsten en het beheerscherm. */
export function functiesPerDiscipline(db: Db): { discipline: string; functies: Functie[] }[] {
  const disciplines = [...new Set(db.functies.map((f) => f.discipline))];
  return disciplines.map((discipline) => {
    const eigen = db.functies.filter((f) => f.discipline === discipline);
    const gesorteerd: Functie[] = [];
    for (const f of eigen) {
      if (gesorteerd.includes(f)) continue;
      for (const stap of loopbaanpad(db, f.id)) if (stap.discipline === discipline && !gesorteerd.includes(stap)) gesorteerd.push(stap);
    }
    return { discipline, functies: gesorteerd };
  });
}
