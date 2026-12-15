// Alle mutaties op de dummydata. Elke functie past de meegegeven db aan;
// de store zorgt voor de kopie en het opslaan. Later te vervangen door API-aanroepen.
import { standaardVoorkeuren, VERPLICHTE_MELDINGEN, type Voorkeuren } from '../data';
import type {
  Catalogusitem, Competentie, Cyclus, Cyclusfase, Db, Factuur, Feedbackronde, Functie, Gesprekstype, Id, Inschrijving, Leerdoel, Loopbaanprofiel, Niveau, Reflectiemoment, Rol, ScopeType,
  Sessie, Stempel, Studie, Studievak, Toewijzing, Toewijzingsregel,
} from '../data';
import { maakCertificaatnummer, MET_BEWIJS, volgnummerVan } from '../lib/certificaat';
import { fmtDatum, NU, plusDagen, VANDAAG } from '../lib/datum';
import { huidigeDoelgroep, notificeer, verwerkGebeurtenis, wijsRegelToe } from './automatisering';
import { GESPREKKEN_PAD, GESPREKSNAAM, isGestart, RONDENAAM, termijnVan } from './cyclus';
import { afmeldkosten, bezetting, heeftAfgerond, inDienst, naamVan, studieActueel } from './selectors';
import { budgetPerDiscipline, budgetPerStudie } from './studies';

export const nieuwId = (prefix: string): Id => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

const stempel = (id: Id, door: Id): Stempel => ({ id, aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: door });

function log(db: Db, actorId: Id, actie: string, entiteit: string, entiteitId: Id, oud: string | null, nieuw: string | null) {
  db.auditlog.unshift({ id: nieuwId('al'), actorId, actie, entiteit, entiteitId, oudeWaarde: oud, nieuweWaarde: nieuw, tijdstip: NU });
}

// ---------- Inschrijven, aanwezigheid, evaluatie ----------

export function schrijfIn(db: Db, sessieId: Id, persoonId: Id): Inschrijving['status'] {
  const sessie = db.sessies.find((x) => x.id === sessieId)!;
  const status: Inschrijving['status'] = bezetting(db, sessieId) >= sessie.capaciteit ? 'wachtlijst' : 'ingeschreven';
  const bestaand = db.inschrijvingen.find((i) => i.sessieId === sessieId && i.persoonId === persoonId);
  if (bestaand) {
    bestaand.status = status;
    bestaand.afmeldreden = null;
    bestaand.afmeldkosten = null;
  } else {
    db.inschrijvingen.push({ ...stempel(nieuwId('in'), persoonId), sessieId, persoonId, status, afmeldreden: null, afmeldkosten: null, aanwezig: null, ingechecktOp: null });
  }
  if (bezetting(db, sessieId) >= sessie.capaciteit && sessie.status === 'inschrijving open') sessie.status = 'vol';
  return status;
}

export function meldAf(db: Db, sessieId: Id, persoonId: Id, reden: string) {
  const i = db.inschrijvingen.find((x) => x.sessieId === sessieId && x.persoonId === persoonId);
  if (!i) return;
  const sessie = db.sessies.find((x) => x.id === sessieId)!;
  // Kostenimpact (LO-14): binnen de annuleringstermijn wordt de prijs doorbelast aan de kostenplaats van de medewerker.
  const { kosten } = afmeldkosten(db, sessie);
  const persoon = db.personen.find((p) => p.id === persoonId);
  i.status = 'afgemeld';
  i.afmeldreden = reden;
  i.afmeldkosten = kosten;
  const impact = kosten ? `, ${kosten} euro doorbelast aan ${persoon?.team ?? 'de kostenplaats'}` : ', kosteloos';
  log(db, persoonId, 'Afgemeld voor sessie', 'Inschrijving', i.id, 'ingeschreven', `afgemeld: ${reden}${impact}`);
  // Melding aan docent en secretariaat; bij kosten ook aan de leidinggevende.
  const ontvangers = [...sessie.docentIds, ...db.rolbezettingen.filter((r) => r.rol === 'secretariaat').map((r) => r.persoonId)];
  for (const o of ontvangers) notificeer(db, o, 'sessie', `${naamVan(db, persoonId)} heeft zich afgemeld voor ${sessie.titel} (${reden}${impact}).`, null);
  if (kosten && persoon?.leidinggevendeId) {
    notificeer(db, persoon.leidinggevendeId, 'sessie', `${persoon.naam} heeft zich laat afgemeld voor ${sessie.titel}: ${kosten} euro wordt doorbelast aan ${persoon.team}.`, `/team/${persoonId}`);
  }
  // De eerste op de wachtlijst schuift door.
  const volgende = db.inschrijvingen.find((x) => x.sessieId === sessieId && x.status === 'wachtlijst');
  if (volgende) {
    volgende.status = 'ingeschreven';
    notificeer(db, volgende.persoonId, 'sessie', `Er is een plek vrijgekomen: je bent ingeschreven voor ${sessie.titel} op ${fmtDatum(sessie.start)}.`, '/agenda');
  } else if (sessie.status === 'vol') {
    sessie.status = 'inschrijving open';
  }
}

export function checkIn(db: Db, sessieId: Id, persoonId: Id) {
  const i = db.inschrijvingen.find((x) => x.sessieId === sessieId && x.persoonId === persoonId);
  if (!i) return;
  i.status = 'aanwezig';
  i.aanwezig = true;
  i.ingechecktOp = NU;
}

/** Registratie of correctie door docent of organisator; correcties worden gelogd (LO-11). */
export function zetAanwezigheid(db: Db, inschrijvingId: Id, aanwezig: boolean, actorId: Id) {
  const i = db.inschrijvingen.find((x) => x.id === inschrijvingId);
  if (!i) return;
  const oud = i.status;
  i.aanwezig = aanwezig;
  i.status = aanwezig ? (i.status === 'afgerond' ? 'afgerond' : 'aanwezig') : 'afwezig';
  i.ingechecktOp = aanwezig ? i.ingechecktOp ?? NU : null;
  log(db, actorId, 'Aanwezigheid geregistreerd', 'Inschrijving', i.id, oud, i.status);
}

/** Legt een afronding vast: leerrecord, voortgang op het gekoppelde leerdoel en de toewijzing (LO-16, LO-18, LO-19). */
export function registreerAfronding(db: Db, persoonId: Id, itemId: Id, score: number | null = null) {
  const item = db.catalogus.find((c) => c.id === itemId);
  if (!item) return;
  const cyclusIds = db.cycli.filter((c) => c.persoonId === persoonId).sort((a, b) => b.jaar - a.jaar).map((c) => c.id);
  const doel = cyclusIds.map((id) => db.leerdoelen.find((d) => d.cyclusId === id && d.itemIds.includes(itemId))).find(Boolean);
  // Het bewijs: een diploma voor een leerlijn, een certificaat na een toets en anders een deelnamebewijs (LO-17).
  const metBewijs = MET_BEWIJS.includes(item.type);
  const volgnummer = Math.max(0, ...db.leerrecords.map((r) => volgnummerVan(r.certificaatnummer))) + 1;
  const soort = item.type === 'leerlijn' ? 'diploma' : item.toets ? 'certificaat' : 'deelnamebewijs';
  const recordId = nieuwId('lr');
  db.leerrecords.push({
    ...stempel(recordId, persoonId),
    // Een leerlijn telt als mijlpaal; de uren zitten al in de stappen.
    persoonId, bronType: 'item', bronId: itemId, titel: item.titel, datum: VANDAAG, duur: item.type === 'leerlijn' ? 0 : item.metadata.duurUren,
    peRelevant: item.peRelevant, leerdoelId: doel?.id ?? null,
    bewijsDocument: metBewijs ? `${soort}-${itemId}.pdf` : null,
    certificaatnummer: metBewijs ? maakCertificaatnummer(volgnummer, VANDAAG, persoonId, itemId) : null,
    score: item.toets ? score : null,
  });
  if (metBewijs) notificeer(db, persoonId, 'certificaat', `Je ${soort} voor ${item.titel} staat klaar.`, `/leerdossier/certificaat/${recordId}`);
  for (const t of db.toewijzingen.filter((x) => x.persoonId === persoonId && x.itemId === itemId && x.status !== 'afgerond')) {
    t.status = 'afgerond';
    t.herhaalOp = item.geldigheidMaanden ? plusDagen(VANDAAG, Math.round(item.geldigheidMaanden * 30.44)) : null;
  }
  // Triggerketen: deze afronding kan een volgende stap starten (TW-07).
  verwerkGebeurtenis(db, 'item afgerond', persoonId, itemId);
  // Een leerlijn is klaar zodra het afrondingscriterium is gehaald (LO-03).
  for (const leerlijnId of new Set(db.leerlijnstappen.filter((x) => x.itemId === itemId).map((x) => x.leerlijnId))) {
    const stappen = db.leerlijnstappen.filter((x) => x.leerlijnId === leerlijnId);
    const nodig = db.catalogus.find((c) => c.id === leerlijnId)?.afrondingAantal ?? stappen.filter((x) => x.verplicht).length;
    const klaar = stappen.filter((x) => heeftAfgerond(db, persoonId, x.itemId)).length;
    const alGeregistreerd = db.leerrecords.some((r) => r.persoonId === persoonId && r.bronId === leerlijnId);
    if (klaar >= nodig && !alGeregistreerd) registreerAfronding(db, persoonId, leerlijnId);
  }
}

