import { s } from './basis';
import type { Meldkanaal, Notificatiesoort, Voorkeuren } from './types';

/** Soorten meldingen, in de volgorde van het instellingenscherm. */
export const MELDSOORTEN: { id: Notificatiesoort; naam: string; uitleg: string }[] = [
  { id: 'herinnering', naam: 'Herinneringen', uitleg: 'Een deadline van een verplicht of toegewezen item komt dichterbij.' },
  { id: 'escalatie', naam: 'Te laat', uitleg: 'Een deadline is verstreken, bij jou of in je team.' },
  { id: 'toewijzing', naam: 'Toewijzingen', uitleg: 'Je krijgt een item toegewezen door een regel, je mentor of je leidinggevende.' },
  { id: 'akkoord', naam: 'Akkoord', uitleg: 'Iemand vraagt je akkoord, of er is een besluit op jouw aanvraag of doel.' },
  { id: 'feedback', naam: 'Feedback', uitleg: 'Een collega vraagt je om feedback, of je hebt feedback ontvangen.' },
  { id: 'sessie', naam: 'Sessies', uitleg: 'Een plek op de wachtlijst komt vrij, of een deelnemer meldt zich af.' },
  { id: 'studie', naam: 'Studie', uitleg: 'Je studievoortgang is niet meer actueel of er wacht een factuur.' },
  { id: 'certificaat', naam: 'Certificaten', uitleg: 'Een diploma, certificaat of deelnamebewijs staat klaar.' },
];

/** Deze meldingen horen bij verplichtingen: in het platform staan ze altijd aan (TW-03, CO-01). */
export const VERPLICHTE_MELDINGEN: Notificatiesoort[] = ['herinnering', 'escalatie'];

const kanalen = (platform: boolean, teams: boolean, eMail: boolean): Record<Meldkanaal, boolean> => ({ platform, teams, eMail });

/** Instellingen waarmee iedereen begint; pas bij de eerste wijziging wordt er iets opgeslagen. */
export function standaardVoorkeuren(persoonId: string): Voorkeuren {
  return {
    ...s(`vk-${persoonId}`),
    persoonId,
    taal: 'nl',
    meldingen: {
      herinnering: kanalen(true, true, true),
      escalatie: kanalen(true, true, true),
      toewijzing: kanalen(true, true, false),
      akkoord: kanalen(true, true, true),
      feedback: kanalen(true, true, false),
      sessie: kanalen(true, true, true),
      studie: kanalen(true, false, true),
      certificaat: kanalen(true, false, false),
    },
    eMailRitme: 'direct',
    minderBeweging: false,
    catalogusWeergave: 'galerij',
    interesseIds: [],
    dieetwensen: '',
    bewijsDeelbaar: true,
  };
}

/** Een paar persona's hebben al iets ingesteld, zodat de demo dat laat zien. */
export const voorkeuren: Voorkeuren[] = [
  { ...standaardVoorkeuren('p-sanne'), interesseIds: ['k-data'], dieetwensen: 'Vegetarisch' },
  { ...standaardVoorkeuren('p-emma'), dieetwensen: 'Glutenvrij' },
];
