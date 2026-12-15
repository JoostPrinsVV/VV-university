import { maakCertificaatnummer, MET_BEWIJS } from '../lib/certificaat';
import { personen, s } from './basis';
import type {
  Aanvraag, Catalogusitem, Evaluatie, Inschrijving, Interesse, Itemmetadata, Itemtype, Kennistoets, Leerlijnstap, Leerrecord,
  Sessie, Toewijzing, Toewijzingsregel,
} from './types';

interface ItemInvoer {
  id: string;
  type: Itemtype;
  titel: string;
  omschrijving: string;
  doel?: string;
  doelgroep?: string;
  discipline?: string;
  competentieIds?: string[];
  duurUren?: number;
  locatie?: string;
  docent?: string;
  prijs?: number;
  pe?: boolean;
  verplicht?: boolean;
  geldigheid?: number;
  bron?: Catalogusitem['bron'];
  eigenaar?: string;
  review?: string;
  status?: Catalogusitem['status'];
  groep?: string;
  evaluatieVerplicht?: boolean;
  goedkeuring?: boolean;
  afrondingAantal?: number;
  max?: number;
  toets?: Kennistoets;
}

const item = (i: ItemInvoer): Catalogusitem => {
  const metadata: Itemmetadata = {
    doel: i.doel ?? i.omschrijving,
    doelgroep: i.doelgroep ?? 'Alle medewerkers',
    omschrijving: i.omschrijving,
    duurUren: i.duurUren ?? 1,
    taal: 'nl',
    locatie: i.locatie ?? 'Online',
    docent: i.docent ?? 'Geen docent',
    prijs: i.prijs ?? 0,
    kostenplaats: i.discipline && i.discipline !== 'Organisatie' ? `L&O ${i.discipline}` : 'L&O centraal',
    minDeelnemers: i.type === 'training' ? 6 : 0,
    maxDeelnemers: i.max ?? (i.type === 'training' ? 12 : 0),
  };
  return {
    ...s(i.id),
    type: i.type,
    titel: i.titel,
    metadata,
    discipline: i.discipline ?? 'Organisatie',
    competentieIds: i.competentieIds ?? [],
    peRelevant: i.pe ?? false,
    verplicht: i.verplicht ?? false,
    geldigheidMaanden: i.geldigheid ?? null,
    bron: i.bron ?? 'Intern',
    bronUrl: i.bron === 'Studytube' ? `https://studytube.example/module/${i.id}` : i.bron === 'SharePoint' ? `https://sharepoint.example/${i.id}` : '',
    eigenaarId: i.eigenaar ?? 'p-fatima',
    reviewdatum: i.review ?? '2027-09-01',
    status: i.status ?? 'gepubliceerd',
    alleenGroepId: i.groep ?? null,
    evaluatieVerplicht: i.evaluatieVerplicht ?? i.type === 'training',
    goedkeuringNodig: i.goedkeuring ?? false,
    afrondingAantal: i.afrondingAantal ?? null,
    toets: i.toets ?? null,
  };
};

const toetsWwft: Kennistoets = {
  normPct: 70,
  vragen: [
    { vraag: 'Een klant wil een grote contante betaling doen zonder duidelijke herkomst. Wat doe je?', opties: ['Je verwerkt de betaling en noteert het in het dossier', 'Je meldt het intern volgens de Wwft-procedure voordat je verder gaat', 'Je vraagt de klant om het bedrag op te splitsen'], juist: 1 },
    { vraag: 'Wanneer voer je cliëntonderzoek uit?', opties: ['Alleen bij nieuwe klanten uit het buitenland', 'Voordat de dienstverlening start, en opnieuw bij gewijzigde omstandigheden', 'Eén keer per vijf jaar'], juist: 1 },
    { vraag: 'Mag je de klant vertellen dat er een melding is gedaan?', opties: ['Ja, uit transparantie', 'Alleen als de klant ernaar vraagt', 'Nee, daarvoor geldt een verbod'], juist: 2 },
  ],
};

