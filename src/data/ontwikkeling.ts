import { s } from './basis';
import type { Cyclus, Feedbackverzoek, Gesprek, Leerdoel } from './types';

const cyclus = (id: string, persoonId: string, jaar: number, fase: Cyclus['fase'], mentorId: string | null, leidinggevendeId: string | null = 'p-mark'): Cyclus => ({
  ...s(id), persoonId, jaar, fase, mentorId, leidinggevendeId,
});

export const cycli: Cyclus[] = [
  cyclus('cy-sanne-2026', 'p-sanne', 2026, 'eind', 'p-mark'),
  cyclus('cy-sanne-2027', 'p-sanne', 2027, 'doelen', 'p-mark'),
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
  ...d,
});

export const leerdoelen: Leerdoel[] = [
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

const verzoek = (id: string, cyclusId: string, aanvragerId: string, gevraagdAanId: string, antwoorden: string[], deadline = '2026-12-11'): Feedbackverzoek => ({
  ...s(id), cyclusId, aanvragerId, gevraagdAanId, vragen: FEEDBACKVRAGEN, antwoorden,
  status: antwoorden.length ? 'beantwoord' : 'open', deadline,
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
  verzoek('fb-4', 'cy-daan-2027', 'p-daan', 'p-sanne', [], '2026-12-18'),
  verzoek('fb-5', 'cy-mark-2026', 'p-mark', 'p-iris', [
    'Mark geeft ruimte en is duidelijk over verwachtingen.',
    'Plan de ontwikkelgesprekken eerder in het jaar.',
    'Het teamoverleg over de nieuwe controleaanpak was goed voorbereid.',
  ]),
  verzoek('fb-6', 'cy-thijs-2027', 'p-thijs', 'p-mark', [], '2026-12-18'),
];

const gesprek = (g: Partial<Gesprek> & Pick<Gesprek, 'id' | 'cyclusId' | 'type' | 'datum' | 'deelnemers'>): Gesprek => ({
  ...s(g.id), voorbereiding: '', verslag: '', afasReferentie: null, ...g,
});

export const gesprekken: Gesprek[] = [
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
  }),
  gesprek({ id: 'ge-emma-start', cyclusId: 'cy-emma-2027', type: 'start', datum: '2026-11-27', deelnemers: ['p-emma', 'p-iris', 'p-mark'], verslag: 'Doel rond professioneel-kritische houding afgesproken.' }),
  gesprek({ id: 'ge-thijs-start', cyclusId: 'cy-thijs-2027', type: 'start', datum: '2026-11-26', deelnemers: ['p-thijs', 'p-mark'], verslag: 'Doel rond het zelfstandig opbouwen van een dossier.' }),
  gesprek({ id: 'ge-youssef-start', cyclusId: 'cy-youssef-2027', type: 'start', datum: '2026-11-25', deelnemers: ['p-youssef', 'p-ruben', 'p-mark'], verslag: 'Doel rond begeleiden van assistenten.' }),
  gesprek({ id: 'ge-ruben-start', cyclusId: 'cy-ruben-2027', type: 'start', datum: '2026-11-24', deelnemers: ['p-ruben', 'p-iris', 'p-mark'], verslag: 'Doel rond Power BI in de controle.' }),
  gesprek({ id: 'ge-iris-start', cyclusId: 'cy-iris-2027', type: 'start', datum: '2026-11-23', deelnemers: ['p-iris', 'p-mark'], verslag: 'Doel rond adviesgesprekken.' }),
  gesprek({ id: 'ge-mark-eind', cyclusId: 'cy-mark-2026', type: 'eind', datum: '2026-12-17', deelnemers: ['p-mark'], afasReferentie: 'AFAS-beoordeling 2026 (nog niet afgerond)' }),
];