export function evalueer(db: Db, sessieId: Id, persoonId: Id, scores: { inhoud: number; docent: number; toepasbaarheid: number }, opmerkingen: string) {
  db.evaluaties.push({ ...stempel(nieuwId('ev'), persoonId), sessieId, persoonId, scores, opmerkingen, datum: VANDAAG });
  const i = db.inschrijvingen.find((x) => x.sessieId === sessieId && x.persoonId === persoonId);
  const sessie = db.sessies.find((x) => x.id === sessieId);
  // Deelnamebewijs volgt na aanwezigheid plus evaluatie (LO-17).
  if (i && sessie && i.aanwezig && i.status !== 'afgerond') {
    i.status = 'afgerond';
    registreerAfronding(db, persoonId, sessie.itemId);
  }
}

export function wisselInteresse(db: Db, itemId: Id, persoonId: Id): boolean {
  const index = db.interesses.findIndex((x) => x.itemId === itemId && x.persoonId === persoonId);
  if (index >= 0) {
    db.interesses.splice(index, 1);
    return false;
  }
  db.interesses.push({ ...stempel(nieuwId('int'), persoonId), itemId, persoonId, datum: VANDAAG });
  return true;
}

// ---------- Leerdoelen, feedback, gesprekken ----------

export function bewaarDoel(db: Db, doel: Leerdoel, door: Id) {
  const index = db.leerdoelen.findIndex((d) => d.id === doel.id);
  const wasTerAkkoord = index >= 0 && db.leerdoelen[index].status === 'ter akkoord';
  const record = { ...doel, gewijzigdOp: NU, gewijzigdDoor: door };
  if (index >= 0) db.leerdoelen[index] = record;
  else db.leerdoelen.push({ ...record, aangemaaktOp: NU });
  const cyclus = db.cycli.find((c) => c.id === doel.cyclusId);
  if (cyclus?.leidinggevendeId && doel.status === 'ter akkoord' && !wasTerAkkoord) {
    notificeer(db, cyclus.leidinggevendeId, 'akkoord', `${naamVan(db, cyclus.persoonId)} vraagt akkoord op het doel "${doel.titel}".`, `/team/${cyclus.persoonId}`);
  }
}

export function wisselKoppeling(db: Db, doelId: Id, itemId: Id): boolean {
  const doel = db.leerdoelen.find((d) => d.id === doelId);
  if (!doel) return false;
  if (doel.itemIds.includes(itemId)) {
    doel.itemIds = doel.itemIds.filter((x) => x !== itemId);
    return false;
  }
  doel.itemIds.push(itemId);
  return true;
}

export function beoordeelDoel(db: Db, doelId: Id, akkoord: boolean, opmerking: string, actorId: Id) {
  const doel = db.leerdoelen.find((d) => d.id === doelId);
  if (!doel) return;
  const oud = doel.status;
  doel.status = akkoord ? 'akkoord' : 'concept';
  doel.opmerkingLeidinggevende = opmerking;
  log(db, actorId, akkoord ? 'Doel akkoord' : 'Doel teruggestuurd', 'Leerdoel', doel.id, oud, doel.status);
  const eigenaar = db.cycli.find((c) => c.id === doel.cyclusId)?.persoonId;
  if (eigenaar) notificeer(db, eigenaar, 'akkoord', akkoord ? `Je doel "${doel.titel}" is akkoord.` : `Je doel "${doel.titel}" is teruggestuurd met een opmerking.`, `/ontwikkeling/doel/${doel.id}`);
}

export function vraagFeedback(db: Db, cyclusId: Id, ronde: Feedbackronde, aanvragerId: Id, gevraagdAanId: Id, vragen: string[]) {
  db.feedbackverzoeken.push({
    ...stempel(nieuwId('fb'), aanvragerId), cyclusId, ronde, aanvragerId, gevraagdAanId, vragen, antwoorden: [], status: 'open',
    deadline: plusDagen(VANDAAG, 14), herinnerdOp: null,
  });
  notificeer(db, gevraagdAanId, 'feedback', `${naamVan(db, aanvragerId)} vraagt je om feedback (${RONDENAAM[ronde].toLowerCase()}).`, '/ontwikkeling/feedback');
}

/** De aanvrager herinnert een collega aan een open verzoek; hooguit één keer per dag. */
export function herinnerFeedback(db: Db, verzoekId: Id) {
  const verzoek = db.feedbackverzoeken.find((f) => f.id === verzoekId);
  if (!verzoek || verzoek.status !== 'open' || verzoek.herinnerdOp === VANDAAG) return;
  verzoek.herinnerdOp = VANDAAG;
  notificeer(db, verzoek.gevraagdAanId, 'herinnering', `${naamVan(db, verzoek.aanvragerId)} wacht op je feedback, uiterlijk ${fmtDatum(verzoek.deadline)}.`, '/ontwikkeling/feedback');
}

export function geefFeedback(db: Db, verzoekId: Id, antwoorden: string[]) {
  const verzoek = db.feedbackverzoeken.find((f) => f.id === verzoekId);
  if (!verzoek) return;
  verzoek.antwoorden = antwoorden;
  verzoek.status = 'beantwoord';
  notificeer(db, verzoek.aanvragerId, 'feedback', `Je hebt feedback ontvangen van ${naamVan(db, verzoek.gevraagdAanId)}.`, '/ontwikkeling/feedback');
}

/**
 * Na het evaluatiegesprek legt de leidinggevende per doel de uitkomst vast. Met 'akkoord' gaat een doel weer open.
 * Een doel dat niet is behaald, kan mee naar de volgende cyclus: daar komt het terug als concept.
 */
export function sluitDoelAf(db: Db, doelId: Id, uitkomst: 'afgerond' | 'niet behaald' | 'akkoord', toelichting: string, meenemen: boolean, door: Id) {
  const doel = db.leerdoelen.find((d) => d.id === doelId);
  const cyclus = db.cycli.find((c) => c.id === doel?.cyclusId);
  if (!doel || !cyclus || cyclus.fase === 'afgerond') return;
  const oud = doel.status;
  doel.status = uitkomst;
  doel.afgeslotenOp = uitkomst === 'akkoord' ? null : VANDAAG;
  doel.uitkomstToelichting = uitkomst === 'akkoord' ? '' : toelichting;
  doel.meenemen = uitkomst === 'niet behaald' && meenemen;
  doel.gewijzigdOp = NU;
  doel.gewijzigdDoor = door;
  // Gaat het doel toch niet mee, dan vervalt het vervolg zolang de medewerker er nog niets mee heeft gedaan.
  if (!doel.meenemen) db.leerdoelen = db.leerdoelen.filter((d) => !(d.voortgezetVan === doel.id && d.status === 'concept'));
  neemDoelenMee(db, cyclus.persoonId);
  log(db, door, 'Uitkomst leerdoel vastgelegd', 'Leerdoel', doel.id, oud, uitkomst);
  if (uitkomst !== 'akkoord') {
    notificeer(db, cyclus.persoonId, 'akkoord', `De uitkomst van je doel "${doel.titel}" is vastgelegd: ${uitkomst === 'afgerond' ? 'behaald' : 'niet behaald'}${doel.meenemen ? `, het gaat mee naar ${cyclus.jaar + 1}` : ''}.`, GESPREKKEN_PAD);
  }
}