const toetsSecurity: Kennistoets = {
  normPct: 70,
  vragen: [
    { vraag: 'Je krijgt een e-mail van een onbekende afzender met een dringend betaalverzoek. Wat doe je?', opties: ['Je opent de bijlage om te zien wat het is', 'Je klikt nergens op en meldt de e-mail', 'Je stuurt de e-mail door aan je team'], juist: 1 },
    { vraag: 'Waar bewaar je klantgegevens?', opties: ['In de daarvoor bedoelde systemen van kantoor', 'In je persoonlijke cloudopslag, zodat je er altijd bij kunt', 'Op een usb-stick in je tas'], juist: 0 },
    { vraag: 'Je bent je laptop kwijt. Wanneer meld je dat?', opties: ['Aan het einde van de week', 'Direct, ook buiten kantoortijd', 'Pas als hij na een dag zoeken niet terug is'], juist: 1 },
  ],
};

export const catalogus: Catalogusitem[] = [
  item({ id: 'c-wwft', type: 'e-learning', titel: 'Wwft-basis 2027', omschrijving: 'Herken ongebruikelijke transacties en weet wat je moet doen bij cliëntonderzoek. Jaarlijks verplicht.', verplicht: true, geldigheid: 12, bron: 'Studytube', duurUren: 1.5, pe: true, competentieIds: ['k-vaktechniek', 'k-pkh'], toets: toetsWwft }),
  item({ id: 'c-security', type: 'e-learning', titel: 'Security awareness', omschrijving: 'Herken phishing, werk veilig met klantgegevens en meld incidenten op tijd.', verplicht: true, geldigheid: 12, bron: 'Studytube', duurUren: 1, toets: toetsSecurity }),
  item({ id: 'c-avg', type: 'e-learning', titel: 'AVG-basis', omschrijving: 'Ga zorgvuldig om met persoonsgegevens van klanten en collega’s.', verplicht: true, geldigheid: 12, bron: 'Studytube', duurUren: 1 }),
  item({ id: 'c-onafh', type: 'e-learning', titel: 'Onafhankelijkheid jaarbevestiging', omschrijving: 'Fris de onafhankelijkheidsregels op en bevestig jaarlijks dat je eraan voldoet.', verplicht: true, geldigheid: 12, duurUren: 0.5, pe: true, competentieIds: ['k-pkh'] }),
  item({ id: 'c-boost', type: 'event', titel: 'Boost & Learn 2027', omschrijving: 'Eén dag vol sessies over vaktechniek, AI en persoonlijke groei. Kies zelf welke sessies je volgt.', locatie: 'Dordrecht', duurUren: 6, pe: true, competentieIds: ['k-vaktechniek', 'k-data', 'k-klant'], evaluatieVerplicht: true, max: 200 }),
  item({ id: 'c-aidenktank', type: 'training', titel: 'AI-denktank Leiden', omschrijving: 'Verdiep je met collega’s van vestiging Leiden in AI-toepassingen voor je dagelijkse werk.', discipline: 'Vestiging Leiden', locatie: 'Leiden', duurUren: 2, competentieIds: ['k-data'], eigenaar: 'p-jesse', max: 20 }),
  item({ id: 'c-comm', type: 'training', titel: 'Communicatie en presenteren', omschrijving: 'Oefen met het helder overbrengen van bevindingen aan klanten en collega’s, met directe feedback van de trainer.', doelgroep: 'Assistenten en seniors', locatie: 'Dordrecht of Leiden', docent: 'Ellen Smit (extern)', duurUren: 4, prijs: 350, pe: true, competentieIds: ['k-communicatie', 'k-presenteren'] }),
  item({ id: 'c-leerlijn-audit', type: 'leerlijn', titel: 'Leerlijn Startende assistent Audit', omschrijving: 'Bouw in je eerste jaar een stevige basis in controleaanpak, data-analyse en communicatie.', discipline: 'Audit', doelgroep: 'Startende assistenten Audit', duurUren: 24, competentieIds: ['k-vaktechniek', 'k-data', 'k-communicatie', 'k-pkh'], eigenaar: 'p-mark', afrondingAantal: 5 }),
  item({ id: 'c-ifrs18', type: 'kennisbank', titel: 'Kennisbank IFRS 18', omschrijving: 'Artikelen, voorbeelden en veelgestelde vragen over de nieuwe presentatie van de winst-en-verliesrekening.', discipline: 'Audit', bron: 'SharePoint', competentieIds: ['k-vaktechniek'], eigenaar: 'p-mark', review: '2026-11-15' }),
  item({ id: 'c-powerbi', type: 'training', titel: 'Power BI voor key users', omschrijving: 'Bouw en beheer controlerapportages in Power BI. Alleen voor de groep Key users Audit.', discipline: 'Audit', locatie: 'Dordrecht', duurUren: 3, competentieIds: ['k-data'], groep: 'g-keyusers', eigenaar: 'p-mark', max: 8 }),
  item({ id: 'c-excel', type: 'training', titel: 'Data-analyse met Excel', omschrijving: 'Analyseer grootboekmutaties sneller met draaitabellen en Power Query. Wordt ingepland bij voldoende interesse.', duurUren: 4, prijs: 250, competentieIds: ['k-data'] }),
  item({ id: 'c-dataviz', type: 'e-learning', titel: 'Data-analyse in de controle', omschrijving: 'Leer welke analyses je inzet in welke fase van de controle.', discipline: 'Audit', bron: 'Studytube', duurUren: 2, pe: true, competentieIds: ['k-data', 'k-vaktechniek'], eigenaar: 'p-mark' }),
  item({ id: 'c-feedback', type: 'e-learning', titel: 'Feedback geven en ontvangen', omschrijving: 'Geef feedback die aankomt en vraag er zelf actief om.', bron: 'Studytube', duurUren: 1, competentieIds: ['k-communicatie', 'k-coachen'] }),
  item({ id: 'c-controle', type: 'training', titel: 'Controleaanpak in de praktijk', omschrijving: 'Werk een controledossier van planning tot afronding uit aan de hand van een praktijkcasus.', discipline: 'Audit', locatie: 'Dordrecht', docent: 'Iris Vermeulen', duurUren: 6, pe: true, competentieIds: ['k-vaktechniek', 'k-pkh'], eigenaar: 'p-mark' }),
  item({ id: 'c-pkh', type: 'e-learning', titel: 'Professioneel-kritisch in de praktijk', omschrijving: 'Oefen met casussen waarin je door moet vragen.', discipline: 'Audit', bron: 'Studytube', duurUren: 1.5, pe: true, competentieIds: ['k-pkh'], eigenaar: 'p-mark' }),
  item({ id: 'c-coachen', type: 'training', titel: 'Coachend leidinggeven', omschrijving: 'Voer ontwikkelgesprekken die je teamleden verder helpen.', doelgroep: 'Leidinggevenden en mentoren', locatie: 'Dordrecht', duurUren: 8, prijs: 650, competentieIds: ['k-coachen'], goedkeuring: true }),
  item({ id: 'c-extern-ifrs', type: 'training', titel: 'Externe opleiding IFRS-specialist', omschrijving: 'Driedaagse externe opleiding buiten het eigen aanbod. Vanwege de kosten is akkoord van je leidinggevende nodig.', discipline: 'Audit', doelgroep: 'Seniors en ervaren assistenten Audit', locatie: 'Utrecht (extern)', docent: 'Externe opleider', duurUren: 24, prijs: 1950, pe: true, competentieIds: ['k-vaktechniek'], goedkeuring: true, eigenaar: 'p-mark', max: 4 }),
  item({ id: 'c-klantvideo', type: 'video', titel: 'Het klantgesprek in tien minuten', omschrijving: 'Korte video met drie technieken om het gesprek bij de ondernemer te houden.', bron: 'SharePoint', duurUren: 0.25, competentieIds: ['k-klant', 'k-communicatie'] }),
  item({ id: 'c-bundel-ai', type: 'bundel', titel: 'Bundel Slim werken met AI', omschrijving: 'Vrije set video’s en artikelen over verantwoord gebruik van AI in je werk.', duurUren: 3, competentieIds: ['k-data'] }),
  item({ id: 'c-preonb', type: 'leerlijn', titel: 'Pre-onboarding', omschrijving: 'Maak vóór je eerste werkdag kennis met Visser & Visser.', doelgroep: 'Nieuwe medewerkers', duurUren: 1.5, afrondingAantal: 3 }),
  item({ id: 'c-welkom', type: 'video', titel: 'Welkom bij Visser & Visser', omschrijving: 'Maak kennis met de organisatie, de disciplines en de kernwaarden.', duurUren: 0.25, bron: 'SharePoint' }),
  item({ id: 'c-praktisch', type: 'document', titel: 'Praktische informatie eerste werkdag', omschrijving: 'Waar je je meldt, wat je meeneemt en wie je ontvangt.', duurUren: 0.25, bron: 'SharePoint' }),
  item({ id: 'c-onb', type: 'leerlijn', titel: 'Onboarding V&V', omschrijving: 'De algemene onboarding voor alle nieuwe medewerkers.', doelgroep: 'Nieuwe medewerkers', duurUren: 6, afrondingAantal: 3 }),
  item({ id: 'c-onb-audit', type: 'leerlijn', titel: 'Discipline-onboarding Audit', omschrijving: 'Maak kennis met de werkwijze, tools en het team van Audit.', discipline: 'Audit', doelgroep: 'Nieuwe medewerkers Audit', duurUren: 8, eigenaar: 'p-mark', afrondingAantal: 2 }),
  item({ id: 'c-btw', type: 'e-learning', titel: 'Actualiteiten btw 2027', omschrijving: 'Concept: de belangrijkste btw-wijzigingen voor 2027.', discipline: 'Accountancy', bron: 'Studytube', duurUren: 2, pe: true, competentieIds: ['k-vaktechniek'], eigenaar: 'p-lisa', status: 'concept' }),
  item({ id: 'c-samenstel', type: 'training', titel: 'Samenstelpraktijk voor assistenten', omschrijving: 'Stel een jaarrekening samen volgens Standaard 4410, met aandacht voor het dossier.', discipline: 'Accountancy', locatie: 'Dordrecht', duurUren: 6, pe: true, competentieIds: ['k-vaktechniek'], eigenaar: 'p-lisa' }),
];

