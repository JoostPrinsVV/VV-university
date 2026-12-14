// Alle mutaties op de dummydata. Elke functie past de meegegeven db aan;
// de store zorgt voor de kopie en het opslaan. Later te vervangen door API-aanroepen.
import { standaardVoorkeuren, VERPLICHTE_MELDINGEN, type Voorkeuren } from '../data';
import type {
  Catalogusitem, Competentie, Db, Factuur, Feedbackronde, Functie, Gesprekstype, Id, Inschrijving, Leerdoel, Loopbaanprofiel, Niveau, Reflectiemoment, Rol, ScopeType,
  Sessie, Stempel, Studie, Studievak, Toewijzing, Toewijzingsregel,
} from '../data';
import { maakCertificaatnummer, MET_BEWIJS, volgnummerVan } from '../lib/certificaat';
import { fmtDatum, NU, plusDagen, VANDAAG } from '../lib/datum';
import { notificeer, verwerkGebeurtenis } from './automatisering';
import { GESPREKKEN_PAD, GESPREKSNAAM, RONDENAAM } from './cyclus';
import { bezetting, heeftAfgerond, naamVan, studieActueel } from './selectors';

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
  } else {
    db.inschrijvingen.push({ ...stempel(nieuwId('in'), persoonId), sessieId, persoonId, status, afmeldreden: null, aanwezig: null, ingechecktOp: null });
  }
  if (bezetting(db, sessieId) >= sessie.capaciteit && sessie.status === 'inschrijving open') sessie.status = 'vol';
  return status;
}

export function meldAf(db: Db, sessieId: Id, persoonId: Id, reden: string) {
  const i = db.inschrijvingen.find((x) => x.sessieId === sessieId && x.persoonId === persoonId);
  if (!i) return;
  i.status = 'afgemeld';
  i.afmeldreden = reden;
  const sessie = db.sessies.find((x) => x.id === sessieId)!;
  log(db, persoonId, 'Afgemeld voor sessie', 'Inschrijving', i.id, 'ingeschreven', `afgemeld: ${reden}`);
  // Melding aan docent en secretariaat (LO-14).
  const ontvangers = [...sessie.docentIds, ...db.rolbezettingen.filter((r) => r.rol === 'secretariaat').map((r) => r.persoonId)];
  for (const o of ontvangers) notificeer(db, o, 'sessie', `${naamVan(db, persoonId)} heeft zich afgemeld voor ${sessie.titel} (${reden}).`, null);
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
      verplicht: x.verplicht, deadline: x.deadline, status: 'open', herhaalOp: null, bericht: x.bericht,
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

export function registreerStudie(db: Db, studie: Omit<Studie, keyof Stempel>, door: Id): Id {
  const id = nieuwId('st');
  db.studies.push({ ...studie, ...stempel(id, door) });
  return id;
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
  notificeer(db, studie.persoonId, 'studie', `Je factuur voor ${factuur.periode} is vrijgegeven voor betaling.`, '/studies');
  return true;
}

export function valideerDocument(db: Db, documentId: Id, door: Id) {
  const doc = db.studiedocumenten.find((d) => d.id === documentId);
  if (!doc) return;
  doc.gevalideerdDoor = door;
  const studie = db.studies.find((x) => x.id === doc.studieId);
  if (studie) studie.laatsteUpdate = doc.datum;
  log(db, door, 'Voortgangsimport gevalideerd', 'Studiedocument', documentId, null, 'gevalideerd');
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
