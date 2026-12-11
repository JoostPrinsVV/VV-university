import type { Competentie, Functie, Functieeis, Groep, Identiteit, Niveau, Persoon, Rolbezetting, Stempel } from './types';

/** Standaardvelden voor dummyrecords. */
export const s = (id: string): Stempel => ({
  id,
  aangemaaktOp: '2026-09-01T09:00:00',
  gewijzigdOp: '2026-11-30T09:00:00',
  gewijzigdDoor: 'systeem',
});

const comp = (id: string, naam: string, omschrijving: string, gedragsindicatoren: string[], niveaubeschrijvingen: Competentie['niveaubeschrijvingen']): Competentie => ({
  ...s(id), naam, omschrijving, gedragsindicatoren, niveaubeschrijvingen,
});

// De niveaubeschrijvingen zijn fictief; HR vervangt ze door het eigen functiehuis (B12).
export const competenties: Competentie[] = [
  comp('k-communicatie', 'Communicatie', 'Je brengt je boodschap helder over, mondeling en schriftelijk.', ['Stemt taal af op de ontvanger', 'Vat complexe informatie kort samen', 'Vraagt door bij onduidelijkheid'], [
    'Je brengt je eigen werk duidelijk over aan je directe collega’s.',
    'Je bespreekt bevindingen zelfstandig met de klant en legt ze helder vast.',
    'Je voert lastige gesprekken en stemt je boodschap af op elk niveau bij de klant.',
    'Je bepaalt hoe het team communiceert, ook bij gevoelige kwesties.',
  ]),
  comp('k-presenteren', 'Presenteren', 'Je presenteert overtuigend voor collega’s en klanten.', ['Bouwt een verhaal logisch op', 'Houdt contact met het publiek'], [
    'Je licht je eigen werk toe in het teamoverleg.',
    'Je presenteert bevindingen aan de klant met een logisch verhaal.',
    'Je presenteert voor directie of bestuur en gaat soepel om met kritische vragen.',
    'Je vertegenwoordigt het kantoor op het podium en helpt anderen beter presenteren.',
  ]),
  comp('k-vaktechniek', 'Vaktechniek', 'Je past de vakinhoudelijke kennis van je discipline correct toe.', ['Kent de relevante wet- en regelgeving', 'Houdt kennis actueel'], [
    'Je past de basisregels toe onder begeleiding.',
    'Je werkt gangbare onderdelen zelfstandig uit en weet wanneer je moet overleggen.',
    'Je lost complexe vraagstukken op en reviewt het werk van anderen.',
    'Je bepaalt de vaktechnische lijn en bent vraagbaak voor het kantoor.',
  ]),
  comp('k-data', 'Data-analyse', 'Je haalt met data-analyse inzichten uit cijfers en systemen.', ['Kiest een passende analysetechniek', 'Controleert de betrouwbaarheid van data', 'Vertaalt uitkomsten naar een conclusie'], [
    'Je voert een standaardanalyse uit met een bestaand sjabloon.',
    'Je kiest zelf een passende analyse en controleert de betrouwbaarheid van de data.',
    'Je ontwerpt analyses voor een hele opdracht en vertaalt uitkomsten naar de aanpak.',
    'Je vernieuwt de manier waarop het kantoor data inzet.',
  ]),
  comp('k-klant', 'Klantgerichtheid', 'Je verplaatst je in de ondernemer en denkt mee.', ['Kent de onderneming van de klant', 'Komt afspraken na'], [
    'Je komt afspraken na en kent de onderneming van de klant in hoofdlijnen.',
    'Je bent het vaste aanspreekpunt voor de dagelijkse vragen van de klant.',
    'Je signaleert kansen en risico’s voor de ondernemer en denkt mee over oplossingen.',
    'Je bouwt langdurige relaties op en bent sparringpartner van de ondernemer.',
  ]),
  comp('k-coachen', 'Coachen', 'Je helpt collega’s groeien door te begeleiden en feedback te geven.', ['Geeft concrete feedback', 'Stelt open vragen'], [
    'Je geeft collega’s concrete feedback op hun werk.',
    'Je begeleidt assistenten op de opdracht en helpt hen zelf oplossingen te vinden.',
    'Je voert ontwikkelgesprekken en helpt teamleden hun doelen te halen.',
    'Je bouwt aan een team waarin leren vanzelf gaat en begeleidt nieuwe leidinggevenden.',
  ]),
  comp('k-pkh', 'Professioneel-kritische houding', 'Je beoordeelt informatie kritisch en onafhankelijk.', ['Vraagt om onderbouwing', 'Signaleert tegenstrijdigheden'], [
    'Je vraagt om onderbouwing bij wat je aangeleverd krijgt.',
    'Je signaleert tegenstrijdigheden en vraagt door tot het klopt.',
    'Je weegt bewijs zelfstandig en houdt vast aan je oordeel onder druk.',
    'Je bewaakt de onafhankelijke en kritische houding van het hele team.',
  ]),
];

