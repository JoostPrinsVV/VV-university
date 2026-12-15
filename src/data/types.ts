// Datamodel volgens docs/ontwerp.md, sectie "Domein- en datamodel".
// Entiteit- en veldnamen zijn gelijk aan het ontwerpdocument.

export type Id = string;

/** Velden die ieder record heeft. */
export interface Stempel {
  id: Id;
  aangemaaktOp: string;
  gewijzigdOp: string;
  gewijzigdDoor: Id;
}

export type Rol =
  | 'medewerker'
  | 'nieuweMedewerker'
  | 'mentor'
  | 'leidinggevende'
  | 'vestigingsleider'
  | 'disciplineverantwoordelijke'
  | 'hrLo'
  | 'secretariaat'
  | 'externeDocent'
  | 'externeDeelnemer'
  | 'functioneelBeheerder'
  | 'technischBeheerder'
  | 'directie';

export interface Persoon extends Stempel {
  personeelsnummer: string | null;
  naam: string;
  eMail: string;
  functieId: Id | null;
  team: string;
  vestiging: string;
  werkgever: string;
  discipline: string;
  leidinggevendeId: Id | null;
  indienstdatum: string | null;
  uitdienstdatum: string | null;
  pePlichtig: boolean;
  taal: 'nl' | 'en';
}

export interface Identiteit extends Stempel {
  persoonId: Id;
  type: 'privé' | 'zakelijk' | 'extern';
  eMail: string;
  entraObjectId: string | null;
  geldigTot: string | null;
}

/** Niveau van een competentie: 1 basis, 2 zelfstandig, 3 ervaren, 4 richtinggevend. */
export type Niveau = 1 | 2 | 3 | 4;

/** Wat een functie vraagt naast competenties: een studie, een titel of een training. */
export interface Functieeis {
  id: Id;
  soort: 'studie' | 'titel' | 'training';
  omschrijving: string;
  /** Bij soort training: het catalogusitem dat afgerond moet zijn. */
  itemId: Id | null;
  /** Bij soort studie: de niveaus uit Studie.niveau die hieraan voldoen. */
  studieNiveaus: string[];
}

export interface Functie extends Stempel {
  naam: string;
  discipline: string;
  loopbaanniveau: string;
  /** Volgt uit de sleutels van `niveaus`; blijft staan voor de koppeling met doelen en regels. */
  competentieIds: Id[];
  omschrijving: string;
  /** Verwacht niveau per competentie. */
  niveaus: Record<Id, Niveau>;
  /** Volgende functie in het loopbaanpad; null aan het einde of zonder pad. */
  volgendeFunctieId: Id | null;
  eisen: Functieeis[];
}

export interface Competentie extends Stempel {
  naam: string;
  omschrijving: string;
  gedragsindicatoren: string[];
  /** Wat je laat zien op niveau 1 tot en met 4. */
  niveaubeschrijvingen: [string, string, string, string];
}

/**
 * Wat een medewerker zelf vastlegt bij functie en loopbaan: de richting en de eigen inschatting.
 * Zichtbaar voor de medewerker, de mentor en de leidinggevende; geen beoordeling (die blijft in AFAS).
 */
export interface Loopbaanprofiel extends Stempel {
  persoonId: Id;
  /** Functie die de medewerker als richting heeft vastgelegd; null volgt het pad. */
  doelFunctieId: Id | null;
  inschattingen: { competentieId: Id; niveau: Niveau; toelichting: string; datum: string }[];
}

export type ScopeType = 'eigen' | 'mentees' | 'team' | 'vestiging' | 'discipline' | 'alle';

export interface Rolbezetting extends Stempel {
  persoonId: Id;
  rol: Rol;
  scopeType: ScopeType;
  scopeId: string | null;
  van: string;
  tot: string | null;
}

export type CriteriumVeld =
  | 'functie'
  | 'loopbaanniveau'
  | 'discipline'
  | 'team'
  | 'werkgever'
  | 'vestiging'
  | 'eMaildomein'
  | 'rol'
  | 'pePlichtig'
  | 'groep'
  | 'nieuw';

export interface Criterium {
  veld: CriteriumVeld;
  waarde: string;
}

export interface Doelgroepcriteria {
  combinatie: 'en' | 'of';
  criteria: Criterium[];
}