/** Zet de doelen die meegaan klaar in de volgende cyclus, zodra die er is. Geeft het aantal nieuwe doelen terug. */
function neemDoelenMee(db: Db, persoonId: Id): number {
  const cycli = db.cycli.filter((c) => c.persoonId === persoonId);
  let aantal = 0;
  for (const doel of [...db.leerdoelen]) {
    const cyclus = cycli.find((c) => c.id === doel.cyclusId);
    if (!cyclus || doel.status !== 'niet behaald' || !doel.meenemen) continue;
    if (db.leerdoelen.some((d) => d.voortgezetVan === doel.id)) continue;
    const volgende = cycli.find((c) => c.jaar === cyclus.jaar + 1);
    if (!volgende) continue;
    db.leerdoelen.push({
      ...doel, ...stempel(nieuwId('ld'), 'systeem'), cyclusId: volgende.id, status: 'concept', voortgang: 0, reflectie: '',
      opmerkingLeidinggevende: '', afgeslotenOp: null, uitkomstToelichting: '', meenemen: false, voortgezetVan: doel.id,
    });
    aantal++;
  }
  return aantal;
}

// ---------- Cyclusbeheer door HR: mentor, klaarzetten, jaarovergang (PC-01, RR-03) ----------

/**
 * Koppelt een mentor aan de lopende cycli van een medewerker. De nieuwe mentor ziet vanaf dat moment de doelen,
 * feedback, reflecties en verslagen; de vorige niet meer. Geplande gesprekken gaan mee, vastgelegde verslagen blijven.
 */
export function wijsMentorToe(db: Db, persoonId: Id, mentorId: Id | null, door: Id) {
  if (mentorId === persoonId) return;
  const cycli = db.cycli.filter((c) => c.persoonId === persoonId && c.fase !== 'afgerond' && c.mentorId !== mentorId);
  if (!cycli.length) return;
  const vorigen = new Set<Id>();
  for (const cyclus of cycli) {
    const vorige = cyclus.mentorId;
    if (vorige) vorigen.add(vorige);
    cyclus.mentorId = mentorId;
    cyclus.gewijzigdOp = NU;
    cyclus.gewijzigdDoor = door;
    for (const gesprek of db.gesprekken.filter((g) => g.cyclusId === cyclus.id && !g.verslag)) {
      if (gesprek.type === 'mentor') {
        if (mentorId) gesprek.deelnemers = [persoonId, mentorId];
        continue;
      }
      const zonderVorige = gesprek.deelnemers.filter((p) => p !== vorige || p === cyclus.leidinggevendeId);
      gesprek.deelnemers = [...new Set(mentorId ? [...zonderVorige, mentorId] : zonderVorige)];
    }
  }
  const naam = naamVan(db, persoonId);
  log(db, door, 'Mentor gewijzigd', 'Cyclus', cycli[0].id, [...vorigen].map((p) => naamVan(db, p)).join(', ') || 'geen', mentorId ? naamVan(db, mentorId) : 'geen');
  notificeer(db, persoonId, 'toewijzing', mentorId ? `${naamVan(db, mentorId)} is nu je mentor.` : 'Je hebt op dit moment geen mentor.', '/ontwikkeling');
  if (mentorId) notificeer(db, mentorId, 'toewijzing', `Je bent nu mentor van ${naam}. Je ziet de doelen, feedback, reflecties en verslagen van de lopende cyclus.`, `/team/${persoonId}`);
  for (const vorige of vorigen) if (vorige !== mentorId) notificeer(db, vorige, 'toewijzing', `Je bent geen mentor meer van ${naam}.`, '/team');
}

/** Maakt een cyclus aan. De mentor gaat mee uit de vorige cyclus; de leidinggevende komt uit AFAS. */
function maakCyclus(db: Db, persoonId: Id, jaar: number, door: Id): Cyclus | undefined {
  const persoon = db.personen.find((p) => p.id === persoonId);
  if (!persoon || db.cycli.some((c) => c.persoonId === persoonId && c.jaar === jaar)) return undefined;
  const vorige = db.cycli.filter((c) => c.persoonId === persoonId).sort((a, b) => b.jaar - a.jaar)[0];
  const cyclus: Cyclus = {
    ...stempel(nieuwId('cy'), door), persoonId, jaar, fase: 'start', mentorId: vorige?.mentorId ?? null,
    leidinggevendeId: persoon.leidinggevendeId, beoordelingAfgerond: false, startdatum: null, afsluitreden: null,
  };
  // Loopt de cyclus al, dan stroomt de medewerker vandaag in: eerdere stappen vervallen, het startgesprek krijgt een eigen termijn.
  if (isGestart(db, cyclus)) cyclus.startdatum = VANDAAG;
  db.cycli.push(cyclus);
  neemDoelenMee(db, persoonId);
  return cyclus;
}

/** Zet voor één medewerker de cyclus van het jaar klaar, bijvoorbeeld bij indiensttreding. */
export function zetCyclusKlaar(db: Db, persoonId: Id, jaar: number, door: Id): boolean {
  const cyclus = maakCyclus(db, persoonId, jaar, door);
  if (!cyclus) return false;
  if (door !== 'systeem') log(db, door, 'Cyclus klaargezet', 'Cyclus', cyclus.id, null, String(jaar));
  notificeer(db, persoonId, 'toewijzing', `Je cyclus ${jaar} staat klaar. Plan je startgesprek vóór ${fmtDatum(cyclus.startdatum ? plusDagen(cyclus.startdatum, 30) : termijnVan(db, cyclus, 'start'))}.`, GESPREKKEN_PAD);
  return true;
}

/**
 * De jaarovergang: de termijnen en de mentorgesprekken schuiven een jaar op en iedereen in dienst krijgt een cyclus
 * voor het nieuwe jaar. Mentor en doelen die meegaan, gaan mee. De lopende cyclus loopt gewoon door tot hij is afgerond.
 */
export function startCyclusjaar(db: Db, door: Id): { jaar: number; cycli: number } {
  const inst = db.instellingen;
  const plusJaar = (iso: string) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;
  const jaar = inst.cyclusJaar + 1;
  inst.cyclusJaar = jaar;
  for (const fase of Object.keys(inst.cyclusTermijnen) as Cyclusfase[]) inst.cyclusTermijnen[fase] = plusJaar(inst.cyclusTermijnen[fase]);
  inst.cyclusregels.mentorgesprekken = inst.cyclusregels.mentorgesprekken.map(plusJaar);
  let cycli = 0;
  for (const persoon of inDienst(db)) {
    const cyclus = maakCyclus(db, persoon.id, jaar, door);
    if (!cyclus) continue;
    cycli++;
    notificeer(db, persoon.id, 'toewijzing', `HR heeft de cyclus ${jaar} klaargezet. Je startgesprek plan je vóór ${fmtDatum(termijnVan(db, cyclus, 'start'))}.`, '/ontwikkeling');
  }
  log(db, door, 'Cyclusjaar gestart', 'Instellingen', 'instellingen', String(jaar - 1), `${jaar}: ${cycli} cycli klaargezet`);
  return { jaar, cycli };
}

// ---------- Mutaties uit AFAS: regels en rechten opnieuw toepassen (TW-08, RR-04) ----------

export interface AfasMutatie {
  functieId?: Id;
  team?: string;
  vestiging?: string;
  leidinggevendeId?: Id | null;
  /** Uit dienst per deze datum. */
  uitdienstdatum?: string;
}