const eis = (id: string, soort: Functieeis['soort'], omschrijving: string, extra: Partial<Functieeis> = {}): Functieeis => ({
  id, soort, omschrijving, itemId: null, studieNiveaus: [], ...extra,
});

const BACHELOR = ['HBO-bachelor', 'WO-bachelor'];

interface FunctieInvoer {
  id: string;
  naam: string;
  discipline: string;
  loopbaanniveau: string;
  omschrijving: string;
  niveaus: Record<string, Niveau>;
  volgende?: string;
  eisen?: Functieeis[];
}

const functie = (f: FunctieInvoer): Functie => ({
  ...s(f.id), naam: f.naam, discipline: f.discipline, loopbaanniveau: f.loopbaanniveau, omschrijving: f.omschrijving,
  niveaus: f.niveaus,
  // Dezelfde volgorde als de lijst met competenties.
  competentieIds: competenties.map((k) => k.id).filter((k) => k in f.niveaus),
  volgendeFunctieId: f.volgende ?? null,
  eisen: f.eisen ?? [],
});

// Niveaus, paden en eisen zijn fictief; HR beheert ze in B12.
export const functies: Functie[] = [
  functie({
    id: 'f-ass-audit', naam: 'Assistent-accountant Audit', discipline: 'Audit', loopbaanniveau: 'Assistent', volgende: 'f-sen-audit',
    omschrijving: 'Je voert onderdelen van de controle uit onder begeleiding van een senior.',
    niveaus: { 'k-communicatie': 2, 'k-presenteren': 1, 'k-vaktechniek': 2, 'k-data': 2, 'k-klant': 1, 'k-pkh': 2 },
    eisen: [eis('fe-1', 'training', 'Onboarding V&V afgerond', { itemId: 'c-onb' })],
  }),
  functie({
    id: 'f-sen-audit', naam: 'Senior-accountant Audit', discipline: 'Audit', loopbaanniveau: 'Senior', volgende: 'f-man-audit',
    omschrijving: 'Je leidt de controle op locatie, stuurt assistenten aan en bent het eerste aanspreekpunt voor de klant.',
    niveaus: { 'k-communicatie': 3, 'k-presenteren': 2, 'k-vaktechniek': 3, 'k-data': 2, 'k-klant': 2, 'k-coachen': 2, 'k-pkh': 3 },
    eisen: [
      eis('fe-2', 'studie', 'Bachelor Accountancy afgerond', { studieNiveaus: BACHELOR }),
      eis('fe-3', 'training', 'Leerlijn Startende assistent Audit afgerond', { itemId: 'c-leerlijn-audit' }),
    ],
  }),
  functie({
    id: 'f-man-audit', naam: 'Manager Audit', discipline: 'Audit', loopbaanniveau: 'Manager', volgende: 'f-partner-audit',
    omschrijving: 'Je bent verantwoordelijk voor een portefeuille van controleopdrachten en voor de ontwikkeling van je team.',
    niveaus: { 'k-communicatie': 4, 'k-presenteren': 3, 'k-vaktechniek': 4, 'k-data': 3, 'k-klant': 3, 'k-coachen': 3, 'k-pkh': 4 },
    eisen: [
      eis('fe-4', 'titel', 'Ingeschreven als RA of AA'),
      eis('fe-5', 'training', 'Coachend leidinggeven afgerond', { itemId: 'c-coachen' }),
    ],
  }),
  functie({
    id: 'f-partner-audit', naam: 'Partner Audit', discipline: 'Audit', loopbaanniveau: 'Partner',
    omschrijving: 'Je tekent de verklaring, bent eindverantwoordelijk voor de kwaliteit en bouwt aan de praktijk.',
    niveaus: { 'k-communicatie': 4, 'k-presenteren': 4, 'k-vaktechniek': 4, 'k-data': 3, 'k-klant': 4, 'k-coachen': 4, 'k-pkh': 4 },
    eisen: [eis('fe-6', 'titel', 'Ingeschreven als RA of AA')],
  }),
  functie({
    id: 'f-ass-acc', naam: 'Assistent-accountant', discipline: 'Accountancy', loopbaanniveau: 'Assistent', volgende: 'f-sen-acc',
    omschrijving: 'Je stelt jaarrekeningen en aangiften samen onder begeleiding.',
    niveaus: { 'k-communicatie': 2, 'k-vaktechniek': 2, 'k-data': 1, 'k-klant': 2 },
    eisen: [eis('fe-7', 'training', 'Onboarding V&V afgerond', { itemId: 'c-onb' })],
  }),
  functie({
    id: 'f-sen-acc', naam: 'Senior-accountant', discipline: 'Accountancy', loopbaanniveau: 'Senior', volgende: 'f-partner-acc',
    omschrijving: 'Je bedient zelfstandig een eigen groep klanten en begeleidt assistenten.',
    niveaus: { 'k-communicatie': 3, 'k-vaktechniek': 3, 'k-data': 2, 'k-klant': 3, 'k-coachen': 2 },
    eisen: [eis('fe-8', 'studie', 'Bachelor Accountancy afgerond', { studieNiveaus: BACHELOR })],
  }),
  functie({
    id: 'f-partner-acc', naam: 'Partner Accountancy', discipline: 'Accountancy', loopbaanniveau: 'Partner',
    omschrijving: 'Je bent eindverantwoordelijk voor je klanten en voor de groei van de vestiging.',
    niveaus: { 'k-communicatie': 4, 'k-vaktechniek': 4, 'k-klant': 4, 'k-coachen': 4 },
    eisen: [eis('fe-9', 'titel', 'Ingeschreven als RA of AA')],
  }),
  functie({
    id: 'f-ass-bel', naam: 'Assistent-belastingadviseur', discipline: 'Belastingadvies', loopbaanniveau: 'Assistent', volgende: 'f-bel',
    omschrijving: 'Je verzorgt aangiften en werkt adviezen uit onder begeleiding.',
    niveaus: { 'k-communicatie': 2, 'k-vaktechniek': 2, 'k-klant': 2 },
  }),
  functie({
    id: 'f-bel', naam: 'Belastingadviseur', discipline: 'Belastingadvies', loopbaanniveau: 'Senior',
    omschrijving: 'Je adviseert ondernemers zelfstandig over fiscale vraagstukken.',
    niveaus: { 'k-communicatie': 3, 'k-presenteren': 2, 'k-vaktechniek': 3, 'k-klant': 3 },
    eisen: [eis('fe-10', 'studie', 'Master Fiscaal recht of Fiscale economie afgerond', { studieNiveaus: ['WO-master'] })],
  }),
  functie({
    id: 'f-hr', naam: 'Adviseur HR / L&O', discipline: 'Diensten', loopbaanniveau: 'Adviseur',
    omschrijving: 'Je adviseert leidinggevenden en medewerkers over leren en ontwikkelen.',
    niveaus: { 'k-communicatie': 3, 'k-klant': 2, 'k-coachen': 3 },
  }),
  functie({
    id: 'f-directie', naam: 'Directeur', discipline: 'Diensten', loopbaanniveau: 'Directie',
    omschrijving: 'Je bepaalt de koers van de organisatie.',
    niveaus: { 'k-communicatie': 4, 'k-klant': 4, 'k-coachen': 4 },
  }),
  functie({
    id: 'f-secr', naam: 'Secretaresse', discipline: 'Diensten', loopbaanniveau: 'Medewerker',
    omschrijving: 'Je ondersteunt de vestiging en organiseert bijeenkomsten.',
    niveaus: { 'k-communicatie': 2, 'k-klant': 2 },
  }),
];

