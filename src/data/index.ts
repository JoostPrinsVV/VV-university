import { competenties, functies, groepen, identiteiten, personen, rolbezettingen } from './basis';
import { catalogus, evaluaties, inschrijvingen, interesses, leerlijnstappen, leerrecords, sessies, toewijzingen, toewijzingsregels } from './leren';
import { cycli, feedbackverzoeken, gesprekken, leerdoelen } from './ontwikkeling';
import { facturen, studiedocumenten, studies, studievakken } from './studies';
import type { Db } from './types';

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
    },
  } satisfies Db);
}

export * from './types';