const stap = (id: string, leerlijnId: string, itemId: string, volgorde: number, verplicht = true): Leerlijnstap => ({
  ...s(id), leerlijnId, itemId, volgorde, verplicht,
});

export const leerlijnstappen: Leerlijnstap[] = [
  stap('ls-1', 'c-leerlijn-audit', 'c-controle', 1),
  stap('ls-2', 'c-leerlijn-audit', 'c-dataviz', 2),
  stap('ls-3', 'c-leerlijn-audit', 'c-pkh', 3),
  stap('ls-4', 'c-leerlijn-audit', 'c-comm', 4),
  stap('ls-5', 'c-leerlijn-audit', 'c-feedback', 5, false),
  stap('ls-6', 'c-leerlijn-audit', 'c-ifrs18', 6, false),
  stap('ls-7', 'c-preonb', 'c-welkom', 1),
  stap('ls-8', 'c-preonb', 'c-praktisch', 2),
  stap('ls-9', 'c-preonb', 'c-klantvideo', 3),
  stap('ls-10', 'c-onb', 'c-security', 1),
  stap('ls-11', 'c-onb', 'c-avg', 2),
  stap('ls-12', 'c-onb', 'c-wwft', 3),
  stap('ls-13', 'c-onb-audit', 'c-controle', 1),
  stap('ls-14', 'c-onb-audit', 'c-dataviz', 2),
];

