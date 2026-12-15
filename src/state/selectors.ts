import type {
  Catalogusitem, Cyclus, Db, Doelgroepcriteria, Criterium, Id, Inschrijving, Leerdoel, Persoon, Sessie, Studie, Toewijzing,
} from '../data';
import { standaardVoorkeuren, type Voorkeuren } from '../data';
import { dagenTot, fmtDatum, maandenGeleden, plusDagen, plusMaanden, VANDAAG } from '../lib/datum';
import { actieveCyclus, cyclussignalen } from './cyclus';
import { studiejaarStart } from './studies';

export { actieveCyclus };

export type Toon = 'goed' | 'let-op' | 'te-laat' | 'info' | 'neutraal';

export const persoonVan = (db: Db, id: Id | null | undefined): Persoon | undefined => db.personen.find((p) => p.id === id);
export const naamVan = (db: Db, id: Id | null | undefined): string => persoonVan(db, id)?.naam ?? 'Onbekend';
export const itemVan = (db: Db, id: Id | null | undefined): Catalogusitem | undefined => db.catalogus.find((c) => c.id === id);
export const competentieNaam = (db: Db, id: Id): string => db.competenties.find((k) => k.id === id)?.naam ?? id;
export const functieNaam = (db: Db, p: Persoon): string => db.functies.find((f) => f.id === p.functieId)?.naam ?? 'Extern';

/** Persoonlijke instellingen; wie nog niets heeft gewijzigd, krijgt de standaard. */
export const voorkeurenVan = (db: Db, persoonId: Id): Voorkeuren =>
  db.voorkeuren.find((v) => v.persoonId === persoonId) ?? standaardVoorkeuren(persoonId);

/** Medewerkers die in dienst zijn op de demodatum. */
export const inDienst = (db: Db): Persoon[] =>
  db.personen.filter((p) => p.personeelsnummer && p.indienstdatum && p.indienstdatum <= VANDAAG && !p.uitdienstdatum);

// ---------- Team en scope ----------

export function teamVan(db: Db, persoonId: Id, als: 'mentor' | 'leidinggevende'): Persoon[] {
  if (als === 'leidinggevende') return inDienst(db).filter((p) => p.leidinggevendeId === persoonId);
  const mentees = new Set(db.cycli.filter((c) => c.mentorId === persoonId).map((c) => c.persoonId));
  return inDienst(db).filter((p) => mentees.has(p.id));
}

// ---------- Cyclus en doelen ----------

export const doelenVan = (db: Db, persoonId: Id): Leerdoel[] => {
  const ids = new Set(db.cycli.filter((c) => c.persoonId === persoonId).map((c) => c.id));
  return db.leerdoelen.filter((d) => ids.has(d.cyclusId));
};

export function doelVoortgang(db: Db, doel: Leerdoel): { gedaan: number; nodig: number; pct: number } {
  // Een afgeronde studie die aan het doel is gekoppeld, telt als één activiteit (SM-04).
  const gedaan = db.leerrecords.filter((r) => r.leerdoelId === doel.id).length
    + db.studies.filter((x) => x.leerdoelId === doel.id && x.status === 'afgerond').length;
  const nodig = Math.max(1, doel.benodigdAantal);
  return { gedaan, nodig, pct: Math.min(100, Math.round((gedaan / nodig) * 100)) };
}

export const doelToon = (status: Leerdoel['status']): Toon =>
  status === 'akkoord' || status === 'afgerond' ? 'goed' : status === 'ter akkoord' ? 'info' : status === 'niet behaald' ? 'te-laat' : 'neutraal';

/** Passend aanbod bij een competentie (PC-02, LO-02). */
export function matchendeItems(db: Db, competentieId: Id, persoon: Persoon): Catalogusitem[] {
  return zichtbareItems(db, persoon).filter((c) => c.competentieIds.includes(competentieId) && c.type !== 'leerlijn');
}

// ---------- Catalogus ----------

export function zichtbareItems(db: Db, persoon: Persoon): Catalogusitem[] {
  return db.catalogus.filter((c) => {
    if (c.status !== 'gepubliceerd') return false;
    if (!c.alleenGroepId) return true;
    return db.groepen.find((g) => g.id === c.alleenGroepId)?.leden.includes(persoon.id) ?? false;
  });
}