export interface Mutatieresultaat {
  toegewezen: number;
  herbeoordelen: number;
  gesloten: number;
  cycli: number;
}

/** Regels die bij een eenmalige gebeurtenis horen; die vuren niet opnieuw bij een wijziging van functie of team. */
const EENMALIG: Toewijzingsregel['trigger'][] = ['contract getekend', 'item afgerond', 'uitdienst'];

/**
 * Verwerkt een mutatie uit AFAS. Bij een wijziging van functie, team, vestiging of leidinggevende:
 * regels die nu op de medewerker passen wijzen toe, toewijzingen waar geen regel meer bij hoort
 * blijven staan tot HR ze afsluit, en de lopende cyclus volgt de nieuwe leidinggevende.
 * Bij uitdienst sluiten open toewijzingen, inschrijvingen en cycli.
 */
export function verwerkAfasMutatie(db: Db, persoonId: Id, mutatie: AfasMutatie, door: Id): Mutatieresultaat {
  const uitkomst: Mutatieresultaat = { toegewezen: 0, herbeoordelen: 0, gesloten: 0, cycli: 0 };
  const persoon = db.personen.find((p) => p.id === persoonId);
  if (!persoon) return uitkomst;
  const regels = db.toewijzingsregels.filter((r) => r.actief);
  const viel = new Set(regels.filter((r) => huidigeDoelgroep(db, r).some((p) => p.id === persoonId)).map((r) => r.id));
  const oud = { functieId: persoon.functieId, team: persoon.team, vestiging: persoon.vestiging, leidinggevendeId: persoon.leidinggevendeId };

  if (mutatie.uitdienstdatum) {
    persoon.uitdienstdatum = mutatie.uitdienstdatum;
    log(db, door, 'AFAS-mutatie: uit dienst', 'Persoon', persoonId, null, mutatie.uitdienstdatum);
    if (mutatie.uitdienstdatum > VANDAAG) return uitkomst;
    for (const t of db.toewijzingen.filter((x) => x.persoonId === persoonId && x.status !== 'afgerond' && x.status !== 'gesloten')) {
      t.status = 'gesloten';
      t.herbeoordelen = false;
      uitkomst.gesloten++;
    }
    for (const i of db.inschrijvingen.filter((x) => x.persoonId === persoonId && (x.status === 'ingeschreven' || x.status === 'wachtlijst'))) {
      if ((db.sessies.find((s) => s.id === i.sessieId)?.start ?? '') < VANDAAG) continue;
      i.status = 'afgemeld';
      i.afmeldreden = 'Uit dienst';
      i.afmeldkosten = 0;
    }
    for (const cyclus of db.cycli.filter((c) => c.persoonId === persoonId && c.fase !== 'afgerond')) {
      sluitCyclusAf(db, cyclus.id, `Uit dienst per ${fmtDatum(mutatie.uitdienstdatum)}`, door);
      uitkomst.cycli++;
    }
    // Regels met de trigger "uitdienst", bijvoorbeeld een exitvragenlijst.
    for (const regel of regels.filter((r) => r.trigger === 'uitdienst')) uitkomst.toegewezen += wijsRegelToe(db, regel, [persoon]);
    return uitkomst;
  }

  if (mutatie.functieId && mutatie.functieId !== persoon.functieId) {
    persoon.functieId = mutatie.functieId;
    persoon.discipline = db.functies.find((f) => f.id === mutatie.functieId)?.discipline ?? persoon.discipline;
  }
  if (mutatie.team) persoon.team = mutatie.team;
  if (mutatie.vestiging) persoon.vestiging = mutatie.vestiging;
  if (mutatie.leidinggevendeId !== undefined && mutatie.leidinggevendeId !== persoonId) persoon.leidinggevendeId = mutatie.leidinggevendeId;
  persoon.gewijzigdOp = NU;
  persoon.gewijzigdDoor = 'AFAS';
  const naam = persoon.naam;
  log(db, door, 'AFAS-mutatie verwerkt', 'Persoon', persoonId,
    [oud.functieId, oud.team, oud.vestiging, naamVan(db, oud.leidinggevendeId)].join(', '),
    [persoon.functieId, persoon.team, persoon.vestiging, naamVan(db, persoon.leidinggevendeId)].join(', '));

  // 1. Regels: wat nu op de medewerker past en eerder niet, wordt toegewezen.
  if (persoon.functieId !== oud.functieId) uitkomst.toegewezen += verwerkGebeurtenis(db, 'functiewijziging', persoonId);
  for (const regel of regels) {
    if (EENMALIG.includes(regel.trigger) || regel.trigger === 'functiewijziging' || viel.has(regel.id)) continue;
    if (huidigeDoelgroep(db, regel).some((p) => p.id === persoonId)) uitkomst.toegewezen += wijsRegelToe(db, regel, [persoon]);
  }
  // 2. Lopende verplichtingen blijven staan; HR beslist of ze sluiten als geen regel er meer bij hoort.
  for (const t of db.toewijzingen.filter((x) => x.persoonId === persoonId && x.bron === 'regel' && x.status !== 'afgerond' && x.status !== 'gesloten')) {
    const bijItem = regels.filter((r) => r.itemId === t.itemId);
    const past = bijItem.some((r) => huidigeDoelgroep(db, r).some((p) => p.id === persoonId));
    if (bijItem.length && !past && !t.herbeoordelen) {
      t.herbeoordelen = true;
      uitkomst.herbeoordelen++;
    }
  }
  // 3. Rechten: de lopende cyclus en geplande gesprekken volgen de nieuwe leidinggevende.
  if (persoon.leidinggevendeId !== oud.leidinggevendeId) {
    for (const cyclus of db.cycli.filter((c) => c.persoonId === persoonId && c.fase !== 'afgerond')) {
      cyclus.leidinggevendeId = persoon.leidinggevendeId;
      uitkomst.cycli++;
      for (const gesprek of db.gesprekken.filter((g) => g.cyclusId === cyclus.id && !g.verslag && g.type !== 'mentor')) {
        const zonderOude = gesprek.deelnemers.filter((p) => p !== oud.leidinggevendeId || p === cyclus.mentorId);
        gesprek.deelnemers = [...new Set(persoon.leidinggevendeId ? [...zonderOude, persoon.leidinggevendeId] : zonderOude)];
      }
    }
    if (persoon.leidinggevendeId) notificeer(db, persoon.leidinggevendeId, 'toewijzing', `${naam} valt nu onder jou. Je ziet de lopende cyclus, de doelen en de studies.`, `/team/${persoonId}`);
    if (oud.leidinggevendeId) notificeer(db, oud.leidinggevendeId, 'toewijzing', `${naam} valt niet meer onder jou.`, '/team');
    notificeer(db, persoonId, 'toewijzing', persoon.leidinggevendeId ? `${naamVan(db, persoon.leidinggevendeId)} is nu je leidinggevende.` : 'Je leidinggevende is gewijzigd.', '/ontwikkeling');
  }
  if (uitkomst.herbeoordelen) {
    for (const hr of db.rolbezettingen.filter((r) => r.rol === 'hrLo')) {
      notificeer(db, hr.persoonId, 'toewijzing', `Na een mutatie van ${naam} ${uitkomst.herbeoordelen === 1 ? 'valt 1 toewijzing' : `vallen ${uitkomst.herbeoordelen} toewijzingen`} niet meer onder een regel. Beoordeel of ze kunnen sluiten.`, '/beheer/instellingen');
    }
  }
  return uitkomst;
}

/** HR beslist over een toewijzing die na een mutatie niet meer onder een regel valt: sluiten of laten staan. */
export function beoordeelToewijzing(db: Db, toewijzingId: Id, sluiten: boolean, door: Id) {
  const t = db.toewijzingen.find((x) => x.id === toewijzingId);
  if (!t) return;
  t.herbeoordelen = false;
  if (sluiten) t.status = 'gesloten';
  log(db, door, sluiten ? 'Toewijzing gesloten na mutatie' : 'Toewijzing blijft staan na mutatie', 'Toewijzing', t.id, 'open', sluiten ? 'gesloten' : 'open');
  if (sluiten) notificeer(db, t.persoonId, 'toewijzing', `${db.catalogus.find((c) => c.id === t.itemId)?.titel ?? 'Een item'} hoort niet meer bij je functie en is van je takenlijst gehaald.`, '/start');
}