interface SessieInvoer {
  id: string;
  itemId: string;
  titel: string;
  start: string;
  eind: string;
  locatie: string;
  capaciteit: number;
  status: Sessie['status'];
  docentIds?: string[];
  lunch?: boolean;
  ruimte?: string;
  middelen?: string;
  teams?: boolean;
}

const sessie = (x: SessieInvoer): Sessie => ({
  ...s(x.id),
  itemId: x.itemId,
  titel: x.titel,
  start: x.start,
  eind: x.eind,
  locatie: x.locatie,
  teamsLink: x.teams ? `https://teams.example/meet/${x.id}` : null,
  docentIds: x.docentIds ?? [],
  capaciteit: x.capaciteit,
  status: x.status,
  logistiek: { lunch: x.lunch ?? false, ruimte: x.ruimte ?? 'Nog niet gereserveerd', middelen: x.middelen ?? 'Scherm' },
});

export const sessies: Sessie[] = [
  sessie({ id: 's-comm-1', itemId: 'c-comm', titel: 'Communicatie en presenteren', start: '2026-12-07T13:00:00', eind: '2026-12-07T17:00:00', locatie: 'Dordrecht, Wantij 2.01', capaciteit: 12, status: 'inschrijving open', docentIds: ['p-ellen'], lunch: true, ruimte: 'Wantij 2.01', middelen: 'Scherm, flip-over, camera' }),
  sessie({ id: 's-comm-2', itemId: 'c-comm', titel: 'Communicatie en presenteren', start: '2027-01-14T09:00:00', eind: '2027-01-14T13:00:00', locatie: 'Leiden, zaal Rijn', capaciteit: 12, status: 'inschrijving open', docentIds: ['p-ellen'], lunch: true, ruimte: 'Zaal Rijn' }),
  sessie({ id: 's-pbi-1', itemId: 'c-powerbi', titel: 'Power BI voor key users', start: '2026-12-09T09:30:00', eind: '2026-12-09T12:30:00', locatie: 'Dordrecht, Wantij 1.04', capaciteit: 8, status: 'inschrijving open', docentIds: ['p-jesse'], lunch: true, ruimte: 'Wantij 1.04', middelen: 'Scherm, laptops' }),
  sessie({ id: 's-ai-1', itemId: 'c-aidenktank', titel: 'AI-denktank Leiden', start: '2026-12-10T15:00:00', eind: '2026-12-10T17:00:00', locatie: 'Leiden, zaal Vliet', capaciteit: 20, status: 'inschrijving open', docentIds: ['p-jesse'], ruimte: 'Zaal Vliet', teams: true }),
  sessie({ id: 's-controle-1', itemId: 'c-controle', titel: 'Controleaanpak in de praktijk', start: '2026-11-18T09:00:00', eind: '2026-11-18T16:00:00', locatie: 'Dordrecht, Wantij 2.01', capaciteit: 12, status: 'uitgevoerd', docentIds: ['p-iris'], lunch: true, ruimte: 'Wantij 2.01' }),
  sessie({ id: 's-ifrs-1', itemId: 'c-extern-ifrs', titel: 'Externe opleiding IFRS-specialist', start: '2027-03-09T09:00:00', eind: '2027-03-11T17:00:00', locatie: 'Utrecht (extern)', capaciteit: 4, status: 'inschrijving open' }),
  sessie({ id: 's-coachen-1', itemId: 'c-coachen', titel: 'Coachend leidinggeven', start: '2027-01-21T09:00:00', eind: '2027-01-21T17:00:00', locatie: 'Dordrecht, Wantij 2.01', capaciteit: 4, status: 'vol', lunch: true, ruimte: 'Wantij 2.01' }),
  sessie({ id: 's-boost-1', itemId: 'c-boost', titel: 'Opening: leren dat telt', start: '2027-02-04T09:00:00', eind: '2027-02-04T10:00:00', locatie: 'Dordrecht, Atrium', capaciteit: 200, status: 'gepland', ruimte: 'Atrium' }),
  sessie({ id: 's-boost-2', itemId: 'c-boost', titel: 'AI in de controle', start: '2027-02-04T10:15:00', eind: '2027-02-04T11:45:00', locatie: 'Dordrecht, Wantij 2.01', capaciteit: 40, status: 'gepland', docentIds: ['p-jesse'], ruimte: 'Wantij 2.01' }),
  sessie({ id: 's-boost-3', itemId: 'c-boost', titel: 'Klantgesprekken die blijven hangen', start: '2027-02-04T10:15:00', eind: '2027-02-04T11:45:00', locatie: 'Dordrecht, Wantij 1.04', capaciteit: 30, status: 'gepland', docentIds: ['p-ellen'], ruimte: 'Wantij 1.04' }),
  sessie({ id: 's-boost-4', itemId: 'c-boost', titel: 'Data-analyse hands-on', start: '2027-02-04T13:00:00', eind: '2027-02-04T14:30:00', locatie: 'Dordrecht, Wantij 2.01', capaciteit: 40, status: 'gepland', lunch: true, ruimte: 'Wantij 2.01', middelen: 'Scherm, laptops' }),
];

