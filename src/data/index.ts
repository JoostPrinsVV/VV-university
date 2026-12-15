import { competenties, functies, groepen, identiteiten, personen, rolbezettingen } from './basis';
import { aanvragen, catalogus, evaluaties, inschrijvingen, interesses, leerlijnstappen, leerrecords, sessies, toewijzingen, toewijzingsregels } from './leren';
import { loopbaanprofielen } from './loopbaan';
import { cycli, feedbackverzoeken, gesprekken, leerdoelen, zelfreflecties } from './ontwikkeling';
import { facturen, studiedocumenten, studies, studievakken } from './studies';
import type { Db } from './types';
import { voorkeuren } from './voorkeuren';

/** Verse kopie van alle dummydata; ook gebruikt door "Demo resetten". */
export function startDb(): Db {
  return structuredClone({
    personen,
    identiteiten,
    functies,
    competenties,
    rolbezettingen,
    groepen,
    cycli,
    leerdoelen,
    feedbackverzoeken,
    gesprekken,
    zelfreflecties,
    catalogus,
    leerlijnstappen,
    interesses,
    sessies,
    inschrijvingen,
    evaluaties,
    toewijzingen,
    toewijzingsregels,
    leerrecords,
    studies,
    studievakken,
    studiedocumenten,
    facturen,
    aanvragen,
    notificaties: [],
    voorkeuren,
    correctieverzoeken: [],
    loopbaanprofielen,
    auditlog: [
      { id: 'al-1', actorId: 'p-fatima', actie: 'Factuur vrijgegeven', entiteit: 'Factuur', entiteitId: 'fa-3', oudeWaarde: 'ontvangen', nieuweWaarde: 'vrijgegeven', tijdstip: '2026-11-28T10:14:00' },
      { id: 'al-2', actorId: 'p-iris', actie: 'Aanwezigheid gecorrigeerd', entiteit: 'Inschrijving', entiteitId: 'in-21', oudeWaarde: 'aanwezig', nieuweWaarde: 'afwezig', tijdstip: '2026-11-18T16:20:00' },
      { id: 'al-3', actorId: 'p-fatima', actie: 'Regel geactiveerd', entiteit: 'Toewijzingsregel', entiteitId: 'tr-7', oudeWaarde: 'inactief', nieuweWaarde: 'actief', tijdstip: '2026-11-12T09:02:00' },
    ],
    instellingen: {
      interesseDrempel: 10,
      studieActueelMaanden: 6,
      herinneringDagen: [14, 3],
      aantalFeedbackgevers: 3,
      minimaleGroepsgrootte: 5,
      cyclusJaar: 2027,
      cyclusTermijnen: {
        start: '2026-12-31',
        doelen: '2027-01-31',
        feedback: '2027-05-31',
        voortgang: '2027-06-30',
        eind: '2027-12-15',
        afgerond: '2027-12-31',
      },
      cyclusregels: {
        mentorgesprekken: ['2027-03-31', '2027-09-30'],
        zelfreflectieVerplicht: true,
        feedbackVerplicht: true,
        verslagBevestigen: true,
        voorbereidingDagen: 7,
        doelZonderActiviteitDagen: 90,
      },
      cyclusuitzonderingen: [],
      studie: {
        terugbetaalMaanden: 36,
        budgetPerDiscipline: { Accountancy: 15000, Audit: 12000, Belastingadvies: 8000, Diensten: 5000 },
      },
      annuleringDagen: 7,
    },
  } satisfies Db);
}

export * from './types';
export { NIVEAUS, niveauNaam } from './loopbaan';
export { MELDSOORTEN, standaardVoorkeuren, VERPLICHTE_MELDINGEN } from './voorkeuren';