interface PersoonInvoer {
  id: string;
  nr: string | null;
  naam: string;
  functieId: string | null;
  team: string;
  vestiging: string;
  werkgever: string;
  discipline: string;
  lg: string | null;
  indienst: string | null;
  pe?: boolean;
  eMail?: string;
}

const persoon = (p: PersoonInvoer): Persoon => ({
  ...s(p.id),
  personeelsnummer: p.nr,
  naam: p.naam,
  eMail: p.eMail ?? `${p.naam.toLowerCase().replace(/ /g, '.')}@vv-demo.example`,
  functieId: p.functieId,
  team: p.team,
  vestiging: p.vestiging,
  werkgever: p.werkgever,
  discipline: p.discipline,
  leidinggevendeId: p.lg,
  indienstdatum: p.indienst,
  uitdienstdatum: null,
  pePlichtig: p.pe ?? false,
  taal: 'nl',
});

const AUDIT = 'Visser & Visser Audit';
const ACC = 'Visser & Visser Accountants';
const DIENSTEN = 'Visser & Visser Diensten BV';

export const personen: Persoon[] = [
  persoon({ id: 'p-sanne', nr: '10231', naam: 'Sanne de Vries', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2024-09-01' }),
  persoon({ id: 'p-mark', nr: '10057', naam: 'Mark Jansen', functieId: 'f-man-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: null, indienst: '2015-03-01', pe: true }),
  persoon({ id: 'p-daan', nr: '10264', naam: 'Daan Mulder', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2025-02-01' }),
  persoon({ id: 'p-emma', nr: '10248', naam: 'Emma van Dijk', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2024-11-01' }),
  persoon({ id: 'p-youssef', nr: '10143', naam: 'Youssef Bouzid', functieId: 'f-sen-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2020-09-01', pe: true }),
  persoon({ id: 'p-lotte', nr: '10252', naam: 'Lotte Peters', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2023-09-01' }),
  persoon({ id: 'p-ruben', nr: '10121', naam: 'Ruben Kok', functieId: 'f-sen-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2019-01-01' }),
  persoon({ id: 'p-iris', nr: '10098', naam: 'Iris Vermeulen', functieId: 'f-sen-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2017-06-01', pe: true }),
  persoon({ id: 'p-thijs', nr: '10239', naam: 'Thijs de Boer', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2024-09-01' }),
  persoon({ id: 'p-jesse', nr: '10110', naam: 'Jesse van Leeuwen', functieId: 'f-sen-audit', team: 'Audit Leiden', vestiging: 'Leiden', werkgever: AUDIT, discipline: 'Audit', lg: null, indienst: '2018-04-01', pe: true }),
  persoon({ id: 'p-mila', nr: '10270', naam: 'Mila Jacobs', functieId: 'f-ass-audit', team: 'Audit Leiden', vestiging: 'Leiden', werkgever: AUDIT, discipline: 'Audit', lg: 'p-jesse', indienst: '2025-09-01' }),
  persoon({ id: 'p-lisa', nr: '10012', naam: 'Lisa Bakker', functieId: 'f-partner-acc', team: 'Accountancy Dordrecht', vestiging: 'Dordrecht', werkgever: ACC, discipline: 'Accountancy', lg: null, indienst: '2009-01-01', pe: true }),
  persoon({ id: 'p-bram', nr: '10277', naam: 'Bram Dekker', functieId: 'f-ass-acc', team: 'Accountancy Leiden', vestiging: 'Leiden', werkgever: ACC, discipline: 'Accountancy', lg: 'p-lisa', indienst: '2025-10-01' }),
  persoon({ id: 'p-anouk', nr: '10205', naam: 'Anouk Willems', functieId: 'f-ass-acc', team: 'Accountancy Dordrecht', vestiging: 'Dordrecht', werkgever: ACC, discipline: 'Accountancy', lg: 'p-lisa', indienst: '2023-03-01' }),
  persoon({ id: 'p-sophie', nr: '10219', naam: 'Sophie Meijer', functieId: 'f-ass-bel', team: 'Belastingadvies Dordrecht', vestiging: 'Dordrecht', werkgever: ACC, discipline: 'Belastingadvies', lg: null, indienst: '2023-11-01' }),
  persoon({ id: 'p-fatima', nr: '10034', naam: 'Fatima El Amrani', functieId: 'f-hr', team: 'HR / L&O', vestiging: 'Dordrecht', werkgever: DIENSTEN, discipline: 'Diensten', lg: null, indienst: '2012-05-01' }),
  persoon({ id: 'p-noor', nr: '10188', naam: 'Noor Hendriks', functieId: 'f-secr', team: 'Secretariaat Dordrecht', vestiging: 'Dordrecht', werkgever: DIENSTEN, discipline: 'Diensten', lg: 'p-fatima', indienst: '2022-02-01' }),
  persoon({ id: 'p-karin', nr: '10003', naam: 'Karin van den Berg', functieId: 'f-directie', team: 'Directie', vestiging: 'Dordrecht', werkgever: DIENSTEN, discipline: 'Diensten', lg: null, indienst: '2006-04-01' }),
  persoon({ id: 'p-tom', nr: '10291', naam: 'Tom de Groot', functieId: 'f-ass-audit', team: 'Audit Dordrecht', vestiging: 'Dordrecht', werkgever: AUDIT, discipline: 'Audit', lg: 'p-mark', indienst: '2026-12-14', eMail: 'tom.degroot@prive-demo.example' }),
  persoon({ id: 'p-ellen', nr: null, naam: 'Ellen Smit', functieId: null, team: 'Extern', vestiging: 'Extern', werkgever: 'Extern', discipline: 'Extern', lg: null, indienst: null, eMail: 'ellen@smit-training-demo.example' }),
];

const identiteit = (id: string, persoonId: string, type: Identiteit['type'], eMail: string, geldigTot: string | null = null): Identiteit => ({
  ...s(id), persoonId, type, eMail, entraObjectId: type === 'privé' ? null : `entra-${persoonId}`, geldigTot,
});

export const identiteiten: Identiteit[] = [
  ...personen
    .filter((p) => p.personeelsnummer && p.id !== 'p-tom')
    .map((p) => identiteit(`i-${p.id}`, p.id, 'zakelijk', p.eMail)),
  identiteit('i-p-tom', 'p-tom', 'privé', 'tom.degroot@prive-demo.example', '2026-12-14'),
  identiteit('i-p-ellen', 'p-ellen', 'extern', 'ellen@smit-training-demo.example', '2027-01-31'),
];

const rol = (id: string, persoonId: string, r: Rolbezetting['rol'], scopeType: Rolbezetting['scopeType'], scopeId: string | null, tot: string | null = null): Rolbezetting => ({
  ...s(id), persoonId, rol: r, scopeType, scopeId, van: '2026-01-01', tot,
});

export const rolbezettingen: Rolbezetting[] = [
  rol('r-1', 'p-mark', 'leidinggevende', 'team', 'Audit Dordrecht'),
  rol('r-2', 'p-mark', 'mentor', 'mentees', null),
  rol('r-3', 'p-iris', 'mentor', 'mentees', null),
  rol('r-4', 'p-ruben', 'mentor', 'mentees', null),
  rol('r-5', 'p-lisa', 'disciplineverantwoordelijke', 'discipline', 'Accountancy'),
  rol('r-6', 'p-lisa', 'leidinggevende', 'team', 'Accountancy Dordrecht'),
  rol('r-7', 'p-jesse', 'vestigingsleider', 'vestiging', 'Leiden'),
  rol('r-8', 'p-fatima', 'hrLo', 'alle', null),
  rol('r-9', 'p-fatima', 'functioneelBeheerder', 'alle', null),
  rol('r-10', 'p-noor', 'secretariaat', 'vestiging', 'Dordrecht'),
  rol('r-11', 'p-ellen', 'externeDocent', 'eigen', 's-comm-1', '2027-01-31'),
  rol('r-13', 'p-karin', 'directie', 'alle', null),
  rol('r-12', 'p-tom', 'nieuweMedewerker', 'eigen', null, '2026-12-14'),
];

const groep = (id: string, naam: string, type: Groep['type'], criteria: Groep['criteria'], leden: string[]): Groep => ({
  ...s(id), naam, type, criteria, leden,
});

export const groepen: Groep[] = [
  groep('g-keyusers', 'Key users Audit', 'handmatig', [], ['p-jesse', 'p-ruben', 'p-iris']),
  groep('g-internationaal', 'Internationaal Audit', 'handmatig', [], ['p-jesse', 'p-mila', 'p-youssef']),
  groep('g-leidinggevenden', 'Leidinggevenden', 'afgeleid', [{ veld: 'rol', waarde: 'leidinggevende' }], []),
  groep('g-pe', 'PE-plichtigen', 'afgeleid', [{ veld: 'pePlichtig', waarde: 'ja' }], []),
  groep('g-stagiairs', 'Stagiairs (eigen onboarding)', 'handmatig', [], ['p-mila']),
];
