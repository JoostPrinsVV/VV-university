import { s } from './basis';
import type { Cyclus, Feedbackronde, Feedbackverzoek, Gesprek, Leerdoel, Reflectiemoment, Zelfreflectie } from './types';

const cyclus = (id: string, persoonId: string, jaar: number, fase: Cyclus['fase'], mentorId: string | null, leidinggevendeId: string | null = 'p-mark'): Cyclus => ({
  ...s(id), persoonId, jaar, fase, mentorId, leidinggevendeId, beoordelingAfgerond: false, startdatum: null, afsluitreden: null,
});

export const cycli: Cyclus[] = [
  cyclus('cy-sanne-2026', 'p-sanne', 2026, 'eind', 'p-mark'),
  cyclus('cy-sanne-2027', 'p-sanne', 2027, 'start', 'p-mark'),
  cyclus('cy-mark-2026', 'p-mark', 2026, 'eind', null, null),
  cyclus('cy-mark-2027', 'p-mark', 2027, 'start', null, null),
  cyclus('cy-daan-2027', 'p-daan', 2027, 'start', 'p-iris'),
  cyclus('cy-emma-2027', 'p-emma', 2027, 'doelen', 'p-iris'),
  cyclus('cy-youssef-2027', 'p-youssef', 2027, 'doelen', 'p-ruben'),
  cyclus('cy-lotte-2027', 'p-lotte', 2027, 'start', 'p-ruben'),
  cyclus('cy-ruben-2027', 'p-ruben', 2027, 'doelen', 'p-iris'),
  cyclus('cy-iris-2027', 'p-iris', 2027, 'doelen', null),
  cyclus('cy-thijs-2027', 'p-thijs', 2027, 'doelen', 'p-mark'),
  cyclus('cy-lisa-2027', 'p-lisa', 2027, 'start', null, null),
  cyclus('cy-fatima-2027', 'p-fatima', 2027, 'start', null, null),
  cyclus('cy-noor-2027', 'p-noor', 2027, 'start', null, 'p-fatima'),
  cyclus('cy-jesse-2027', 'p-jesse', 2027, 'start', null, null),
  cyclus('cy-karin-2027', 'p-karin', 2027, 'start', null, null),
];

const doel = (d: Partial<Leerdoel> & Pick<Leerdoel, 'id' | 'cyclusId' | 'competentieId' | 'titel' | 'status'>): Leerdoel => ({
  ...s(d.id),
  smartOmschrijving: '',
  voortgang: 0,
  afrondingscriterium: 'Twee van de gekoppelde activiteiten afgerond',
  benodigdAantal: 2,
  reflectie: '',
  isPeDoel: false,
  itemIds: [],
  opmerkingLeidinggevende: '',
  afgeslotenOp: null,
  uitkomstToelichting: '',
  meenemen: false,
  voortgezetVan: null,
  ...d,
});