/** HR sluit een cyclus met de hand af, bijvoorbeeld bij uitdiensttreding. Open stappen vervallen. */
export function sluitCyclusAf(db: Db, cyclusId: Id, reden: string, door: Id) {
  const cyclus = db.cycli.find((c) => c.id === cyclusId);
  if (!cyclus || cyclus.fase === 'afgerond') return;
  const oud = cyclus.fase;
  cyclus.fase = 'afgerond';
  cyclus.afsluitreden = reden;
  cyclus.gewijzigdOp = NU;
  cyclus.gewijzigdDoor = door;
  log(db, door, 'Cyclus afgesloten door HR', 'Cyclus', cyclus.id, oud, `afgerond: ${reden}`);
  notificeer(db, cyclus.persoonId, 'akkoord', `HR heeft je cyclus ${cyclus.jaar} afgesloten: ${reden}`, '/ontwikkeling');
}

// ---------- Akkoord op een item (LO-22) ----------

export function vraagAkkoord(db: Db, itemId: Id, persoonId: Id, motivatie: string) {
  const id = nieuwId('av');
  db.aanvragen.push({ ...stempel(id, persoonId), itemId, persoonId, motivatie, status: 'aangevraagd', beoordeeldDoorId: null, opmerking: '' });
  const leidinggevende = db.personen.find((p) => p.id === persoonId)?.leidinggevendeId;
  const titel = db.catalogus.find((c) => c.id === itemId)?.titel ?? 'een item';
  if (leidinggevende) notificeer(db, leidinggevende, 'akkoord', `${naamVan(db, persoonId)} vraagt akkoord voor ${titel}.`, '/team');
}

export function beoordeelAanvraag(db: Db, aanvraagId: Id, akkoord: boolean, opmerking: string, actorId: Id) {
  const aanvraag = db.aanvragen.find((a) => a.id === aanvraagId);
  if (!aanvraag) return;
  aanvraag.status = akkoord ? 'akkoord' : 'afgewezen';
  aanvraag.beoordeeldDoorId = actorId;
  aanvraag.opmerking = opmerking;
  const titel = db.catalogus.find((c) => c.id === aanvraag.itemId)?.titel ?? 'het item';
  log(db, actorId, akkoord ? 'Aanvraag akkoord' : 'Aanvraag afgewezen', 'Aanvraag', aanvraag.id, 'aangevraagd', aanvraag.status);
  notificeer(db, aanvraag.persoonId, 'akkoord', akkoord ? `Je aanvraag voor ${titel} is akkoord. Je kunt je nu inschrijven.` : `Je aanvraag voor ${titel} is afgewezen.`, `/ontdekken/item/${aanvraag.itemId}`);
}

// ---------- Meldingen ----------

export function markeerGelezen(db: Db, persoonId: Id, notificatieId?: Id) {
  for (const n of db.notificaties) if (n.persoonId === persoonId && (!notificatieId || n.id === notificatieId)) n.gelezen = true;
}

export function planGesprek(db: Db, cyclusId: Id, type: Gesprekstype, datum: string, deelnemers: Id[], door: Id) {
  for (const deelnemer of deelnemers.filter((p) => p !== door)) {
    notificeer(db, deelnemer, 'sessie', `${naamVan(db, door)} heeft een gesprek met je gepland op ${fmtDatum(datum)}.`, '/ontwikkeling/gesprekken');
  }
  const bestaand = db.gesprekken.find((g) => g.cyclusId === cyclusId && g.type === type && !g.verslag);
  if (bestaand) {
    bestaand.datum = datum;
    bestaand.deelnemers = deelnemers;
    return;
  }
  db.gesprekken.push({ ...stempel(nieuwId('ge'), door), cyclusId, type, datum, deelnemers, voorbereiding: '', verslag: '', vastgelegdDoor: null, bevestigdOp: null, afasReferentie: null });
}

/** De voorbereiding is van de medewerker. */
export function bewaarVoorbereiding(db: Db, gesprekId: Id, voorbereiding: string) {
  const gesprek = db.gesprekken.find((g) => g.id === gesprekId);
  if (gesprek) gesprek.voorbereiding = voorbereiding;
}

/**
 * De mentor of leidinggevende legt het verslag vast; de medewerker bevestigt daarna.
 * Wie geen begeleider in het platform heeft, legt het verslag zelf vast en bevestigt daarmee meteen.
 * Een gewijzigd verslag vraagt opnieuw om bevestiging.
 */
export function legVerslagVast(db: Db, gesprekId: Id, verslag: string, door: Id) {
  const gesprek = db.gesprekken.find((g) => g.id === gesprekId);
  const cyclus = db.cycli.find((c) => c.id === gesprek?.cyclusId);
  if (!gesprek || !cyclus) return;
  gesprek.verslag = verslag;
  gesprek.vastgelegdDoor = door;
  gesprek.gewijzigdOp = NU;
  gesprek.gewijzigdDoor = door;
  const naam = GESPREKSNAAM[gesprek.type].toLowerCase();
  if (door === cyclus.persoonId) {
    gesprek.bevestigdOp = VANDAAG;
    return;
  }
  gesprek.bevestigdOp = null;
  log(db, door, 'Gespreksverslag vastgelegd', 'Gesprek', gesprek.id, null, GESPREKSNAAM[gesprek.type]);
  if (db.instellingen.cyclusregels.verslagBevestigen) {
    notificeer(db, cyclus.persoonId, 'akkoord', `${naamVan(db, door)} heeft het verslag van je ${naam} vastgelegd. Lees het en bevestig.`, GESPREKKEN_PAD);
  }
}

export function bevestigVerslag(db: Db, gesprekId: Id, persoonId: Id) {
  const gesprek = db.gesprekken.find((g) => g.id === gesprekId);
  if (!gesprek || !gesprek.verslag) return;
  gesprek.bevestigdOp = VANDAAG;
  if (gesprek.vastgelegdDoor && gesprek.vastgelegdDoor !== persoonId) {
    notificeer(db, gesprek.vastgelegdDoor, 'akkoord', `${naamVan(db, persoonId)} heeft het verslag van het ${GESPREKSNAAM[gesprek.type].toLowerCase()} bevestigd.`, `/team/${persoonId}`);
  }
}

/** Zelfreflectie: een concept ziet alleen de medewerker; na het indienen krijgen mentor en leidinggevende een melding. */
export function bewaarZelfreflectie(db: Db, cyclusId: Id, moment: Reflectiemoment, antwoorden: string[], indienen: boolean, door: Id) {
  const cyclus = db.cycli.find((c) => c.id === cyclusId);
  if (!cyclus) return;
  let reflectie = db.zelfreflecties.find((z) => z.cyclusId === cyclusId && z.moment === moment);
  if (!reflectie) {
    reflectie = { ...stempel(nieuwId('zr'), door), cyclusId, moment, antwoorden: [], ingediendOp: null };
    db.zelfreflecties.push(reflectie);
  }
  reflectie.antwoorden = antwoorden;
  reflectie.gewijzigdOp = NU;
  reflectie.ingediendOp = indienen ? VANDAAG : null;
  if (!indienen) return;
  for (const begeleider of new Set([cyclus.mentorId, cyclus.leidinggevendeId])) {
    if (begeleider) notificeer(db, begeleider, 'feedback', `${naamVan(db, cyclus.persoonId)} heeft de zelfreflectie voor het ${GESPREKSNAAM[moment].toLowerCase()} ingediend.`, `/team/${cyclus.persoonId}`);
  }
}

