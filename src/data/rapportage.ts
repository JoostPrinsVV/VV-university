// Geaggregeerde dummycijfers op organisatieniveau voor B01 en B08.
// De persoonsrecords in de mock-up zijn te klein in aantal voor zinvolle
// aggregaties (RR-02: geen groepen kleiner dan vijf), daarom staan deze cijfers los.

export const gebruik = {
  medewerkers: 1840,
  actiefDag: 312,
  actiefWeek: 968,
  actiefMaand: 1417,
  starts: 9659,
  afrondingen: 7297,
  zelfGestartPct: 24,
  perDiscipline: [
    { naam: 'Accountancy', actief: 612, totaal: 780 },
    { naam: 'Audit', actief: 318, totaal: 390 },
    { naam: 'Belastingadvies', actief: 201, totaal: 290 },
    { naam: 'Diensten', actief: 214, totaal: 260 },
    { naam: 'Overig', actief: 72, totaal: 120 },
  ],
};

export const compliance = [
  { item: 'Wwft-basis', compliant: 1602, teLaat: 96, binnenkort: 142 },
  { item: 'Security awareness', compliant: 1731, teLaat: 61, binnenkort: 48 },
  { item: 'AVG-basis', compliant: 1768, teLaat: 37, binnenkort: 35 },
  { item: 'Onafhankelijkheid jaarbevestiging', compliant: 1214, teLaat: 0, binnenkort: 626 },
];

export const cyclusfasen = [
  { fase: 'Startgesprek gepland of gehouden', aantal: 1512 },
  { fase: 'Doelen opgesteld', aantal: 1104 },
  { fase: 'Doelen akkoord', aantal: 688 },
  { fase: 'Nog niet gestart', aantal: 328 },
];

/** Gekozen competenties in leerdoelen 2027, per discipline (RP-04). null = groep kleiner dan vijf. */
export const leerbehoefte: { competentie: string; aanbod: number; perDiscipline: Record<string, number | null> }[] = [
  { competentie: 'Data-analyse', aanbod: 5, perDiscipline: { Accountancy: 214, Audit: 131, Belastingadvies: 38, Diensten: 22 } },
  { competentie: 'Communicatie', aanbod: 4, perDiscipline: { Accountancy: 187, Audit: 92, Belastingadvies: 71, Diensten: 64 } },
  { competentie: 'Klantgerichtheid', aanbod: 2, perDiscipline: { Accountancy: 166, Audit: 41, Belastingadvies: 83, Diensten: 35 } },
  { competentie: 'Vaktechniek', aanbod: 7, perDiscipline: { Accountancy: 143, Audit: 118, Belastingadvies: 96, Diensten: null } },
  { competentie: 'Coachen', aanbod: 2, perDiscipline: { Accountancy: 58, Audit: 37, Belastingadvies: 19, Diensten: 12 } },
  { competentie: 'Presenteren', aanbod: 1, perDiscipline: { Accountancy: 49, Audit: 44, Belastingadvies: 21, Diensten: null } },
  { competentie: 'Professioneel-kritische houding', aanbod: 3, perDiscipline: { Accountancy: 31, Audit: 87, Belastingadvies: null, Diensten: null } },
];

export const events = {
  ingepland: 46,
  uitgevoerd: 38,
  geannuleerd: 3,
  bezettingPct: 81,
  aanwezigheidPct: 92,
  evaluatiescore: 4.2,
  afmeldingen: [
    { reden: 'Klantafspraak', aantal: 41, kosten: 6150 },
    { reden: 'Ziek', aantal: 27, kosten: 0 },
    { reden: 'Werkdruk', aantal: 19, kosten: 2850 },
    { reden: 'Geen reden opgegeven', aantal: 8, kosten: 1200 },
  ],
};

export const studiecijfers = {
  lopend: 164,
  nietActueel: 23,
  achterstand: 17,
  herkansing3: 6,
  aangehoudenFacturen: 11,
  budget: 890000,
  besteed: 742000,
};

export const kosten = [
  { post: 'Content en licenties', bedrag: 96000, toelichting: 'Bibliotheek en DOI-module (indicatie)' },
  { post: 'Interne trainingen en events', bedrag: 184000, toelichting: 'Docenten, locaties, catering' },
  { post: 'Externe opleidingen', bedrag: 742000, toelichting: 'Studies en losse opleidingen' },
];

/** Status van koppelingen voor B10 (TO-01 t/m TO-08). */
export const integraties = [
  { id: 'TO-01', systeem: 'Entra ID', richting: 'In', status: 'goed', laatste: '2026-12-07T06:00:00', melding: 'Aanmelden en groepen actueel' },
  { id: 'TO-02', systeem: 'AFAS Profit', richting: 'In en uit', status: 'goed', laatste: '2026-12-07T05:30:00', melding: '3 mutaties verwerkt: 1 contract, 2 functiewijzigingen' },
  { id: 'TO-03', systeem: 'Outlook', richting: 'Uit', status: 'goed', laatste: '2026-12-07T08:12:00', melding: '14 uitnodigingen verstuurd' },
  { id: 'TO-04', systeem: 'Teams', richting: 'Uit', status: 'goed', laatste: '2026-12-07T08:12:00', melding: 'Meldingen afgeleverd' },
  { id: 'TO-05', systeem: 'Studytube', richting: 'In', status: 'let-op', laatste: '2026-12-05T02:00:00', melding: 'Laatste import ouder dan 48 uur' },
  { id: 'TO-06', systeem: 'Power BI', richting: 'Uit', status: 'goed', laatste: '2026-12-07T04:00:00', melding: 'Vernieuwing geslaagd' },
  { id: 'TO-07', systeem: 'Onderwijsinstellingen', richting: 'In', status: 'info', laatste: '2026-12-04T10:20:00', melding: '1 PDF wacht op controle door HR' },
  { id: 'TO-08', systeem: 'Azure OpenAI', richting: 'Intern', status: 'neutraal', laatste: '', melding: 'Niet gekoppeld in de mock-up' },
] as const;

/** Effect van leren (RP-07): doelrealisatie en evaluatie, geaggregeerd. */
export const effect = {
  doelenAfgerondPct: 68,
  doelenMetActiviteitPct: 84,
  evaluatieGemiddeld: 4.2,
  perLeerlijn: [
    { leerlijn: 'Startende assistent Audit', deelnemers: 64, met: 78, zonder: 61 },
    { leerlijn: 'Onboarding V&V', deelnemers: 212, met: 74, zonder: 63 },
    { leerlijn: 'Leidinggeven bij V&V', deelnemers: 48, met: 81, zonder: 66 },
  ],
  topItems: [
    { item: 'Controleaanpak in de praktijk', score: 4.6, deelnemers: 96 },
    { item: 'Communicatie en presenteren', score: 4.5, deelnemers: 142 },
    { item: 'Data-analyse in de controle', score: 4.3, deelnemers: 187 },
    { item: 'Feedback geven en ontvangen', score: 4.1, deelnemers: 233 },
    { item: 'Wwft-basis', score: 3.6, deelnemers: 1602 },
  ],
};