export const leerdoelen: Leerdoel[] = [
  doel({
    id: 'ld-sanne-telling', cyclusId: 'cy-sanne-2026', competentieId: 'k-vaktechniek', status: 'akkoord',
    titel: 'De voorraadtelling zelfstandig voorbereiden en uitvoeren',
    smartOmschrijving: 'In het najaar van 2026 bereid ik bij één controleklant de voorraadtelling zelf voor en voer ik die uit, met review door de senior.',
    afrondingscriterium: 'Eén van de gekoppelde activiteiten afgerond', benodigdAantal: 1, voortgang: 80,
    itemIds: ['c-controle'],
  }),
  doel({
    id: 'ld-sanne-data', cyclusId: 'cy-sanne-2027', competentieId: 'k-data', status: 'akkoord',
    titel: 'Zelfstandig data-analyses uitvoeren in de controle',
    smartOmschrijving: 'Vóór 1 juli 2027 voer ik bij twee controleklanten zelfstandig een grootboekanalyse uit en bespreek ik de uitkomsten met de senior.',
    afrondingscriterium: 'Drie van de gekoppelde activiteiten afgerond', benodigdAantal: 3, voortgang: 30,
    itemIds: ['c-dataviz', 'c-excel', 'c-bundel-ai', 'c-boost'],
  }),
  doel({
    id: 'ld-sanne-comm', cyclusId: 'cy-sanne-2027', competentieId: 'k-communicatie', status: 'concept',
    titel: 'Bevindingen helder presenteren aan de klant',
    smartOmschrijving: '',
    afrondingscriterium: 'Eén van de gekoppelde activiteiten afgerond', benodigdAantal: 1,
  }),
  doel({
    id: 'ld-mark-pe', cyclusId: 'cy-mark-2026', competentieId: 'k-vaktechniek', status: 'akkoord', isPeDoel: true,
    titel: 'Verslaggeving: IFRS 18 toepassen in de controlepraktijk',
    smartOmschrijving: 'In 2026 verdiep ik mij in IFRS 18, zodat ik het team in het controleseizoen 2027 kan begeleiden bij de eerste toepassing.',
    afrondingscriterium: 'Twee van de gekoppelde activiteiten afgerond', benodigdAantal: 2, voortgang: 90,
    itemIds: ['c-pkh', 'c-ifrs18'],
    reflectie: '',
  }),
  doel({
    id: 'ld-mark-coachen', cyclusId: 'cy-mark-2026', competentieId: 'k-coachen', status: 'akkoord',
    titel: 'Ontwikkelgesprekken voeren die tot concrete doelen leiden',
    smartOmschrijving: 'Eind 2026 heeft ieder teamlid minimaal één leerdoel met gekoppelde activiteiten.',
    afrondingscriterium: 'Twee van de gekoppelde activiteiten afgerond', benodigdAantal: 2, voortgang: 50,
    itemIds: ['c-feedback', 'c-coachen'],
  }),
  doel({
    id: 'ld-emma-pkh', cyclusId: 'cy-emma-2027', competentieId: 'k-pkh', status: 'ter akkoord',
    titel: 'Kritischer doorvragen bij de klant',
    smartOmschrijving: 'In het eerste halfjaar van 2027 stel ik bij iedere controle minimaal drie verdiepende vragen en leg ik de antwoorden vast in het dossier.',
    itemIds: ['c-pkh'],
  }),
  doel({
    id: 'ld-thijs-vak', cyclusId: 'cy-thijs-2027', competentieId: 'k-vaktechniek', status: 'akkoord',
    titel: 'Controledossier zelfstandig opbouwen',
    smartOmschrijving: 'Vóór 1 oktober 2027 bouw ik één controledossier zelfstandig op, met review door de senior.',
    itemIds: ['c-controle', 'c-dataviz'], voortgang: 40,
  }),
  doel({
    id: 'ld-youssef-coachen', cyclusId: 'cy-youssef-2027', competentieId: 'k-coachen', status: 'akkoord',
    titel: 'Assistenten begeleiden op de klantlocatie',
    smartOmschrijving: 'In 2027 begeleid ik twee assistenten en vraag ik hen twee keer om feedback op mijn begeleiding.',
    itemIds: ['c-coachen', 'c-feedback'],
  }),
  doel({
    id: 'ld-ruben-data', cyclusId: 'cy-ruben-2027', competentieId: 'k-data', status: 'akkoord',
    titel: 'Power BI inzetten in de controle',
    smartOmschrijving: 'Vóór de zomer van 2027 gebruik ik bij drie klanten een Power BI-rapportage voor de cijferanalyse.',
    itemIds: ['c-powerbi'],
  }),
  doel({
    id: 'ld-iris-klant', cyclusId: 'cy-iris-2027', competentieId: 'k-klant', status: 'akkoord',
    titel: 'Adviesgesprekken voeren naast de controle',
    smartOmschrijving: 'In 2027 voer ik bij vier klanten een adviesgesprek over de managementletter.',
    itemIds: ['c-klantvideo'],
  }),
];

export const FEEDBACKVRAGEN = [
  'Wat doet deze collega goed in de samenwerking?',
  'Wat kan deze collega anders doen om verder te groeien?',
  'Welk concreet voorbeeld wil je meegeven?',
];