/** In het platform komt deze status uit AFAS (PC-07); in de mock-up zet de leidinggevende hem met de hand. */
export function zetBeoordelingAfgerond(db: Db, cyclusId: Id, door: Id) {
  const cyclus = db.cycli.find((c) => c.id === cyclusId);
  if (!cyclus || cyclus.beoordelingAfgerond) return;
  cyclus.beoordelingAfgerond = true;
  log(db, door, 'Beoordeling afgerond (AFAS)', 'Cyclus', cyclus.id, 'open', 'afgerond');
  notificeer(db, cyclus.persoonId, 'akkoord', `Je beoordeling ${cyclus.jaar} is afgerond in AFAS.`, GESPREKKEN_PAD);
}

// ---------- Toewijzen en regels ----------

export interface ToewijsInvoer {
  itemId: Id;
  persoonIds: Id[];
  verplicht: boolean;
  deadline: string | null;
  bericht: string;
  bron: Toewijzing['bron'];
  door: Id;
}

export function wijsToe(db: Db, x: ToewijsInvoer): number {
  let aantal = 0;
  for (const persoonId of x.persoonIds) {
    if (db.toewijzingen.some((t) => t.itemId === x.itemId && t.persoonId === persoonId && t.status !== 'afgerond' && t.status !== 'gesloten')) continue;
    db.toewijzingen.push({
      ...stempel(nieuwId('tw'), x.door), itemId: x.itemId, persoonId, bron: x.bron, toegewezenDoorId: x.door,
      verplicht: x.verplicht, deadline: x.deadline, status: 'open', herhaalOp: null, herbeoordelen: false, bericht: x.bericht,
    });
    const item = db.catalogus.find((c) => c.id === x.itemId);
    notificeer(
      db, persoonId, 'toewijzing',
      `${naamVan(db, x.door)} heeft je ${x.verplicht ? 'verplicht' : 'als aanbeveling'} toegewezen: ${item?.titel ?? 'een item'}${x.deadline ? `, deadline ${fmtDatum(x.deadline)}` : ''}.`,
      item?.type === 'leerlijn' ? `/ontdekken/leerlijn/${x.itemId}` : `/ontdekken/item/${x.itemId}`,
    );
    aantal++;
  }
  log(db, x.door, `Item toegewezen aan ${aantal} personen`, 'Toewijzing', x.itemId, null, x.verplicht ? 'verplicht' : 'aanbevolen');
  return aantal;
}

export function bewaarRegel(db: Db, regel: Toewijzingsregel, door: Id) {
  const index = db.toewijzingsregels.findIndex((r) => r.id === regel.id);
  if (index >= 0) db.toewijzingsregels[index] = { ...regel, gewijzigdOp: NU, gewijzigdDoor: door };
  else db.toewijzingsregels.unshift({ ...regel, ...stempel(regel.id, door) });
  log(db, door, index >= 0 ? 'Regel gewijzigd' : 'Regel gemaakt', 'Toewijzingsregel', regel.id, null, regel.actief ? 'actief' : 'inactief');
}

export function zetRegelActief(db: Db, regelId: Id, actief: boolean, door: Id) {
  const regel = db.toewijzingsregels.find((r) => r.id === regelId);
  if (!regel) return;
  regel.actief = actief;
  log(db, door, actief ? 'Regel geactiveerd' : 'Regel gedeactiveerd', 'Toewijzingsregel', regelId, actief ? 'inactief' : 'actief', actief ? 'actief' : 'inactief');
}

// ---------- Catalogus, sessies ----------

export function bewaarItem(db: Db, item: Catalogusitem, door: Id) {
  const index = db.catalogus.findIndex((c) => c.id === item.id);
  if (index >= 0) db.catalogus[index] = { ...item, gewijzigdOp: NU, gewijzigdDoor: door };
  else db.catalogus.unshift({ ...item, ...stempel(item.id, door) });
  log(db, door, index >= 0 ? 'Item gewijzigd' : 'Item gemaakt', 'Catalogusitem', item.id, null, item.status);
}

export function bewaarSessie(db: Db, sessie: Sessie, door: Id) {
  const index = db.sessies.findIndex((x) => x.id === sessie.id);
  if (index >= 0) db.sessies[index] = { ...sessie, gewijzigdOp: NU, gewijzigdDoor: door };
  else db.sessies.push({ ...sessie, ...stempel(sessie.id, door) });
  log(db, door, index >= 0 ? `Sessie: ${sessie.status}` : 'Sessie gepland', 'Sessie', sessie.id, null, sessie.status);
}

/** Externe docent of deelnemer: tijdelijk account voor één training (LO-13, RR-05). */
export function voegExternToe(db: Db, sessieId: Id, naam: string, eMail: string, alsDocent: boolean, geldigTot: string, door: Id) {
  const id = nieuwId('p-ext');
  db.personen.push({
    ...stempel(id, door), personeelsnummer: null, naam, eMail, functieId: null, team: 'Extern', vestiging: 'Extern', werkgever: 'Extern',
    discipline: 'Extern', leidinggevendeId: null, indienstdatum: null, uitdienstdatum: null, pePlichtig: false, taal: 'nl',
  });
  db.identiteiten.push({ ...stempel(nieuwId('i'), door), persoonId: id, type: 'extern', eMail, entraObjectId: null, geldigTot });
  db.rolbezettingen.push({ ...stempel(nieuwId('r'), door), persoonId: id, rol: alsDocent ? 'externeDocent' : 'externeDeelnemer', scopeType: 'eigen', scopeId: sessieId, van: VANDAAG, tot: geldigTot });
  const sessie = db.sessies.find((x) => x.id === sessieId);
  if (alsDocent) sessie?.docentIds.push(id);
  else schrijfIn(db, sessieId, id);
  log(db, door, 'Extern account uitgenodigd', 'Persoon', id, null, `toegang tot ${geldigTot}`);
}

// ---------- Rollen en groepen ----------

export function kenRolToe(db: Db, persoonId: Id, rol: Rol, scopeType: ScopeType, scopeId: string | null, door: Id) {
  const id = nieuwId('r');
  db.rolbezettingen.push({ ...stempel(id, door), persoonId, rol, scopeType, scopeId, van: VANDAAG, tot: null });
  log(db, door, 'Rol toegekend', 'Rolbezetting', id, null, `${rol} (${scopeType})`);
}

export function trekRolIn(db: Db, rolbezettingId: Id, door: Id) {
  const r = db.rolbezettingen.find((x) => x.id === rolbezettingId);
  db.rolbezettingen = db.rolbezettingen.filter((x) => x.id !== rolbezettingId);
  if (r) log(db, door, 'Rol ingetrokken', 'Rolbezetting', r.id, r.rol, null);
}

export function maakGroep(db: Db, naam: string, leden: Id[], door: Id) {
  const id = nieuwId('g');
  db.groepen.push({ ...stempel(id, door), naam, type: 'handmatig', criteria: [], leden });
  log(db, door, 'Groep gemaakt', 'Groep', id, null, naam);
}

export function wisselGroepslid(db: Db, groepId: Id, persoonId: Id) {
  const groep = db.groepen.find((g) => g.id === groepId);
  if (!groep) return;
  groep.leden = groep.leden.includes(persoonId) ? groep.leden.filter((x) => x !== persoonId) : [...groep.leden, persoonId];
}

// ---------- Studies en facturen ----------

/**
 * De medewerker dient de studie in en tekent daarbij de overeenkomst (SM-01, SM-02).
 * De overeenkomst komt bij de documenten; HR tekent bij de goedkeuring.
 */
export function registreerStudie(db: Db, studie: Omit<Studie, keyof Stempel | 'leerdoelId' | 'getekendDoorMedewerker' | 'getekendDoorWerkgever'>, door: Id): Id {
  const id = nieuwId('st');
  db.studies.push({ ...studie, ...stempel(id, door), leerdoelId: null, getekendDoorMedewerker: VANDAAG, getekendDoorWerkgever: null });
  const bestand = `studieovereenkomst-${naamVan(db, studie.persoonId).toLowerCase().replace(/ /g, '-')}.pdf`;
  db.studiedocumenten.push({ ...stempel(nieuwId('sd'), door), studieId: id, type: 'overeenkomst', bestand, datum: VANDAAG, gevalideerdDoor: null });
  for (const hr of db.rolbezettingen.filter((r) => r.rol === 'hrLo')) {
    notificeer(db, hr.persoonId, 'studie', `${naamVan(db, studie.persoonId)} heeft een studie aangevraagd: ${studie.opleiding}.`, '/beheer/studies');
  }
  return id;
}