let teller = 0;
const inschrijving = (sessieId: string, persoonId: string, status: Inschrijving['status'] = 'ingeschreven', afmeldreden: string | null = null): Inschrijving => ({
  ...s(`in-${++teller}`),
  sessieId,
  persoonId,
  status,
  afmeldreden,
  afmeldkosten: status === 'afgemeld' ? 0 : null,
  aanwezig: status === 'afgerond' || status === 'aanwezig' ? true : status === 'afwezig' ? false : null,
  ingechecktOp: status === 'afgerond' || status === 'aanwezig' ? '2026-11-18T08:55:00' : null,
});

export const inschrijvingen: Inschrijving[] = [
  // Vandaag: Sanne is nog niet ingeschreven, zodat de demoflow bij inschrijven begint.
  ...['p-daan', 'p-emma', 'p-lotte', 'p-thijs', 'p-bram', 'p-anouk', 'p-sophie', 'p-mila'].map((p) => inschrijving('s-comm-1', p)),
  ...['p-youssef', 'p-ruben'].map((p) => inschrijving('s-comm-2', p)),
  ...['p-jesse', 'p-ruben', 'p-iris'].map((p) => inschrijving('s-pbi-1', p)),
  ...['p-jesse', 'p-mila', 'p-bram', 'p-mark', 'p-lisa', 'p-anouk'].map((p) => inschrijving('s-ai-1', p)),
  ...['p-sanne', 'p-daan', 'p-emma', 'p-thijs', 'p-mila'].map((p) => inschrijving('s-controle-1', p, 'afgerond')),
  inschrijving('s-controle-1', 'p-lotte', 'afgemeld', 'Ziek'),
  // Was aanwezig, maar heeft de evaluatie nog niet ingevuld: krijgt de herinnering (LO-12).
  inschrijving('s-controle-1', 'p-anouk', 'aanwezig'),
  inschrijving('s-controle-1', 'p-bram', 'afwezig'),
  // Volle sessie met een wachtlijst: bij een afmelding schuift de eerste door.
  ...['p-mark', 'p-iris', 'p-lisa', 'p-jesse'].map((p) => inschrijving('s-coachen-1', p)),
  inschrijving('s-coachen-1', 'p-youssef', 'wachtlijst'),
];