export interface Groep extends Stempel {
  naam: string;
  type: 'afgeleid' | 'handmatig';
  criteria: Criterium[];
  leden: Id[];
}

export type Cyclusfase = 'start' | 'doelen' | 'feedback' | 'voortgang' | 'eind' | 'afgerond';

export interface Cyclus extends Stempel {
  persoonId: Id;
  jaar: number;
  fase: Cyclusfase;
  mentorId: Id | null;
  leidinggevendeId: Id | null;
  /** Komt uit AFAS (PC-07): het platform toont alleen of de beoordeling is afgerond. */
  beoordelingAfgerond: boolean;
  /** Voor wie later instroomt: de dag waarop de cyclus voor deze medewerker begint. Stappen met een eerdere termijn vervallen. */
  startdatum: string | null;
  /** Gevuld als HR de cyclus met de hand heeft afgesloten, bijvoorbeeld bij uitdiensttreding. */
  afsluitreden: string | null;
}

export type Leerdoelstatus = 'concept' | 'ter akkoord' | 'akkoord' | 'afgerond' | 'niet behaald';

export interface Leerdoel extends Stempel {
  cyclusId: Id;
  competentieId: Id;
  titel: string;
  smartOmschrijving: string;
  status: Leerdoelstatus;
  /** Handmatige inschatting van de medewerker, 0 tot 100. */
  voortgang: number;
  afrondingscriterium: string;
  /** Aantal gekoppelde activiteiten dat nodig is volgens het afrondingscriterium. */
  benodigdAantal: number;
  reflectie: string;
  isPeDoel: boolean;
  /** n:m met Catalogusitem. */
  itemIds: Id[];
  opmerkingLeidinggevende: string;
  /** Uitkomst na het evaluatiegesprek: de status wordt 'afgerond' of 'niet behaald'. */
  afgeslotenOp: string | null;
  uitkomstToelichting: string;
  /** Een doel dat niet is behaald, kan mee naar de volgende cyclus. */
  meenemen: boolean;
  /** Het doel uit de vorige cyclus waar dit doel het vervolg op is. */
  voortgezetVan: Id | null;
}

/** Feedback vraag je twee keer per cyclus: vóór het voortgangsgesprek en vóór het evaluatiegesprek. */
export type Feedbackronde = 'tussentijds' | 'eind';

export interface Feedbackverzoek extends Stempel {
  cyclusId: Id;
  ronde: Feedbackronde;
  aanvragerId: Id;
  gevraagdAanId: Id;
  vragen: string[];
  antwoorden: string[];
  status: 'open' | 'beantwoord';
  deadline: string;
  /** Laatste herinnering van de aanvrager aan de collega. */
  herinnerdOp: string | null;
}

export type Gesprekstype = 'start' | 'mentor' | 'voortgang' | 'eind' | 'studievoortgang';

export interface Gesprek extends Stempel {
  cyclusId: Id;
  type: Gesprekstype;
  datum: string | null;
  deelnemers: Id[];
  /** Van de medewerker. */
  voorbereiding: string;
  /** Van de mentor of leidinggevende; de medewerker bevestigt. */
  verslag: string;
  vastgelegdDoor: Id | null;
  bevestigdOp: string | null;
  afasReferentie: string | null;
}

export type Reflectiemoment = 'voortgang' | 'eind';

/** Zelfreflectie met vaste vragen, vóór het voortgangs- en het evaluatiegesprek. Een concept ziet alleen de medewerker. */
export interface Zelfreflectie extends Stempel {
  cyclusId: Id;
  moment: Reflectiemoment;
  antwoorden: string[];
  ingediendOp: string | null;
}

export type Itemtype = 'training' | 'event' | 'e-learning' | 'video' | 'document' | 'kennisbank' | 'bundel' | 'leerlijn';

export interface Itemmetadata {
  doel: string;
  doelgroep: string;
  omschrijving: string;
  duurUren: number;
  taal: 'nl' | 'en';
  locatie: string;
  docent: string;
  prijs: number;
  kostenplaats: string;
  minDeelnemers: number;
  maxDeelnemers: number;
}