/** HR keurt de studie goed en tekent namens Visser & Visser. Met beide handtekeningen is de overeenkomst rond (SM-02). */
export function keurStudieGoed(db: Db, studieId: Id, door: Id) {
  const studie = db.studies.find((x) => x.id === studieId);
  if (!studie) return;
  const oud = studie.status;
  studie.getekendDoorWerkgever = VANDAAG;
  studie.status = studie.getekendDoorMedewerker ? 'overeenkomst getekend' : 'goedgekeurd';
  for (const doc of db.studiedocumenten.filter((x) => x.studieId === studieId && x.type === 'overeenkomst')) doc.gevalideerdDoor = door;
  log(db, door, 'Studie goedgekeurd en overeenkomst getekend', 'Studie', studieId, oud, studie.status);
  notificeer(db, studie.persoonId, 'studie', `Je studie ${studie.opleiding} is goedgekeurd. De overeenkomst is door beide partijen getekend.`, '/studies');
}

/** Koppelt de studie aan een leerdoel, of haalt de koppeling weg (SM-04). */
export function koppelStudieAanDoel(db: Db, studieId: Id, leerdoelId: Id | null) {
  const studie = db.studies.find((x) => x.id === studieId);
  if (studie) studie.leerdoelId = leerdoelId;
}

/**
 * Registreert een factuur van de instelling of een declaratie van de medewerker (SM-11).
 * Zonder actuele voortgang wordt hij aangehouden (SM-12).
 */
export function registreerFactuur(db: Db, studieId: Id, soort: Factuur['soort'], bedrag: number, periode: string, door: Id): Factuur['status'] | null {
  const studie = db.studies.find((x) => x.id === studieId);
  if (!studie || !(bedrag > 0)) return null;
  const status: Factuur['status'] = studieActueel(db, studie) ? 'ontvangen' : 'aangehouden';
  const id = nieuwId('fa');
  db.facturen.push({ ...stempel(id, door), studieId, soort, datum: VANDAAG, bedrag, periode, status, override: false, overrideReden: null });
  log(db, door, soort === 'factuur' ? 'Factuur geregistreerd' : 'Declaratie ingediend', 'Factuur', id, null, `${periode}, ${bedrag} euro, ${status}`);
  if (door === studie.persoonId) {
    for (const hr of db.rolbezettingen.filter((r) => r.rol === 'hrLo')) {
      notificeer(db, hr.persoonId, 'studie', `${naamVan(db, studie.persoonId)} heeft een declaratie ingediend voor ${studie.opleiding}.`, '/beheer/studies');
    }
  } else if (status === 'aangehouden') {
    notificeer(db, studie.persoonId, 'studie', `Een ${soort} voor ${periode} wordt aangehouden tot je je studievoortgang uploadt.`, '/studies');
  }
  return status;
}

/** Meldt een overschreden budget aan de verantwoordelijke manager en HR; per jaar één melding per budget (SM-14). */
function meldBudgetoverschrijding(db: Db, studie: Studie) {
  const jaar = Number(VANDAAG.slice(0, 4));
  const persoon = db.personen.find((p) => p.id === studie.persoonId);
  const hr = db.rolbezettingen.filter((r) => r.rol === 'hrLo').map((r) => r.persoonId);
  const eigen = budgetPerStudie(db, jaar).find((b) => b.studie.id === studie.id);
  if (eigen?.over && persoon) {
    const tekst = `Studiekosten van ${persoon.naam} zijn in ${jaar} hoger dan afgesproken: ${eigen.besteed} van ${eigen.budget} euro.`;
    for (const ontvanger of new Set([persoon.leidinggevendeId, ...hr])) if (ontvanger) notificeer(db, ontvanger, 'studie', tekst, '/beheer/studies', `n-bs-${studie.id}-${jaar}-${ontvanger}`);
  }
  const discipline = budgetPerDiscipline(db, jaar).find((b) => b.naam === persoon?.discipline);
  if (discipline?.over) {
    const verantwoordelijk = db.rolbezettingen.filter((r) => r.rol === 'disciplineverantwoordelijke' && r.scopeId === discipline.naam).map((r) => r.persoonId);
    const tekst = `Het studiebudget ${jaar} van ${discipline.naam} is overschreden: ${discipline.besteed} van ${discipline.budget} euro.`;
    for (const ontvanger of new Set([...verantwoordelijk, persoon?.leidinggevendeId, ...hr])) if (ontvanger) notificeer(db, ontvanger, 'studie', tekst, '/beheer/studies', `n-bd-${discipline.naam}-${jaar}-${ontvanger}`);
  }
}

export function zetStudiestatus(db: Db, studieId: Id, status: Studie['status'], door: Id) {
  const studie = db.studies.find((x) => x.id === studieId);
  if (!studie) return;
  const oud = studie.status;
  studie.status = status;
  if (status === 'actief' && !studie.laatsteUpdate) studie.laatsteUpdate = VANDAAG;
  log(db, door, 'Studiestatus gewijzigd', 'Studie', studieId, oud, status);
}

/** Medewerker uploadt curriculum en voortgang: studie is weer actueel en aangehouden facturen komen vrij voor beoordeling (SM-08, SM-12). */
export function werkStudieBij(db: Db, studieId: Id, door: Id) {
  const studie = db.studies.find((x) => x.id === studieId);
  if (!studie) return;
  studie.laatsteUpdate = VANDAAG;
  db.studiedocumenten.push({ ...stempel(nieuwId('sd'), door), studieId, type: 'voortgang', bestand: `voortgang-${VANDAAG}.pdf`, datum: VANDAAG, gevalideerdDoor: null });
  for (const f of db.facturen.filter((x) => x.studieId === studieId && x.status === 'aangehouden')) f.status = 'ontvangen';
}

export function werkVakBij(db: Db, vakId: Id, velden: Partial<Studievak>) {
  const vak = db.studievakken.find((v) => v.id === vakId);
  if (vak) Object.assign(vak, velden);
}

export function voegVakToe(db: Db, studieId: Id, naam: string, door: Id) {
  db.studievakken.push({ ...stempel(nieuwId('sv'), door), studieId, naam, studiepunten: 5, periode: '2026-2027', status: 'gepland', poging: 1, resultaat: null });
}

/** Vrijgave kan alleen bij een actuele studie; anders alleen met gemotiveerde override, die wordt gelogd (SM-12, SM-13). */
export function geefFactuurVrij(db: Db, factuurId: Id, actorId: Id, overrideReden: string | null): boolean {
  const factuur = db.facturen.find((f) => f.id === factuurId);
  const studie = factuur && db.studies.find((x) => x.id === factuur.studieId);
  if (!factuur || !studie) return false;
  const actueel = studieActueel(db, studie);
  if (!actueel && !overrideReden) return false;
  const oud: Factuur['status'] = factuur.status;
  factuur.status = 'vrijgegeven';
  factuur.override = !actueel;
  factuur.overrideReden = actueel ? null : overrideReden;
  log(db, actorId, actueel ? 'Factuur vrijgegeven' : 'Factuur vrijgegeven met override', 'Factuur', factuur.id, oud, actueel ? 'vrijgegeven' : `vrijgegeven, override: ${overrideReden}`);
  notificeer(db, studie.persoonId, 'studie', `Je ${factuur.soort} voor ${factuur.periode} is vrijgegeven voor betaling.`, '/studies');
  meldBudgetoverschrijding(db, studie);
  return true;
}

/**
 * HR valideert de uitgelezen voortgangsrapportage (SM-07). De regels komen in het curriculum:
 * een bestaand vak wordt bijgewerkt, een nieuw vak komt erbij. Geeft terug hoeveel vakken zijn bijgewerkt en toegevoegd.
 */
