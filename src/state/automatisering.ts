// Automatisch gedrag van het platform: meldingen, regels en de dagelijkse verwerking.
// In productie draait dit als achtergrondtaak (Azure Functions); in de mock-up in de browser.
import type { Db, Id, Notificatiesoort, Persoon, Regeltrigger, Toewijzingsregel } from '../data';
import { VERPLICHTE_MELDINGEN } from '../data';
import { dagenTot, fmtDatum, NU, plusDagen, VANDAAG } from '../lib/datum';
import { doelgroep, geldigTot, heeftAfgerond, inDienst, itemVan, naamVan, studieActueel } from './selectors';
import { cyclusstappen } from './cyclus';

const itemPad = (db: Db, itemId: Id): string =>
  itemVan(db, itemId)?.type === 'leerlijn' ? `/ontdekken/leerlijn/${itemId}` : `/ontdekken/item/${itemId}`;

/** Zet een melding klaar. Met een sleutel komt dezelfde melding er maar één keer. */
export function notificeer(db: Db, persoonId: Id, soort: Notificatiesoort, tekst: string, link: string | null, sleutel?: string): boolean {
  const id = sleutel ?? `n-${Math.random().toString(36).slice(2, 9)}`;
  if (db.notificaties.some((n) => n.id === id)) return false;
  // Wie een soort melding heeft uitgezet, krijgt die niet; verplichte meldingen gaan altijd door.
  const voorkeur = db.voorkeuren.find((v) => v.persoonId === persoonId);
  if (voorkeur && !VERPLICHTE_MELDINGEN.includes(soort) && !voorkeur.meldingen[soort].platform) return false;
  db.notificaties.unshift({ id, aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: 'systeem', persoonId, soort, tekst, link, datum: NU, gelezen: false });
  return true;
}

const heeftOpenToewijzing = (db: Db, persoonId: Id, itemId: Id): boolean =>
  db.toewijzingen.some((t) => t.itemId === itemId && t.persoonId === persoonId && t.status !== 'afgerond' && t.status !== 'gesloten');

/** Een afronding die nog langer dan 30 dagen geldig is, hoeft niet opnieuw. */
function nogGeldig(db: Db, persoonId: Id, itemId: Id): boolean {
  if (!heeftAfgerond(db, persoonId, itemId)) return false;
  const tot = geldigTot(db, persoonId, itemId);
  return !tot || dagenTot(tot) > 30;
}

function wijsAutomatischToe(db: Db, persoonId: Id, itemId: Id, verplicht: boolean, deadline: string | null): boolean {
  if (heeftOpenToewijzing(db, persoonId, itemId) || nogGeldig(db, persoonId, itemId)) return false;
  const item = itemVan(db, itemId);
  if (!item) return false;
  db.toewijzingen.push({
    id: `tw-${Math.random().toString(36).slice(2, 9)}`, aangemaaktOp: NU, gewijzigdOp: NU, gewijzigdDoor: 'systeem',
    itemId, persoonId, bron: 'regel', toegewezenDoorId: null, verplicht, deadline, status: 'open', herhaalOp: null, herbeoordelen: false, bericht: '',
  });
  notificeer(db, persoonId, 'toewijzing', `Nieuw ${verplicht ? 'verplicht' : 'aanbevolen'} item voor je klaargezet: ${item.titel}${deadline ? `, deadline ${fmtDatum(deadline)}` : ''}.`, itemPad(db, itemId));
  return true;
}

/** Medewerkers in dienst die nu onder de regel vallen. */
export const huidigeDoelgroep = (db: Db, regel: Toewijzingsregel): Persoon[] => {
  const actief = new Set(inDienst(db).map((p) => p.id));
  return doelgroep(db, regel.doelgroepcriteria, regel.uitsluitingen).filter((p) => actief.has(p.id));
};

/** Wijst het item van de regel toe aan de gegeven personen; geeft het aantal nieuwe toewijzingen terug. */
export function wijsRegelToe(db: Db, regel: Toewijzingsregel, personen: Persoon[]): number {
  const deadline = regel.termijnDagen ? plusDagen(VANDAAG, regel.termijnDagen) : null;
  return personen.filter((p) => wijsAutomatischToe(db, p.id, regel.itemId, regel.verplicht, deadline)).length;
}