export const heeftAfgerond = (db: Db, persoonId: Id, itemId: Id): boolean =>
  db.leerrecords.some((r) => r.persoonId === persoonId && r.bronType === 'item' && r.bronId === itemId && geldig(db, r.bronId, r.datum));

/** Een afronding telt zolang de geldigheidsduur van het item niet verlopen is (LO-19). */
function geldig(db: Db, itemId: Id | null, datum: string): boolean {
  const maanden = itemVan(db, itemId)?.geldigheidMaanden;
  if (!maanden) return true;
  return maandenGeleden(datum) < maanden;
}

/** Datum waarop de laatste afronding verloopt; null als het item niet verloopt of nooit is afgerond. */
export function geldigTot(db: Db, persoonId: Id, itemId: Id): string | null {
  const maanden = itemVan(db, itemId)?.geldigheidMaanden;
  if (!maanden) return null;
  const laatste = db.leerrecords
    .filter((r) => r.persoonId === persoonId && r.bronType === 'item' && r.bronId === itemId)
    .map((r) => r.datum)
    .sort()
    .pop();
  return laatste ? plusMaanden(laatste, maanden) : null;
}

/** Status van een afronding, met de verloopdatum bij items met een geldigheidsduur (LO-19). */
export function afrondstatus(db: Db, persoonId: Id, itemId: Id): { toon: Toon; label: string } | null {
  if (!heeftAfgerond(db, persoonId, itemId)) return null;
  const tot = geldigTot(db, persoonId, itemId);
  if (!tot) return { toon: 'goed', label: 'Afgerond' };
  return dagenTot(tot) <= 30
    ? { toon: 'let-op', label: `Afgerond, verloopt op ${fmtDatum(tot)}` }
    : { toon: 'goed', label: `Afgerond, geldig tot ${fmtDatum(tot)}` };
}

// ---------- Sessies ----------

const ACTIEF: Inschrijving['status'][] = ['ingeschreven', 'aanwezig', 'afgerond'];

export const bezetting = (db: Db, sessieId: Id): number =>
  db.inschrijvingen.filter((i) => i.sessieId === sessieId && ACTIEF.includes(i.status)).length;

export const wachtlijst = (db: Db, sessieId: Id): number =>
  db.inschrijvingen.filter((i) => i.sessieId === sessieId && i.status === 'wachtlijst').length;

export const inschrijvingVan = (db: Db, sessieId: Id, persoonId: Id): Inschrijving | undefined =>
  db.inschrijvingen.find((i) => i.sessieId === sessieId && i.persoonId === persoonId && i.status !== 'afgemeld');

export function mijnSessies(db: Db, persoonId: Id): { sessie: Sessie; inschrijving: Inschrijving }[] {
  return db.inschrijvingen
    .filter((i) => i.persoonId === persoonId && i.status !== 'afgemeld')
    .map((inschrijving) => ({ inschrijving, sessie: db.sessies.find((x) => x.id === inschrijving.sessieId)! }))
    .filter((x) => x.sessie)
    .sort((a, b) => a.sessie.start.localeCompare(b.sessie.start));
}

/**
 * Kosten van afmelden (LO-14): tot de annuleringstermijn is het kosteloos, daarna wordt de prijs
 * van het item doorbelast aan de kostenplaats van de medewerker.
 */
export function afmeldkosten(db: Db, sessie: Sessie): { kosten: number; kosteloosTot: string } {
  const termijn = db.instellingen.annuleringDagen;
  const laat = dagenTot(sessie.start) < termijn;
  return { kosten: laat ? itemVan(db, sessie.itemId)?.metadata.prijs ?? 0 : 0, kosteloosTot: plusDagen(sessie.start.slice(0, 10), -termijn) };
}

export const sessieToon = (status: Sessie['status']): Toon =>
  status === 'inschrijving open' ? 'goed' : status === 'vol' ? 'let-op' : status === 'geannuleerd' ? 'te-laat' : status === 'concept' ? 'neutraal' : 'info';