const evaluatie = (id: string, persoonId: string, inhoud: number, docent: number, toepasbaarheid: number, opmerkingen: string): Evaluatie => ({
  ...s(id), sessieId: 's-controle-1', persoonId, scores: { inhoud, docent, toepasbaarheid }, opmerkingen, datum: '2026-11-18',
});

export const evaluaties: Evaluatie[] = [
  evaluatie('ev-1', 'p-sanne', 4, 5, 4, 'Goede casus, direct bruikbaar in mijn dossier.'),
  evaluatie('ev-2', 'p-daan', 4, 4, 3, 'Iets meer tijd voor de afronding zou helpen.'),
  evaluatie('ev-3', 'p-emma', 5, 5, 5, ''),
  evaluatie('ev-4', 'p-thijs', 3, 4, 4, 'Tempo lag hoog in de ochtend.'),
  evaluatie('ev-5', 'p-mila', 4, 5, 4, ''),
];

const medewerkers = personen.filter((p) => p.personeelsnummer && p.id !== 'p-tom');

export const interesses: Interesse[] = [
  // Data-analyse met Excel: twaalf geïnteresseerden, boven de drempel van tien.
  ...['p-daan', 'p-emma', 'p-lotte', 'p-thijs', 'p-bram', 'p-anouk', 'p-sophie', 'p-mila', 'p-youssef', 'p-ruben', 'p-noor', 'p-iris']
    .map((p, i): Interesse => ({ ...s(`int-${i + 1}`), itemId: 'c-excel', persoonId: p, datum: '2026-11-20' })),
  ...['p-mark', 'p-lisa', 'p-jesse', 'p-iris'].map((p, i): Interesse => ({ ...s(`int-s-${i + 1}`), itemId: 'c-samenstel', persoonId: p, datum: '2026-11-25' })),
];