export interface Catalogusitem extends Stempel {
  type: Itemtype;
  titel: string;
  metadata: Itemmetadata;
  discipline: string;
  competentieIds: Id[];
  peRelevant: boolean;
  verplicht: boolean;
  geldigheidMaanden: number | null;
  bron: 'Intern' | 'Studytube' | 'SharePoint';
  bronUrl: string;
  eigenaarId: Id;
  reviewdatum: string;
  status: 'concept' | 'gepubliceerd' | 'gearchiveerd';
  /** Alleen zichtbaar voor leden van deze groep (bijvoorbeeld Key users Audit). */
  alleenGroepId: Id | null;
  evaluatieVerplicht: boolean;
  goedkeuringNodig: boolean;
  /** Alleen voor leerlijnen: aantal stappen dat nodig is om af te ronden. */
  afrondingAantal: number | null;
  /** Optionele kennistoets met slagingsnorm (LO-20). */
  toets: Kennistoets | null;
}

export interface Kennistoets {
  normPct: number;
  vragen: { vraag: string; opties: string[]; juist: number }[];
}

/** Aanvraag voor een item waarvoor akkoord van de leidinggevende nodig is (LO-22). */
export interface Aanvraag extends Stempel {
  itemId: Id;
  persoonId: Id;
  motivatie: string;
  status: 'aangevraagd' | 'akkoord' | 'afgewezen';
  beoordeeldDoorId: Id | null;
  opmerking: string;
}

export type Notificatiesoort = 'herinnering' | 'escalatie' | 'toewijzing' | 'akkoord' | 'feedback' | 'sessie' | 'studie' | 'certificaat';

export type Meldkanaal = 'platform' | 'teams' | 'eMail';

/** Persoonlijke instellingen: van de medewerker zelf, niet uit AFAS. */
export interface Voorkeuren extends Stempel {
  persoonId: Id;
  /** Eigen taalkeuze; null volgt de taal uit AFAS (Persoon.taal). */
  taal: 'nl' | 'en' | null;
  /** Per soort melding: via welke kanalen je die krijgt. */
  meldingen: Record<Notificatiesoort, Record<Meldkanaal, boolean>>;
  eMailRitme: 'direct' | 'dagelijks';
  minderBeweging: boolean;
  catalogusWeergave: 'galerij' | 'lijst';
  /** Competenties waarover je aanbevelingen wilt, los van je doelen. */
  interesseIds: Id[];
  /** Voor events met lunch; alleen zichtbaar voor de organisatie van de sessie. */
  dieetwensen: string;
}

/** Verzoek om een gegeven uit AFAS te laten corrigeren (AVG, correctierecht). */
export interface Correctieverzoek extends Stempel {
  persoonId: Id;
  veld: string;
  toelichting: string;
  status: 'ingediend' | 'verwerkt';
  datum: string;
}

/** Melding in het platform; in productie ook via Teams en e-mail (TW-03, PC-08). */
export interface Notificatie extends Stempel {
  persoonId: Id;
  soort: Notificatiesoort;
  tekst: string;
  link: string | null;
  datum: string;
  gelezen: boolean;
}

export interface Leerlijnstap extends Stempel {
  leerlijnId: Id;
  itemId: Id;
  volgorde: number;
  verplicht: boolean;
}

export interface Interesse extends Stempel {
  itemId: Id;
  persoonId: Id;
  datum: string;
}

export type Sessiestatus =
  | 'concept'
  | 'gepland'
  | 'inschrijving open'
  | 'vol'
  | 'uitgevoerd'
  | 'geëvalueerd'
  | 'gesloten'
  | 'geannuleerd';

export interface Sessie extends Stempel {
  itemId: Id;
  titel: string;
  start: string;
  eind: string;
  locatie: string;
  teamsLink: string | null;
  docentIds: Id[];
  capaciteit: number;
  status: Sessiestatus;
  logistiek: { lunch: boolean; ruimte: string; middelen: string };
}

export type Inschrijfstatus = 'interesse' | 'ingeschreven' | 'wachtlijst' | 'aanwezig' | 'afwezig' | 'afgemeld' | 'afgerond';

export interface Inschrijving extends Stempel {
  sessieId: Id;
  persoonId: Id;
  status: Inschrijfstatus;
  afmeldreden: string | null;
  /** Bedrag dat bij een late afmelding wordt doorbelast; null zolang er niet is afgemeld (LO-14). */
  afmeldkosten: number | null;
  aanwezig: boolean | null;
  ingechecktOp: string | null;
}