export function valideerDocument(
  db: Db, documentId: Id, regels: { vak: string; status: string; poging: number; resultaat: string | null }[], door: Id,
): { bijgewerkt: number; toegevoegd: number } {
  const uitkomst = { bijgewerkt: 0, toegevoegd: 0 };
  const doc = db.studiedocumenten.find((d) => d.id === documentId);
  if (!doc) return uitkomst;
  doc.gevalideerdDoor = door;
  const studie = db.studies.find((x) => x.id === doc.studieId);
  if (studie) studie.laatsteUpdate = doc.datum;
  for (const regel of regels) {
    const status = regel.status as Studievak['status'];
    const vak = db.studievakken.find((v) => v.studieId === doc.studieId && v.naam.toLowerCase() === regel.vak.toLowerCase());
    if (vak) {
      Object.assign(vak, { status, poging: regel.poging, resultaat: regel.resultaat, gewijzigdOp: NU, gewijzigdDoor: door });
      uitkomst.bijgewerkt++;
    } else {
      db.studievakken.push({ ...stempel(nieuwId('sv'), door), studieId: doc.studieId, naam: regel.vak, studiepunten: 5, periode: '2026-2027', status, poging: regel.poging, resultaat: regel.resultaat });
      uitkomst.toegevoegd++;
    }
  }
  log(db, door, 'Voortgangsimport gevalideerd', 'Studiedocument', documentId, null, `${uitkomst.bijgewerkt} bijgewerkt, ${uitkomst.toegevoegd} toegevoegd`);
  if (studie) notificeer(db, studie.persoonId, 'studie', 'De voortgangsrapportage van je instelling is verwerkt. Bekijk je curriculum.', '/studies');
  return uitkomst;
}

// ---------- Leerdossier ----------

export function uploadCertificaat(db: Db, persoonId: Id, titel: string, datum: string, duur: number, peRelevant: boolean, leerdoelId: Id | null) {
  db.leerrecords.push({
    ...stempel(nieuwId('lr'), persoonId), persoonId, bronType: 'extern', bronId: null, titel, datum, duur, peRelevant, leerdoelId,
    bewijsDocument: `certificaat-${titel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
    certificaatnummer: null, score: null,
  });
}

export function bewaarReflectie(db: Db, doelId: Id, reflectie: string) {
  const doel = db.leerdoelen.find((d) => d.id === doelId);
  if (doel) doel.reflectie = reflectie;
}

export function bewaarInstellingen(db: Db, velden: Partial<Db['instellingen']>, door: Id) {
  Object.assign(db.instellingen, velden);
  log(db, door, 'Instellingen gewijzigd', 'Instellingen', 'instellingen', null, JSON.stringify(velden));
}

// ---------- Profiel en persoonlijke instellingen ----------

/** Bewaart een wijziging in de persoonlijke instellingen; de eerste keer ontstaat het record. */
export function bewaarVoorkeuren(db: Db, persoonId: Id, wijziging: Partial<Omit<Voorkeuren, keyof Stempel | 'persoonId'>>) {
  let record = db.voorkeuren.find((v) => v.persoonId === persoonId);
  if (!record) {
    record = { ...standaardVoorkeuren(persoonId), aangemaaktOp: NU };
    db.voorkeuren.push(record);
  }
  Object.assign(record, wijziging, { gewijzigdOp: NU, gewijzigdDoor: persoonId });
  // Meldingen over afspraken en events blijven op elk kanaal aan.
  for (const soort of VERPLICHTE_MELDINGEN) record.meldingen[soort] = { platform: true, teams: true, eMail: true };
}

/** Verzoek om een gegeven uit AFAS te corrigeren; HR krijgt een melding en verwerkt het in AFAS (AVG). */
export function vraagCorrectie(db: Db, persoonId: Id, veld: string, toelichting: string) {
  const id = nieuwId('cv');
  db.correctieverzoeken.unshift({ ...stempel(id, persoonId), persoonId, veld, toelichting, status: 'ingediend', datum: VANDAAG });
  log(db, persoonId, 'Correctie aangevraagd', 'Persoon', persoonId, veld, toelichting);
  for (const hr of db.rolbezettingen.filter((r) => r.rol === 'hrLo')) {
    notificeer(db, hr.persoonId, 'akkoord', `${naamVan(db, persoonId)} vraagt een correctie van ${veld.toLowerCase()} in AFAS.`, '/beheer');
  }
}

/** HR heeft de correctie in AFAS doorgevoerd; de aanvrager krijgt bericht. */
export function verwerkCorrectie(db: Db, verzoekId: Id, actorId: Id) {
  const verzoek = db.correctieverzoeken.find((c) => c.id === verzoekId);
  if (!verzoek || verzoek.status === 'verwerkt') return;
  verzoek.status = 'verwerkt';
  verzoek.gewijzigdOp = NU;
  verzoek.gewijzigdDoor = actorId;
  log(db, actorId, 'Correctie verwerkt in AFAS', 'Persoon', verzoek.persoonId, 'ingediend', verzoek.veld);
  notificeer(db, verzoek.persoonId, 'akkoord', `Je correctie van ${verzoek.veld.toLowerCase()} is verwerkt in AFAS.`, '/profiel');
}

// ---------- Functie en loopbaan ----------

function loopbaanrecord(db: Db, persoonId: Id): Loopbaanprofiel {
  let record = db.loopbaanprofielen.find((p) => p.persoonId === persoonId);
  if (!record) {
    record = { ...stempel(nieuwId('lp'), persoonId), persoonId, doelFunctieId: null, inschattingen: [] };
    db.loopbaanprofielen.push(record);
  }
  record.gewijzigdOp = NU;
  record.gewijzigdDoor = persoonId;
  return record;
}

/** De medewerker schat zichzelf in op een competentie; met niveau null vervalt de inschatting. Vrijwillig, en geen beoordeling. */
export function bewaarInschatting(db: Db, persoonId: Id, competentieId: Id, niveau: Niveau | null, toelichting: string) {
  const record = loopbaanrecord(db, persoonId);
  record.inschattingen = record.inschattingen.filter((i) => i.competentieId !== competentieId);
  if (niveau) record.inschattingen.push({ competentieId, niveau, toelichting: toelichting.trim(), datum: VANDAAG });
}

/** Legt de functie vast waar de medewerker naartoe wil; null volgt weer het pad. */
export function kiesRichting(db: Db, persoonId: Id, functieId: Id | null) {
  loopbaanrecord(db, persoonId).doelFunctieId = functieId;
}

/** Zet een tekst onder de voorbereiding van een gesprek, zonder wat er al staat te overschrijven. */
export function vulVoorbereidingAan(db: Db, gesprekId: Id, tekst: string) {
  const gesprek = db.gesprekken.find((g) => g.id === gesprekId);
  if (!gesprek) return;
  gesprek.voorbereiding = [gesprek.voorbereiding.trim(), tekst].filter(Boolean).join('\n\n');
}

/** HR beheert per functie de niveaus, het pad en de overige eisen (B12). */
export function bewaarFunctieprofiel(db: Db, functie: Functie, door: Id) {
  const index = db.functies.findIndex((f) => f.id === functie.id);
  if (index < 0) return;
  // De lijst met competenties volgt uit de niveaus, in de vaste volgorde.
  const competentieIds = db.competenties.map((k) => k.id).filter((k) => k in functie.niveaus);
  db.functies[index] = { ...functie, competentieIds, gewijzigdOp: NU, gewijzigdDoor: door };
  log(db, door, 'Functieprofiel gewijzigd', 'Functie', functie.id, null, `${competentieIds.length} competenties, ${functie.eisen.length} overige eisen`);
}

export function bewaarNiveaubeschrijvingen(db: Db, competentieId: Id, beschrijvingen: Competentie['niveaubeschrijvingen'], door: Id) {
  const competentie = db.competenties.find((k) => k.id === competentieId);
  if (!competentie) return;
  competentie.niveaubeschrijvingen = beschrijvingen;
  competentie.gewijzigdOp = NU;
  competentie.gewijzigdDoor = door;
  log(db, door, 'Niveaubeschrijvingen gewijzigd', 'Competentie', competentieId, null, null);
}