/** Vaste vragen van de zelfreflectie, per moment in de cyclus. */
export const REFLECTIEVRAGEN: Record<Reflectiemoment, string[]> = {
  voortgang: [
    'Wat ging er sinds het startgesprek goed, en waar ben je trots op?',
    'Hoe sta je ervoor met je leerdoelen? Noem per doel wat je hebt gedaan.',
    'Wat neem je mee uit de feedback van je collega’s?',
    'Wat heb je nodig om in de tweede helft van het jaar verder te komen?',
  ],
  eind: [
    'Wat heb je dit jaar bereikt, en waar ben je trots op?',
    'Welke doelen heb je gehaald en welke niet? Wat maakte het verschil?',
    'Wat neem je mee uit de feedback van je collega’s?',
    'Waar wil je volgend jaar in groeien?',
  ],
};

const verzoek = (
  id: string, cyclusId: string, aanvragerId: string, gevraagdAanId: string, antwoorden: string[],
  deadline = '2026-12-11', ronde: Feedbackronde = 'eind',
): Feedbackverzoek => ({
  ...s(id), cyclusId, ronde, aanvragerId, gevraagdAanId, vragen: FEEDBACKVRAGEN, antwoorden,
  status: antwoorden.length ? 'beantwoord' : 'open', deadline, herinnerdOp: null,
});

export const feedbackverzoeken: Feedbackverzoek[] = [
  verzoek('fb-1', 'cy-sanne-2026', 'p-sanne', 'p-daan', [
    'Sanne bereidt zich goed voor en deelt haar werk op tijd.',
    'Ze mag haar bevindingen stelliger brengen bij de klant.',
    'Bij de voorraadtelling in oktober nam ze zelf het initiatief om de afwijking uit te zoeken.',
  ]),
  verzoek('fb-2', 'cy-sanne-2026', 'p-sanne', 'p-emma', [
    'Fijn om mee samen te werken, altijd bereid om mee te denken.',
    'Vraag eerder om hulp als je vastloopt in een analyse.',
    'De grootboekanalyse bij de bouwklant was duidelijk en compleet.',
  ]),
  verzoek('fb-3', 'cy-sanne-2026', 'p-sanne', 'p-youssef', []),
  verzoek('fb-4', 'cy-daan-2027', 'p-daan', 'p-sanne', [], '2026-12-18', 'tussentijds'),
  verzoek('fb-5', 'cy-mark-2026', 'p-mark', 'p-iris', [
    'Mark geeft ruimte en is duidelijk over verwachtingen.',
    'Plan de ontwikkelgesprekken eerder in het jaar.',
    'Het teamoverleg over de nieuwe controleaanpak was goed voorbereid.',
  ]),
  verzoek('fb-6', 'cy-thijs-2027', 'p-thijs', 'p-mark', [], '2026-12-18', 'tussentijds'),
  // Tussentijdse ronde 2026: gevraagd vóór het voortgangsgesprek in juni.
  verzoek('fb-7', 'cy-sanne-2026', 'p-sanne', 'p-daan', [
    'Sanne werkt nauwkeurig en houdt zich aan de planning.',
    'Deel tussentijds wat je vindt, ook als je het nog niet zeker weet.',
    'De aansluiting van de debiteuren in maart klopte in één keer.',
  ], '2026-05-29', 'tussentijds'),
  verzoek('fb-8', 'cy-sanne-2026', 'p-sanne', 'p-thijs', [
    'Je legt geduldig uit hoe je tot een conclusie komt.',
    'Neem in het teamoverleg vaker het woord.',
    'Bij de interimcontrole hielp je mij op weg met de steekproef.',
  ], '2026-05-29', 'tussentijds'),
  verzoek('fb-9', 'cy-sanne-2026', 'p-sanne', 'p-ruben', [
    'Sanne pakt nieuwe onderwerpen snel op.',
    'Plan zelf een moment in voor de review, wacht niet tot het einde.',
    'De memo over de voorraadwaardering was helder opgebouwd.',
  ], '2026-05-29', 'tussentijds'),
  verzoek('fb-10', 'cy-mark-2026', 'p-mark', 'p-iris', [
    'Mark is bereikbaar en beslist snel.',
    'Betrek de seniors eerder bij de planning van het seizoen.',
    'De evaluatie van het controleseizoen in april gaf het team richting.',
  ], '2026-05-29', 'tussentijds'),
  verzoek('fb-11', 'cy-mark-2026', 'p-mark', 'p-ruben', [
    'Je geeft vertrouwen en laat ruimte voor eigen keuzes.',
    'Wees duidelijker over wat prioriteit heeft als het druk is.',
    'Je feedback op mijn klantpresentatie was concreet en bruikbaar.',
  ], '2026-05-29', 'tussentijds'),
  verzoek('fb-12', 'cy-mark-2026', 'p-mark', 'p-youssef', [
    'Mark kent de dossiers en denkt mee over de aanpak.',
    'Plan de reviewmomenten vaster in, dan loopt het dossier minder uit.',
    'Bij de bouwklant nam je de tijd om de schattingen door te lopen.',
  ], '2026-05-29', 'tussentijds'),
];