export interface Evaluatie extends Stempel {
  sessieId: Id;
  persoonId: Id;
  scores: { inhoud: number; docent: number; toepasbaarheid: number };
  opmerkingen: string;
  datum: string;
}

export type Toewijzingsbron = 'regel' | 'organisatie' | 'discipline' | 'mentor' | 'leidinggevende';

export interface Toewijzing extends Stempel {
  itemId: Id;
  persoonId: Id;
  bron: Toewijzingsbron;
  toegewezenDoorId: Id | null;
  verplicht: boolean;
  deadline: string | null;
  status: 'open' | 'gestart' | 'afgerond' | 'gesloten';
  herhaalOp: string | null;
  /** Na een mutatie uit AFAS valt de medewerker niet meer onder de regel; de toewijzing blijft staan tot HR beslist (RR-04). */
  herbeoordelen: boolean;
  bericht: string;
}

export type Regeltrigger =
  | 'contract getekend'
  | 'indiensttreding'
  | 'item afgerond'
  | 'jaarlijks op 1 januari'
  | 'functiewijziging'
  | 'geldigheid verlopen'
  | 'uitdienst';

export interface Toewijzingsregel extends Stempel {
  naam: string;
  doelgroepcriteria: Doelgroepcriteria;
  /** Groepen die buiten de regel vallen. */
  uitsluitingen: Id[];
  itemId: Id;
  verplicht: boolean;
  termijnDagen: number | null;
  herhalingMaanden: number | null;
  trigger: Regeltrigger;
  /** Bij de trigger "item afgerond": het item waarvan de afronding deze regel start (TW-07). */
  naItemId: Id | null;
  actief: boolean;
}

export interface Leerrecord extends Stempel {
  persoonId: Id;
  bronType: 'item' | 'studie' | 'extern';
  bronId: Id | null;
  titel: string;
  datum: string;
  duur: number;
  peRelevant: boolean;
  leerdoelId: Id | null;
  bewijsDocument: string | null;
  /** Nummer van het bewijs dat V&V University uitgeeft; null bij een externe upload of een item zonder bewijs (LO-17). */
  certificaatnummer: string | null;
  /** Resultaat van de kennistoets in procenten, als het item een toets heeft (LO-20). */
  score: number | null;
}

export type Studiestatus =
  | 'aangevraagd'
  | 'goedgekeurd'
  | 'overeenkomst getekend'
  | 'actief'
  | 'afgerond'
  | 'gepauzeerd'
  | 'gestopt';

export interface Studie extends Stempel {
  persoonId: Id;
  instelling: string;
  opleiding: string;
  niveau: string;
  start: string;
  verwachtEind: string;
  contractpartij: 'werkgever' | 'medewerker';
  verplichtVoorFunctie: boolean;
  studiekostenbeding: boolean;
  kostenPerJaar: number;
  status: Studiestatus;
  laatsteUpdate: string | null;
  /** Het leerdoel waar deze studie voor meetelt (SM-04). */
  leerdoelId: Id | null;
  /** De studieovereenkomst is getekend als beide data zijn gevuld (SM-02). */
  getekendDoorMedewerker: string | null;
  getekendDoorWerkgever: string | null;
}

export interface Studievak extends Stempel {
  studieId: Id;
  naam: string;
  studiepunten: number;
  periode: string;
  status: 'gepland' | 'bezig' | 'behaald' | 'niet behaald';
  /** 1 = eerste kans, 2 = herkansing 1, enzovoort. */
  poging: number;
  resultaat: string | null;
}

export interface Studiedocument extends Stempel {
  studieId: Id;
  type: 'overeenkomst' | 'curriculum' | 'voortgang' | 'diploma';
  bestand: string;
  datum: string;
  gevalideerdDoor: Id | null;
}

export interface Factuur extends Stempel {
  studieId: Id;
  /** Een factuur komt van de instelling; een declaratie dient de medewerker zelf in (SM-11). */
  soort: 'factuur' | 'declaratie';
  /** Factuurdatum; de terugbetaling bij uitdienst rekent vanaf deze datum (SM-03). */
  datum: string;
  bedrag: number;
  periode: string;
  status: 'ontvangen' | 'aangehouden' | 'vrijgegeven' | 'betaald';
  override: boolean;
  overrideReden: string | null;
}