export const inschrijfToon = (status: Inschrijving['status']): Toon =>
  status === 'afgerond' || status === 'aanwezig' ? 'goed' : status === 'wachtlijst' ? 'let-op' : status === 'afwezig' || status === 'afgemeld' ? 'te-laat' : 'info';

// ---------- Toewijzingen en compliance ----------

export type Termijnstatus = 'afgerond' | 'te laat' | 'binnenkort' | 'open';

export function termijnstatus(t: Toewijzing): Termijnstatus {
  if (t.status === 'afgerond' || t.status === 'gesloten') return 'afgerond';
  if (!t.deadline) return 'open';
  const d = dagenTot(t.deadline);
  if (d < 0) return 'te laat';
  if (d <= 30) return 'binnenkort';
  return 'open';
}

export const termijnToon = (s: Termijnstatus): Toon =>
  s === 'afgerond' ? 'goed' : s === 'te laat' ? 'te-laat' : s === 'binnenkort' ? 'let-op' : 'neutraal';

export const termijnLabel = (s: Termijnstatus): string =>
  s === 'afgerond' ? 'Afgerond' : s === 'te laat' ? 'Te laat' : s === 'binnenkort' ? 'Binnenkort verlopen' : 'Open';

export const toewijzingenVan = (db: Db, persoonId: Id): Toewijzing[] =>
  db.toewijzingen.filter((t) => t.persoonId === persoonId).sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));

export const openTaken = (db: Db, persoonId: Id): Toewijzing[] =>
  toewijzingenVan(db, persoonId)
    .filter((t) => termijnstatus(t) !== 'afgerond')
    .sort((a, b) => Number(b.verplicht) - Number(a.verplicht) || (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));

/** Compliance op verplichte items: slechtste status telt. */
export function compliance(db: Db, persoonId: Id): { toon: Toon; label: string; teLaat: Toewijzing[] } {
  const verplicht = toewijzingenVan(db, persoonId).filter((t) => t.verplicht);
  const teLaat = verplicht.filter((t) => termijnstatus(t) === 'te laat');
  if (teLaat.length) return { toon: 'te-laat', label: `Te laat (${teLaat.length})`, teLaat };
  if (verplicht.some((t) => termijnstatus(t) === 'binnenkort')) return { toon: 'let-op', label: 'Binnenkort verlopen', teLaat };
  return { toon: 'goed', label: 'Compliant', teLaat };
}

// ---------- Studies ----------

export function studieActueel(db: Db, studie: Studie): boolean {
  if (studie.status !== 'actief') return true;
  return !!studie.laatsteUpdate && maandenGeleden(studie.laatsteUpdate) < db.instellingen.studieActueelMaanden;
}

export function studieSignalen(db: Db, studie: Studie): string[] {
  const signalen: string[] = [];
  if (!studieActueel(db, studie)) signalen.push('Studie niet actueel');
  const vakken = db.studievakken.filter((v) => v.studieId === studie.id);
  if (vakken.some((v) => v.poging >= 4)) signalen.push('Herkansing 3 of meer (eigen rekening)');
  if (vakken.some((v) => v.status === 'niet behaald')) signalen.push('Vak niet behaald');
  if (studie.status !== 'actief') return signalen;
  // Start van een studiejaar: elk jaar een studievoortgangsgesprek (SM-09, SM-10).
  const jaarStart = studiejaarStart();
  const cycli = new Set(db.cycli.filter((c) => c.persoonId === studie.persoonId).map((c) => c.id));
  const gesprek = db.gesprekken.some((g) => g.type === 'studievoortgang' && cycli.has(g.cyclusId) && !!g.datum && g.datum >= jaarStart);
  if (studie.start < jaarStart && !gesprek) signalen.push('Nieuw studiejaar: voortgangsgesprek nog niet gepland');
  // Achterstand: minder punten dan je op dit moment van de looptijd mag verwachten, met een marge van 15%.
  const totaal = vakken.reduce((som, v) => som + v.studiepunten, 0);
  const behaald = vakken.filter((v) => v.status === 'behaald').reduce((som, v) => som + v.studiepunten, 0);
  const looptijd = dagenTot(studie.verwachtEind) - dagenTot(studie.start);
  const verstreken = Math.min(1, Math.max(0, -dagenTot(studie.start) / Math.max(1, looptijd)));
  if (totaal > 0 && behaald < totaal * (verstreken - 0.15)) {
    signalen.push(`Achterstand op de planning: ${behaald} van ${Math.round(totaal * verstreken)} verwachte punten`);
  }
  return signalen;
}