/** De eerste deelnemer is de medewerker; een verslag in de demodata is vastgelegd door de begeleider en bevestigd. */
const gesprek = (g: Partial<Gesprek> & Pick<Gesprek, 'id' | 'cyclusId' | 'type' | 'datum' | 'deelnemers'>): Gesprek => ({
  ...s(g.id), voorbereiding: '', verslag: '', afasReferentie: null,
  vastgelegdDoor: g.verslag ? g.deelnemers[1] ?? g.deelnemers[0] : null,
  bevestigdOp: g.verslag ? g.datum : null,
  ...g,
});

export const gesprekken: Gesprek[] = [
  gesprek({
    id: 'ge-sanne-start-2026', cyclusId: 'cy-sanne-2026', type: 'start', datum: '2025-12-10', deelnemers: ['p-sanne', 'p-mark'],
    verslag: 'Sanne wil in 2026 zelfstandiger worden in de uitvoering van de controle. Doel rond de voorraadtelling afgesproken.',
  }),
  gesprek({
    id: 'ge-sanne-mentor-1', cyclusId: 'cy-sanne-2026', type: 'mentor', datum: '2026-03-24', deelnemers: ['p-sanne', 'p-mark'],
    verslag: 'Het controleseizoen besproken. Sanne vraagt drie collega’s om tussentijdse feedback en kijkt mee bij een telling in het voorjaar.',
  }),
  gesprek({
    id: 'ge-sanne-mentor-2', cyclusId: 'cy-sanne-2026', type: 'mentor', datum: '2026-09-22', deelnemers: ['p-sanne', 'p-mark'],
    verslag: 'De telling in oktober is gepland bij de bouwklant. Sanne bereidt het telplan zelf voor en bespreekt het vooraf met de senior.',
  }),
  gesprek({
    id: 'ge-mark-start-2026', cyclusId: 'cy-mark-2026', type: 'start', datum: '2025-12-11', deelnemers: ['p-mark'],
    verslag: 'Twee doelen voor 2026: IFRS 18 in de controlepraktijk en ontwikkelgesprekken die tot concrete doelen leiden.',
  }),
  gesprek({
    id: 'ge-mark-voortgang-2026', cyclusId: 'cy-mark-2026', type: 'voortgang', datum: '2026-06-18', deelnemers: ['p-mark'],
    verslag: 'IFRS 18 loopt op schema. De ontwikkelgesprekken met het team zijn later gestart dan gepland; afgesproken om ze in het najaar in te halen.',
  }),
  gesprek({
    id: 'ge-sanne-voortgang', cyclusId: 'cy-sanne-2026', type: 'voortgang', datum: '2026-06-16', deelnemers: ['p-sanne', 'p-mark'],
    verslag: 'Sanne ligt op schema met haar doelen. Afgesproken: meer zelfstandig analyseren en de e-learning Data-analyse in de controle volgen.',
  }),
  gesprek({
    id: 'ge-sanne-eind', cyclusId: 'cy-sanne-2026', type: 'eind', datum: '2026-12-15', deelnemers: ['p-sanne', 'p-mark'],
    afasReferentie: 'AFAS-beoordeling 2026 (nog niet afgerond)',
  }),
  gesprek({
    id: 'ge-sanne-start', cyclusId: 'cy-sanne-2027', type: 'start', datum: '2026-12-01', deelnemers: ['p-sanne', 'p-mark'],
    voorbereiding: 'Ik wil in 2027 groeien in data-analyse en in het presenteren van bevindingen.',
    verslag: 'Twee competenties gekozen: Data-analyse en Communicatie. Sanne werkt de doelen uit en stuurt ze vóór 31 januari ter akkoord.',
    bevestigdOp: null,
  }),
  gesprek({ id: 'ge-emma-start', cyclusId: 'cy-emma-2027', type: 'start', datum: '2026-11-27', deelnemers: ['p-emma', 'p-iris', 'p-mark'], verslag: 'Doel rond professioneel-kritische houding afgesproken.' }),
  gesprek({ id: 'ge-thijs-start', cyclusId: 'cy-thijs-2027', type: 'start', datum: '2026-11-26', deelnemers: ['p-thijs', 'p-mark'], verslag: 'Doel rond het zelfstandig opbouwen van een dossier.' }),
  gesprek({ id: 'ge-youssef-start', cyclusId: 'cy-youssef-2027', type: 'start', datum: '2026-11-25', deelnemers: ['p-youssef', 'p-ruben', 'p-mark'], verslag: 'Doel rond begeleiden van assistenten.' }),
  gesprek({ id: 'ge-ruben-start', cyclusId: 'cy-ruben-2027', type: 'start', datum: '2026-11-24', deelnemers: ['p-ruben', 'p-iris', 'p-mark'], verslag: 'Doel rond Power BI in de controle.' }),
  gesprek({ id: 'ge-iris-start', cyclusId: 'cy-iris-2027', type: 'start', datum: '2026-11-23', deelnemers: ['p-iris', 'p-mark'], verslag: 'Doel rond adviesgesprekken.' }),
  gesprek({ id: 'ge-mark-eind', cyclusId: 'cy-mark-2026', type: 'eind', datum: '2026-12-14', deelnemers: ['p-mark'], afasReferentie: 'AFAS-beoordeling 2026 (nog niet afgerond)' }),
];