/**
 * Een gebeurtenis start de actieve regels met die trigger (TW-07, TW-08).
 * Bij "item afgerond" telt alleen de regel die op dat item volgt.
 */
export function verwerkGebeurtenis(db: Db, trigger: Regeltrigger, persoonId: Id, itemId?: Id): number {
  const persoon = db.personen.find((p) => p.id === persoonId);
  if (!persoon) return 0;
  let aantal = 0;
  for (const regel of db.toewijzingsregels) {
    if (!regel.actief || regel.trigger !== trigger) continue;
    if (trigger === 'item afgerond' && regel.naItemId !== itemId) continue;
    if (!doelgroep(db, regel.doelgroepcriteria, regel.uitsluitingen).some((p) => p.id === persoonId)) continue;
    aantal += wijsRegelToe(db, regel, [persoon]);
  }
  return aantal;
}

export interface Verwerkingsresultaat {
  opnieuwToegewezen: number;
  herinneringen: number;
  escalaties: number;
  studiesignalen: number;
  /** Externe accounts waarvan de toegang is vervallen (RR-05). */
  gedeactiveerd: number;
  overig: number;
}

/**
 * De dagelijkse run: verlopen geldigheid opnieuw toewijzen (LO-19), herinneringen en escalaties (TW-03),
 * studiesignalen (SM-09) en het signaal bij een volle interesselijst (LO-05).
 * Elke melding heeft een vaste sleutel, dus opnieuw draaien geeft geen dubbele meldingen.
 */