export const pogingLabel = (poging: number): string => (poging <= 1 ? 'Eerste kans' : `Herkansing ${poging - 1}`);

// ---------- Signalen voor teamoverzicht en takenlijst (PC-08, SM-09) ----------

export function signalenVoor(db: Db, persoonId: Id): string[] {
  const signalen: string[] = cyclussignalen(db, persoonId);
  if (db.feedbackverzoeken.some((f) => f.gevraagdAanId === persoonId && f.status === 'open')) signalen.push('Feedbackverzoek open');
  for (const studie of db.studies.filter((x) => x.persoonId === persoonId)) signalen.push(...studieSignalen(db, studie));
  return signalen;
}

export const FASEN: { id: Cyclus['fase']; label: string; periode: string }[] = [
  { id: 'start', label: 'Startgesprek', periode: 'december' },
  { id: 'doelen', label: 'Doelen', periode: 'akkoord vóór 31 januari' },
  { id: 'feedback', label: 'Tussentijdse feedback', periode: 'april en mei' },
  { id: 'voortgang', label: 'Voortgangsgesprek', periode: 'juni' },
  { id: 'eind', label: 'Eindfeedback en evaluatie', periode: 'november en december' },
  { id: 'afgerond', label: 'Afgerond', periode: 'beoordeling in AFAS' },
];

export const faseLabel = (fase: Cyclus['fase']): string => FASEN.find((f) => f.id === fase)?.label ?? fase;

// ---------- Doelgroepen en regels (TW-04, TW-08) ----------

export function voldoetAan(db: Db, p: Persoon, c: Criterium): boolean {
  switch (c.veld) {
    case 'functie': return p.functieId === c.waarde;
    case 'loopbaanniveau': return db.functies.find((f) => f.id === p.functieId)?.loopbaanniveau === c.waarde;
    case 'discipline': return p.discipline === c.waarde;
    case 'team': return p.team === c.waarde;
    case 'werkgever': return p.werkgever === c.waarde;
    case 'vestiging': return p.vestiging === c.waarde;
    case 'eMaildomein': return p.eMail.endsWith(c.waarde);
    case 'rol': return db.rolbezettingen.some((r) => r.persoonId === p.id && r.rol === c.waarde);
    case 'pePlichtig': return p.pePlichtig === (c.waarde === 'ja');
    case 'groep': return groepsleden(db, c.waarde).some((lid) => lid.id === p.id);
    case 'nieuw': return !!p.indienstdatum && dagenTot(p.indienstdatum) > -90;
  }
}

export function groepsleden(db: Db, groepId: Id): Persoon[] {
  const groep = db.groepen.find((g) => g.id === groepId);
  if (!groep) return [];
  if (groep.type === 'handmatig') return db.personen.filter((p) => groep.leden.includes(p.id));
  return db.personen.filter((p) => p.personeelsnummer && groep.criteria.every((c) => voldoetAan(db, p, c)));
}

/** Wie valt onder deze criteria? Basis voor de voorbeeldweergave bij een regel. */
export function doelgroep(db: Db, criteria: Doelgroepcriteria, uitsluitingen: Id[] = []): Persoon[] {
  const uitgesloten = new Set(uitsluitingen.flatMap((g) => groepsleden(db, g).map((p) => p.id)));
  return db.personen.filter((p) => {
    if (!p.personeelsnummer || uitgesloten.has(p.id)) return false;
    if (!criteria.criteria.length) return true;
    const test = (c: Criterium) => voldoetAan(db, p, c);
    return criteria.combinatie === 'en' ? criteria.criteria.every(test) : criteria.criteria.some(test);
  });
}