const toewijzing = (itemId: string, persoonId: string, status: Toewijzing['status'], deadline: string | null, extra: Partial<Toewijzing> = {}): Toewijzing => ({
  ...s(`tw-${itemId}-${persoonId}`),
  itemId,
  persoonId,
  bron: 'regel',
  toegewezenDoorId: null,
  verplicht: true,
  deadline,
  status,
  herhaalOp: null,
  herbeoordelen: false,
  bericht: '',
  ...extra,
});

/** Verplichte basis voor iedereen; uitzonderingen volgen uit de persona's. */
export const toewijzingen: Toewijzing[] = [
  ...medewerkers.flatMap((p) => [
    toewijzing('c-wwft', p.id, p.id === 'p-emma' ? 'afgerond' : 'open',
      p.id === 'p-sanne' ? '2026-12-21' : p.id === 'p-ruben' ? '2026-11-30' : '2027-03-31'),
    toewijzing('c-security', p.id, p.id === 'p-daan' ? 'open' : 'afgerond', p.id === 'p-daan' ? '2026-11-15' : '2026-06-30'),
    toewijzing('c-avg', p.id, 'afgerond', '2026-06-30'),
    toewijzing('c-onafh', p.id, 'open', '2027-01-31'),
  ]),
  toewijzing('c-preonb', 'p-tom', 'gestart', '2026-12-14'),
  toewijzing('c-leerlijn-audit', 'p-sanne', 'gestart', '2027-08-31', { bron: 'discipline', toegewezenDoorId: 'p-mark', verplicht: false }),
  toewijzing('c-feedback', 'p-thijs', 'open', '2027-01-15', { bron: 'mentor', toegewezenDoorId: 'p-mark', verplicht: false, bericht: 'Goede voorbereiding op je feedbackronde.' }),
];

const regel = (r: Omit<Toewijzingsregel, keyof ReturnType<typeof s> | 'naItemId'> & { id: string; naItemId?: string }): Toewijzingsregel => ({ ...s(r.id), naItemId: null, ...r });
const iedereen = { combinatie: 'en' as const, criteria: [] };

export const toewijzingsregels: Toewijzingsregel[] = [
  regel({ id: 'tr-1', naam: 'Pre-onboarding na contract', trigger: 'contract getekend', doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'nieuw', waarde: 'ja' }] }, uitsluitingen: [], itemId: 'c-preonb', verplicht: false, termijnDagen: null, herhalingMaanden: null, actief: true }),
  regel({ id: 'tr-2', naam: 'Onboarding V&V', trigger: 'indiensttreding', doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'nieuw', waarde: 'ja' }] }, uitsluitingen: ['g-stagiairs'], itemId: 'c-onb', verplicht: true, termijnDagen: 30, herhalingMaanden: null, actief: true }),
  regel({ id: 'tr-3', naam: 'Security awareness, jaarlijks', trigger: 'indiensttreding', doelgroepcriteria: iedereen, uitsluitingen: [], itemId: 'c-security', verplicht: true, termijnDagen: 30, herhalingMaanden: 12, actief: true }),
  regel({ id: 'tr-4', naam: 'AVG-basis, jaarlijks', trigger: 'indiensttreding', doelgroepcriteria: iedereen, uitsluitingen: [], itemId: 'c-avg', verplicht: true, termijnDagen: 30, herhalingMaanden: 12, actief: true }),
  regel({ id: 'tr-5', naam: 'Wwft-basis, jaarlijks', trigger: 'indiensttreding', doelgroepcriteria: iedereen, uitsluitingen: [], itemId: 'c-wwft', verplicht: true, termijnDagen: 30, herhalingMaanden: 12, actief: true }),
  regel({ id: 'tr-6', naam: 'Discipline-onboarding Audit', trigger: 'item afgerond', naItemId: 'c-onb', doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'discipline', waarde: 'Audit' }, { veld: 'nieuw', waarde: 'ja' }] }, uitsluitingen: ['g-stagiairs'], itemId: 'c-onb-audit', verplicht: true, termijnDagen: 60, herhalingMaanden: null, actief: true }),
  regel({ id: 'tr-7', naam: 'Onafhankelijkheid jaarbevestiging', trigger: 'jaarlijks op 1 januari', doelgroepcriteria: iedereen, uitsluitingen: [], itemId: 'c-onafh', verplicht: true, termijnDagen: 30, herhalingMaanden: 12, actief: true }),
  regel({ id: 'tr-8', naam: 'Leerlijn bij functiewijziging naar assistent Audit', trigger: 'functiewijziging', doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'functie', waarde: 'f-ass-audit' }] }, uitsluitingen: [], itemId: 'c-leerlijn-audit', verplicht: false, termijnDagen: 90, herhalingMaanden: null, actief: true }),
  regel({ id: 'tr-9', naam: 'Power BI voor key users Audit', trigger: 'indiensttreding', doelgroepcriteria: { combinatie: 'en', criteria: [{ veld: 'groep', waarde: 'g-keyusers' }] }, uitsluitingen: [], itemId: 'c-powerbi', verplicht: false, termijnDagen: 90, herhalingMaanden: null, actief: false }),
];