export interface Auditlog {
  id: Id;
  actorId: Id;
  actie: string;
  entiteit: string;
  entiteitId: Id;
  oudeWaarde: string | null;
  nieuweWaarde: string | null;
  tijdstip: string;
}

/** Alle dummydata samen: de "database" van de mock-up. */
export interface Db {
  personen: Persoon[];
  identiteiten: Identiteit[];
  functies: Functie[];
  competenties: Competentie[];
  rolbezettingen: Rolbezetting[];
  groepen: Groep[];
  cycli: Cyclus[];
  leerdoelen: Leerdoel[];
  feedbackverzoeken: Feedbackverzoek[];
  gesprekken: Gesprek[];
  zelfreflecties: Zelfreflectie[];
  catalogus: Catalogusitem[];
  leerlijnstappen: Leerlijnstap[];
  interesses: Interesse[];
  sessies: Sessie[];
  inschrijvingen: Inschrijving[];
  evaluaties: Evaluatie[];
  toewijzingen: Toewijzing[];
  toewijzingsregels: Toewijzingsregel[];
  leerrecords: Leerrecord[];
  studies: Studie[];
  studievakken: Studievak[];
  studiedocumenten: Studiedocument[];
  facturen: Factuur[];
  aanvragen: Aanvraag[];
  notificaties: Notificatie[];
  voorkeuren: Voorkeuren[];
  correctieverzoeken: Correctieverzoek[];
  loopbaanprofielen: Loopbaanprofiel[];
  auditlog: Auditlog[];
  instellingen: Instellingen;
}

/** Termijnen en drempels uit B10; voorstellen uit het ontwerp. */
export interface Instellingen {
  interesseDrempel: number;
  studieActueelMaanden: number;
  herinneringDagen: number[];
  aantalFeedbackgevers: number;
  minimaleGroepsgrootte: number;
  /** Cyclus die HR per jaar instelt: uiterste datum per fase (PC-01). */
  cyclusJaar: number;
  cyclusTermijnen: Record<Cyclusfase, string>;
  cyclusregels: Cyclusregels;
  /** Afwijkende regels voor een groep; de eerste groep waar iemand in zit, telt (PC-01). */
  cyclusuitzonderingen: Cyclusuitzondering[];
  studie: Studieregels;
  /** Kosteloos afmelden kan tot zoveel dagen voor een sessie; daarna wordt de prijs doorbelast (LO-14). */
  annuleringDagen: number;
}

export interface Cyclusuitzondering {
  id: Id;
  groepId: Id;
  /** Aantal verplichte mentorgesprekken; nooit meer dan er voor iedereen zijn ingesteld. */
  mentorgesprekken: number;
  zelfreflectieVerplicht: boolean;
  feedbackVerplicht: boolean;
  aantalFeedbackgevers: number;
}

/** Studiekosten: de regeling voor terugbetaling en de budgetten. De bedragen zijn een voorstel. */
export interface Studieregels {
  /** Glijdende schaal: na zoveel maanden hoeft een factuur niet meer te worden terugbetaald (SM-03). */
  terugbetaalMaanden: number;
  /** Jaarbudget voor studies per discipline (SM-14). */
  budgetPerDiscipline: Record<string, number>;
}

/** Wat in de cyclus verplicht is. HR stelt dit in; het platform waarschuwt en signaleert, maar houdt geen gesprek tegen. */
export interface Cyclusregels {
  /** Uiterste datum per tussentijds mentorgesprek, in het cyclusjaar. Een lege lijst betekent: geen verplichte mentorgesprekken. */
  mentorgesprekken: string[];
  zelfreflectieVerplicht: boolean;
  feedbackVerplicht: boolean;
  /** De medewerker bevestigt het verslag dat de mentor of leidinggevende vastlegt. */
  verslagBevestigen: boolean;
  /** Zelfreflectie en feedbackverzoeken zijn zoveel dagen vóór de termijn van het gesprek klaar. */
  voorbereidingDagen: number;
  /** Signaal als een akkoord doel zoveel dagen na de doelentermijn nog geen leeractiviteit heeft (PC-08). */
  doelZonderActiviteitDagen: number;
}