const reflectie = (id: string, cyclusId: string, moment: Reflectiemoment, ingediendOp: string | null, antwoorden: string[]): Zelfreflectie => ({
  ...s(id), cyclusId, moment, antwoorden, ingediendOp,
});

export const zelfreflecties: Zelfreflectie[] = [
  reflectie('zr-sanne-2026-voortgang', 'cy-sanne-2026', 'voortgang', '2026-06-09', [
    'Het controleseizoen ging goed. Ik heb drie dossiers op tijd opgeleverd en bij twee klanten zelf de aansluitingen gemaakt.',
    'Voor de voorraadtelling heb ik de e-learning gevolgd en meegekeken bij een telling. De eigen telling staat voor oktober.',
    'Collega’s noemen dat ik nauwkeurig werk. Ik mag eerder delen wat ik vind en vaker het woord nemen.',
    'Een klant waar ik de telling zelf mag voorbereiden, en vooraf een uur met de senior om het telplan door te lopen.',
  ]),
  reflectie('zr-mark-2026-voortgang', 'cy-mark-2026', 'voortgang', '2026-06-11', [
    'Het team heeft het seizoen zonder uitloop afgerond en de nieuwe controleaanpak is ingevoerd.',
    'IFRS 18: de training Professioneel-kritische houding gevolgd, de NBA-cursus staat voor oktober. De ontwikkelgesprekken zijn later gestart dan ik wilde.',
    'Ik geef ruimte en beslis snel. Ik moet duidelijker zijn over prioriteiten en de seniors eerder betrekken bij de planning.',
    'Vaste momenten in de agenda voor de ontwikkelgesprekken, zodat ze niet wijken voor klantwerk.',
  ]),
];