export const aanvragen: Aanvraag[] = [
  { ...s('av-1'), itemId: 'c-extern-ifrs', persoonId: 'p-thijs', motivatie: 'Sluit aan op mijn doel om een controledossier zelfstandig op te bouwen; twee van mijn klanten rapporteren onder IFRS.', status: 'aangevraagd', beoordeeldDoorId: null, opmerking: '' },
];

let lrTeller = 0;
const record = (persoonId: string, itemId: string, datum: string, extra: Partial<Leerrecord> = {}): Leerrecord => {
  const bron = catalogus.find((c) => c.id === itemId)!;
  const metBewijs = MET_BEWIJS.includes(bron.type);
  return {
    ...s(`lr-${++lrTeller}`),
    persoonId,
    bronType: 'item',
    bronId: itemId,
    titel: bron.titel.replace('2027', '2026'),
    datum,
    // Een leerlijn telt als mijlpaal; de uren zitten al in de stappen.
    duur: bron.type === 'leerlijn' ? 0 : bron.metadata.duurUren,
    peRelevant: bron.peRelevant,
    leerdoelId: null,
    bewijsDocument: metBewijs ? `${bron.type === 'leerlijn' ? 'diploma' : bron.toets ? 'certificaat' : 'deelnamebewijs'}-${itemId}.pdf` : null,
    certificaatnummer: metBewijs ? maakCertificaatnummer(lrTeller, datum, persoonId, itemId) : null,
    score: bron.toets ? 80 : null,
    ...extra,
  };
};

export const leerrecords: Leerrecord[] = [
  record('p-sanne', 'c-wwft', '2025-12-21', { score: 100 }),
  record('p-sanne', 'c-security', '2026-03-12'),
  record('p-sanne', 'c-avg', '2026-03-14'),
  // Met de drie verplichte e-learnings is de leerlijn Onboarding V&V afgerond: dat geeft een diploma.
  record('p-sanne', 'c-onb', '2026-03-14'),
  record('p-sanne', 'c-dataviz', '2026-10-12', { leerdoelId: 'ld-sanne-data' }),
  record('p-sanne', 'c-controle', '2026-11-18', { leerdoelId: 'ld-sanne-telling' }),
  record('p-mark', 'c-wwft', '2026-02-10'),
  record('p-mark', 'c-security', '2026-03-02'),
  record('p-mark', 'c-avg', '2026-03-02'),
  record('p-mark', 'c-onb', '2026-03-02'),
  record('p-mark', 'c-pkh', '2026-05-20', { leerdoelId: 'ld-mark-pe' }),
  record('p-mark', 'c-feedback', '2026-09-08', { leerdoelId: 'ld-mark-coachen' }),
  { ...s('lr-mark-extern'), persoonId: 'p-mark', bronType: 'extern', bronId: null, titel: 'NBA-cursus Actualiteiten verslaggeving', datum: '2026-10-06', duur: 6, peRelevant: true, leerdoelId: 'ld-mark-pe', bewijsDocument: 'certificaat-nba-actualiteiten.pdf', certificaatnummer: null, score: null },
  record('p-thijs', 'c-controle', '2026-11-18'),
  record('p-emma', 'c-controle', '2026-11-18'),
  record('p-emma', 'c-wwft', '2026-11-24'),
  record('p-daan', 'c-controle', '2026-11-18'),
];