export function dagelijkseVerwerking(db: Db): Verwerkingsresultaat {
  const r: Verwerkingsresultaat = { opnieuwToegewezen: 0, herinneringen: 0, escalaties: 0, studiesignalen: 0, gedeactiveerd: 0, overig: 0 };
  const hr = db.rolbezettingen.filter((x) => x.rol === 'hrLo').map((x) => x.persoonId);
  const medewerkers = inDienst(db);

  // 1. Verplichte items met een geldigheidsduur die binnen 30 dagen verloopt of al verlopen is.
  for (const item of db.catalogus.filter((c) => c.verplicht && c.geldigheidMaanden && c.status === 'gepubliceerd')) {
    for (const p of medewerkers) {
      const tot = geldigTot(db, p.id, item.id);
      if (!tot || dagenTot(tot) > 30) continue;
      const deadline = dagenTot(tot) >= 0 ? tot : plusDagen(VANDAAG, 14);
      if (wijsAutomatischToe(db, p.id, item.id, true, deadline)) r.opnieuwToegewezen++;
    }
  }

  // 2. Herinneringen vóór de deadline en escalatie erna.
  const drempels = [...db.instellingen.herinneringDagen].sort((a, b) => a - b);
  for (const t of db.toewijzingen) {
    if (t.status === 'afgerond' || t.status === 'gesloten' || !t.deadline) continue;
    const item = itemVan(db, t.itemId);
    if (!item) continue;
    const dagen = dagenTot(t.deadline);
    const pad = itemPad(db, t.itemId);
    if (dagen >= 0) {
      const drempel = drempels.find((d) => dagen <= d);
      if (drempel !== undefined && notificeer(db, t.persoonId, 'herinnering', `Herinnering: ${item.titel} moet af zijn op ${fmtDatum(t.deadline)}.`, pad, `n-h-${t.id}-${drempel}`)) r.herinneringen++;
      continue;
    }
    if (!t.verplicht) continue;
    const persoon = db.personen.find((p) => p.id === t.persoonId);
    if (notificeer(db, t.persoonId, 'escalatie', `Te laat: ${item.titel} had af moeten zijn op ${fmtDatum(t.deadline)}. Je leidinggevende en HR zijn geïnformeerd.`, pad, `n-e-${t.id}`)) r.escalaties++;
    if (persoon?.leidinggevendeId) notificeer(db, persoon.leidinggevendeId, 'escalatie', `${persoon.naam} is te laat met ${item.titel} (deadline ${fmtDatum(t.deadline)}).`, `/team/${persoon.id}`, `n-el-${t.id}`);
    for (const h of hr) notificeer(db, h, 'escalatie', `${naamVan(db, t.persoonId)} is te laat met ${item.titel} (deadline ${fmtDatum(t.deadline)}).`, '/beheer/rapportages', `n-eh-${t.id}-${h}`);
  }

  // 3. Studies zonder actuele voortgang.
  for (const studie of db.studies.filter((s) => s.status === 'actief' && !studieActueel(db, s))) {
    const persoon = db.personen.find((p) => p.id === studie.persoonId);
    const sleutel = `${studie.id}-${studie.laatsteUpdate}`;
    if (notificeer(db, studie.persoonId, 'studie', `Je studievoortgang is niet meer actueel. Upload je curriculum en resultaten; facturen worden tot die tijd aangehouden.`, '/studies', `n-s-${sleutel}`)) r.studiesignalen++;
    if (persoon?.leidinggevendeId) notificeer(db, persoon.leidinggevendeId, 'studie', `De studievoortgang van ${persoon.naam} is niet actueel.`, `/team/${persoon.id}`, `n-sl-${sleutel}`);
  }

  // 4. Interesselijst boven de drempel: signaal aan HR / L&O.
  for (const item of db.catalogus) {
    const aantal = db.interesses.filter((i) => i.itemId === item.id).length;
    if (aantal < db.instellingen.interesseDrempel) continue;
    for (const h of hr) if (notificeer(db, h, 'sessie', `${aantal} collega's hebben interesse in ${item.titel}. Plan een groep in.`, '/beheer/interesselijsten', `n-i-${item.id}-${h}`)) r.overig++;
  }

  // Externe accounts na de einddatum: de toegang vervalt en HR krijgt een melding (RR-05).
  for (const identiteit of db.identiteiten.filter((i) => i.type === 'extern' && !!i.geldigTot && i.geldigTot < VANDAAG)) {
    const rollen = db.rolbezettingen.filter((x) => x.persoonId === identiteit.persoonId && (x.rol === 'externeDocent' || x.rol === 'externeDeelnemer'));
    if (!rollen.length) continue;
    db.rolbezettingen = db.rolbezettingen.filter((x) => !rollen.includes(x));
    db.auditlog.unshift({
      id: `al-${Math.random().toString(36).slice(2, 8)}`, actorId: 'systeem', actie: 'Extern account gedeactiveerd', entiteit: 'Persoon',
      entiteitId: identiteit.persoonId, oudeWaarde: `toegang tot ${identiteit.geldigTot}`, nieuweWaarde: 'gedeactiveerd', tijdstip: NU,
    });
    for (const h of hr) notificeer(db, h, 'sessie', `Het externe account van ${naamVan(db, identiteit.persoonId)} is gedeactiveerd: de toegang liep tot ${fmtDatum(identiteit.geldigTot)}.`, '/beheer/rollen-en-groepen', `n-x-${identiteit.id}-${h}`);
    r.gedeactiveerd++;
  }

  // Een studie met een getekende overeenkomst wordt actief op de startdatum (SM-02).
  for (const studie of db.studies.filter((x) => x.status === 'overeenkomst getekend' && x.start <= VANDAAG)) {
    studie.status = 'actief';
    studie.laatsteUpdate = studie.laatsteUpdate ?? VANDAAG;
  }

  // Reflectieverslag PE: herinneringen richting 31 januari, daarna een melding aan de leidinggevende (PC-09).
  const peJaar = Number(VANDAAG.slice(0, 4));
  const peDeadline = `${peJaar + 1}-01-31`;
  for (const p of medewerkers.filter((x) => x.pePlichtig)) {
    const cyclus = db.cycli.find((c) => c.persoonId === p.id && c.jaar === peJaar);
    const open = db.leerdoelen.filter((d) => d.cyclusId === cyclus?.id && d.isPeDoel && !d.reflectie.trim());
    if (!open.length) continue;
    const dagen = dagenTot(peDeadline);
    if (dagen >= 0) {
      const drempel = [3, 14, 30, 60].find((d) => dagen <= d);
      const tekst = `Je reflectieverslag PE ${peJaar} moet klaar zijn op ${fmtDatum(peDeadline)}. Bij ${open.length === 1 ? '1 PE-doel' : `${open.length} PE-doelen`} ontbreekt je reflectie nog.`;
      if (drempel !== undefined && notificeer(db, p.id, 'herinnering', tekst, '/leerdossier', `n-pe-${p.id}-${peJaar}-${drempel}`)) r.herinneringen++;
      continue;
    }
    if (notificeer(db, p.id, 'escalatie', `Te laat: je reflectieverslag PE ${peJaar} had klaar moeten zijn op ${fmtDatum(peDeadline)}.`, '/leerdossier', `n-pee-${p.id}-${peJaar}`)) r.escalaties++;
    if (p.leidinggevendeId) notificeer(db, p.leidinggevendeId, 'escalatie', `${p.naam} heeft het reflectieverslag PE ${peJaar} nog niet afgerond.`, `/team/${p.id}`, `n-peel-${p.id}-${peJaar}`);
  }

  // Evaluatie nog niet ingevuld: herinnering vanaf 24 uur na de sessie, zolang de evaluatie openstaat (LO-12).
  for (const sessie of db.sessies) {
    if (sessie.status === 'geannuleerd' || sessie.status === 'geëvalueerd' || sessie.status === 'gesloten' || dagenTot(sessie.eind) > -1) continue;
    if (!itemVan(db, sessie.itemId)?.evaluatieVerplicht) continue;
    for (const i of db.inschrijvingen.filter((x) => x.sessieId === sessie.id && x.status === 'aanwezig')) {
      if (db.evaluaties.some((e) => e.sessieId === sessie.id && e.persoonId === i.persoonId)) continue;
      if (notificeer(db, i.persoonId, 'herinnering', `Evalueer ${sessie.titel} van ${fmtDatum(sessie.start)}. Daarna krijg je je deelnamebewijs.`, `/check-in/${sessie.id}`, `n-ev-${i.id}`)) r.herinneringen++;
    }
  }

  // 5. Verplichte stappen in de cyclus: herinnering vóór de termijn, daarna een melding aan mentor en leidinggevende (PC-08).
  for (const cyclus of db.cycli) {
    if (cyclus.fase === 'afgerond') continue;
    for (const stap of cyclusstappen(db, cyclus)) {
      if (!stap.verplicht || !stap.actie || (stap.status !== 'open' && stap.status !== 'te laat')) continue;
      const dagen = dagenTot(stap.termijn);
      const sleutel = `${cyclus.id}-${stap.id}`;
      if (dagen >= 0) {
        const drempel = drempels.find((d) => dagen <= d);
        if (drempel !== undefined && notificeer(db, cyclus.persoonId, 'herinnering', `Cyclus ${cyclus.jaar}: ${stap.actie.tekst}, uiterlijk ${fmtDatum(stap.termijn)}.`, stap.actie.pad, `n-ch-${sleutel}-${drempel}`)) r.herinneringen++;
        continue;
      }
      if (notificeer(db, cyclus.persoonId, 'escalatie', `Te laat in je cyclus ${cyclus.jaar}: ${stap.label} had klaar moeten zijn op ${fmtDatum(stap.termijn)}.`, stap.actie.pad, `n-ce-${sleutel}`)) r.escalaties++;
      for (const begeleider of new Set([cyclus.mentorId, cyclus.leidinggevendeId])) {
        if (begeleider) notificeer(db, begeleider, 'escalatie', `${naamVan(db, cyclus.persoonId)} is te laat met ${stap.label} in de cyclus ${cyclus.jaar}.`, `/team/${cyclus.persoonId}`, `n-cel-${sleutel}-${begeleider}`);
      }
    }
  }

  return r;
}
