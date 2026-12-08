import type { Competentie, Functie, Groep, Identiteit, Persoon, Rolbezetting, Stempel } from './types';

/** Standaardvelden voor dummyrecords. */
export const s = (id: string): Stempel => ({
  id,
  aangemaaktOp: '2026-09-01T09:00:00',
  gewijzigdOp: '2026-11-30T09:00:00',
  gewijzigdDoor: 'systeem',
});

const comp = (id: string, naam: string, omschrijving: string, gedragsindicatoren: string[]): Competentie => ({
  ...s(id), naam, omschrijving, gedragsindicatoren,
});

export const competenties: Competentie[] = [
  comp('k-communicatie', 'Communicatie', 'Je brengt je boodschap helder over, mondeling en schriftelijk.', ['Stemt taal af op de ontvanger', 'Vat complexe informatie kort samen', 'Vraagt door bij onduidelijkheid']),
  comp('k-presenteren', 'Presenteren', 'Je presenteert overtuigend voor collega’s en klanten.', ['Bouwt een verhaal logisch op', 'Houdt contact met het publiek']),
  comp('k-vaktechniek', 'Vaktechniek', 'Je past de vakinhoudelijke kennis van je discipline correct toe.', ['Kent de relevante wet- en regelgeving', 'Houdt kennis actueel']),
  comp('k-data', 'Data-analyse', 'Je haalt met data-analyse inzichten uit cijfers en systemen.', ['Kiest een passende analysetechniek', 'Controleert de betrouwbaarheid van data', 'Vertaalt uitkomsten naar een conclusie']),
  comp('k-klant', 'Klantgerichtheid', 'Je verplaatst je in de ondernemer en denkt mee.', ['Kent de onderneming van de klant', 'Komt afspraken na']),
  comp('k-coachen', 'Coachen', 'Je helpt collega’s groeien door te begeleiden en feedback te geven.', ['Geeft concrete feedback', 'Stelt open vragen']),
  comp('k-pkh', 'Professioneel-kritische houding', 'Je beoordeelt informatie kritisch en onafhankelijk.', ['Vraagt om onderbouwing', 'Signaleert tegenstrijdigheden']),
];

const functie = (id: string, naam: string, discipline: string, loopbaanniveau: string, competentieIds: string[]): Functie => ({
  ...s(id), naam, discipline, loopbaanniveau, competentieIds,
});

export const functies: Functie[] = [
  functie('f-ass-audit', 'Assistent-accountant Audit', 'Audit', 'Assistent', ['k-communicatie', 'k-presenteren', 'k-vaktechniek', 'k-data', 'k-klant', 'k-pkh']),
  functie('f-sen-audit', 'Senior-accountant Audit', 'Audit', 'Senior', ['k-communicatie', 'k-vaktechniek', 'k-data', 'k-klant', 'k-coachen', 'k-pkh']),
  functie('f-man-audit', 'Manager Audit', 'Audit', 'Manager', ['k-communicatie', 'k-vaktechniek', 'k-klant', 'k-coachen', 'k-pkh']),
  functie('f-ass-acc', 'Assistent-accountant', 'Accountancy', 'Assistent', ['k-communicatie', 'k-vaktechniek', 'k-data', 'k-klant']),
  functie('f-partner-acc', 'Partner Accountancy', 'Accountancy', 'Partner', ['k-communicatie', 'k-klant', 'k-coachen', 'k-vaktechniek']),
  functie('f-ass-bel', 'Assistent-belastingadviseur', 'Belastingadvies', 'Assistent', ['k-communicatie', 'k-vaktechniek', 'k-klant']),
  functie('f-hr', 'Adviseur HR / L&O', 'Diensten', 'Adviseur', ['k-communicatie', 'k-coachen', 'k-klant']),
  functie('f-directie', 'Directeur', 'Diensten', 'Directie', ['k-communicatie', 'k-coachen', 'k-klant']),
  functie('f-secr', 'Secretaresse', 'Diensten', 'Medewerker', ['k-communicatie', 'k-klant']),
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
