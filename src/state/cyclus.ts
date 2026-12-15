// De stappen in de cyclus (PC-01 t/m PC-08). Eén bron voor de takenlijst van de medewerker,
// de signalen voor mentor en leidinggevende en het doorschuiven van de fase.
// Het platform waarschuwt en signaleert; het houdt geen gesprek tegen.
import type { Cyclus, Cyclusfase, Cyclusregels, Db, Feedbackronde, Gesprek, Gesprekstype, Id, Reflectiemoment } from '../data';
import { dagenTot, fmtDatum, plusDagen } from '../lib/datum';
import { groepsleden } from './selectors';

export const GESPREKSNAAM: Record<Gesprekstype, string> = {
  start: 'Startgesprek',
  mentor: 'Mentorgesprek',
  voortgang: 'Voortgangsgesprek',
  eind: 'Evaluatiegesprek',
  studievoortgang: 'Studievoortgangsgesprek',
};

export const RONDENAAM: Record<Feedbackronde, string> = { tussentijds: 'Tussentijdse feedback', eind: 'Eindfeedback' };

export const GESPREKKEN_PAD = '/ontwikkeling/gesprekken';
export const REFLECTIE_PAD = '/ontwikkeling/reflectie';
export const FEEDBACK_PAD = '/ontwikkeling/feedback';

const VOLGORDE: Cyclusfase[] = ['start', 'doelen', 'feedback', 'voortgang', 'eind', 'afgerond'];
/** Een stap komt in beeld als de termijn binnen dit aantal dagen valt. */
const VENSTER_DAGEN = 60;

export type Stapstatus = 'klaar' | 'open' | 'te laat' | 'later';

export interface Cyclusstap {
  id: string;
  cyclusId: Id;
  jaar: number;
  fase: Cyclusfase;
  soort: 'gesprek' | 'doelen' | 'feedback' | 'reflectie' | 'beoordeling';
  /** Alleen bij een gesprek. */
  gesprekstype?: Gesprekstype;
  gepland?: boolean;
  label: string;
  termijn: string;
  /** Volgens de cyclusregels van HR; een stap die niet verplicht is, geeft geen taak en geen signaal. */
  verplicht: boolean;
  status: Stapstatus;
  /** Waar de stap nu staat, in één regel. */
  detail: string;
  /** Wat de medewerker nu kan doen; null als de stap op iemand anders wacht of klaar is. */
  actie: { tekst: string; knop: string; pad: string } | null;
  /** Wat mentor en leidinggevende in het teamoverzicht zien. */
  signalen: string[];
}

const verschuifJaar = (iso: string, jaren: number): string => `${Number(iso.slice(0, 4)) + jaren}${iso.slice(4)}`;

/** HR stelt de termijnen in voor het cyclusjaar; een eerdere of latere cyclus schuift een jaar mee. */
export function termijnVan(db: Db, cyclus: Cyclus, fase: Cyclusfase): string {
  return verschuifJaar(db.instellingen.cyclusTermijnen[fase], cyclus.jaar - db.instellingen.cyclusJaar);
}

/** Een cyclus loopt vanaf het moment dat het startgesprek in beeld komt. HR kan een volgend jaar eerder klaarzetten. */
export const isGestart = (db: Db, cyclus: Cyclus): boolean => dagenTot(termijnVan(db, cyclus, 'start')) <= VENSTER_DAGEN;

/** Het jaar van de cyclus die nu loopt. Is het ingestelde jaar alleen klaargezet, dan loopt het jaar ervoor nog. */
export const lopendJaar = (db: Db): number =>
  dagenTot(db.instellingen.cyclusTermijnen.start) <= VENSTER_DAGEN ? db.instellingen.cyclusJaar : db.instellingen.cyclusJaar - 1;

/** De cyclus waar de medewerker nu in zit: de nieuwste die loopt. */
export function actieveCyclus(db: Db, persoonId: Id): Cyclus | undefined {
  const cycli = db.cycli.filter((c) => c.persoonId === persoonId).sort((a, b) => b.jaar - a.jaar);
  return cycli.find((c) => isGestart(db, c)) ?? cycli[cycli.length - 1];
}

/** Cycli die lopen en nog niet zijn afgesloten, de oudste eerst. */
export const openCycli = (db: Db, persoonId: Id): Cyclus[] =>
  db.cycli.filter((c) => c.persoonId === persoonId && c.fase !== 'afgerond' && isGestart(db, c)).sort((a, b) => a.jaar - b.jaar);

/** Na de uitkomst van het evaluatiegesprek ligt een doel vast. */
export const isAfgesloten = (doel: { status: string }): boolean => doel.status === 'afgerond' || doel.status === 'niet behaald';

/** Wie later instroomt, krijgt een eigen termijn voor het startgesprek en de doelen. */
const INSTROOM_START_DAGEN = 30;
const INSTROOM_DOELEN_DAGEN = 60;

/** Zonder mentor en leidinggevende in het platform legt de medewerker het verslag zelf vast. */
export const zonderBegeleider = (cyclus: Cyclus): boolean => !cyclus.mentorId && !cyclus.leidinggevendeId;

export const verslagBevestigd = (db: Db, gesprek: Gesprek): boolean =>
  !!gesprek.verslag && (!!gesprek.bevestigdOp || !db.instellingen.cyclusregels.verslagBevestigen);

export interface PersoonlijkeRegels extends Cyclusregels {
  aantalFeedbackgevers: number;
  /** Naam van de groep waarvoor een uitzondering geldt; null als de regels voor iedereen gelden. */
  uitzondering: string | null;
}

/**
 * De cyclusregels voor één medewerker (PC-01). Zit iemand in een groep met een uitzondering, dan gelden die regels;
 * bij meer groepen telt de eerste uit de lijst van HR.
 */
export function regelsVoor(db: Db, persoonId: Id): PersoonlijkeRegels {
  const basis = db.instellingen.cyclusregels;
  const uitzondering = db.instellingen.cyclusuitzonderingen.find((u) => groepsleden(db, u.groepId).some((p) => p.id === persoonId));
  if (!uitzondering) return { ...basis, aantalFeedbackgevers: db.instellingen.aantalFeedbackgevers, uitzondering: null };
  return {
    ...basis,
    mentorgesprekken: [...basis.mentorgesprekken].sort().slice(0, uitzondering.mentorgesprekken),
    zelfreflectieVerplicht: uitzondering.zelfreflectieVerplicht,
    feedbackVerplicht: uitzondering.feedbackVerplicht,
    aantalFeedbackgevers: uitzondering.aantalFeedbackgevers,
    uitzondering: db.groepen.find((g) => g.id === uitzondering.groepId)?.naam ?? 'een groep',
  };
}

export function cyclusstappen(db: Db, cyclus: Cyclus): Cyclusstap[] {
  const regels = regelsVoor(db, cyclus.persoonId);
  const gesprekken = db.gesprekken.filter((g) => g.cyclusId === cyclus.id);
  const stappen: Cyclusstap[] = [];

  /** Een stap die al loopt (een gehouden gesprek, een doel in de maak) blijft in beeld, ook als de termijn nog ver weg is. */
  const statusVan = (klaar: boolean, termijn: string, looptAl: boolean): Stapstatus =>
    klaar ? 'klaar' : dagenTot(termijn) < 0 ? 'te laat' : !looptAl && dagenTot(termijn) > VENSTER_DAGEN ? 'later' : 'open';

  // Instroom tijdens het jaar: wat vóór de eigen startdatum had moeten gebeuren, vervalt.
  const vanaf = cyclus.startdatum;
  const eigenTermijn = (termijn: string, dagenNaStart: number): string =>
    vanaf && plusDagen(vanaf, dagenNaStart) > termijn ? plusDagen(vanaf, dagenNaStart) : termijn;

  const voeg = (stap: Omit<Cyclusstap, 'cyclusId' | 'jaar'>) => {
    if (vanaf && stap.termijn < vanaf) return;
    // Wat klaar is of later komt, vraagt nu niets.
    const stil = stap.status === 'klaar' || stap.status === 'later';
    stappen.push({ ...stap, cyclusId: cyclus.id, jaar: cyclus.jaar, actie: stil ? null : stap.actie, signalen: stil || !stap.verplicht ? [] : stap.signalen });
  };

  const gesprekstap = (id: string, fase: Cyclusfase, type: Gesprekstype, label: string, termijn: string, gesprek: Gesprek | undefined, verplicht = true) => {
    const naam = label.toLowerCase();
    const klaar = !!gesprek && verslagBevestigd(db, gesprek);
    let detail = 'Nog niet gepland';
    let actie: Cyclusstap['actie'] = { tekst: `Plan je ${naam}`, knop: 'Plan het gesprek', pad: GESPREKKEN_PAD };
    let signalen = [`${label} niet gepland`];
    if (klaar) {
      detail = `Gehouden op ${fmtDatum(gesprek.datum)}, verslag ${regels.verslagBevestigen ? 'bevestigd' : 'vastgelegd'}`;
    } else if (gesprek?.verslag) {
      detail = 'Verslag vastgelegd, nog niet bevestigd';
      actie = { tekst: `Lees en bevestig het verslag van je ${naam}`, knop: 'Lees het verslag', pad: GESPREKKEN_PAD };
      signalen = [`Verslag ${naam} nog niet bevestigd`];
    } else if (gesprek?.datum && dagenTot(gesprek.datum) >= 0) {
      detail = `Gepland op ${fmtDatum(gesprek.datum)}`;
      actie = null;
      signalen = [];
    } else if (gesprek?.datum) {
      detail = `Gehouden op ${fmtDatum(gesprek.datum)}, verslag nog niet vastgelegd`;
      actie = zonderBegeleider(cyclus) ? { tekst: `Leg het verslag van je ${naam} vast`, knop: 'Leg het verslag vast', pad: GESPREKKEN_PAD } : null;
      signalen = [`Verslag ${naam} nog vastleggen`];
    }
    voeg({ id, fase, soort: 'gesprek', gesprekstype: type, gepland: !!gesprek?.datum, label, termijn, verplicht, status: statusVan(klaar, termijn, !!gesprek && (!!gesprek.verslag || (!!gesprek.datum && dagenTot(gesprek.datum) < 0))), detail, actie, signalen });
  };

  /** Het gesprek met een verslag telt; anders het gesprek dat gepland staat. */
  const gesprekVan = (type: Gesprekstype): Gesprek | undefined => {
    const lijst = gesprekken.filter((g) => g.type === type);
    return lijst.find((g) => g.verslag) ?? lijst[0];
  };

  const feedbackstap = (ronde: Feedbackronde, fase: Cyclusfase, termijn: string) => {
    const verzoeken = db.feedbackverzoeken.filter((f) => f.cyclusId === cyclus.id && f.aanvragerId === cyclus.persoonId && f.ronde === ronde);
    const minimum = regels.aantalFeedbackgevers;
    const ontvangen = verzoeken.filter((f) => f.status === 'beantwoord').length;
    const tekort = Math.max(0, minimum - verzoeken.length);
    const naam = RONDENAAM[ronde];
    voeg({
      id: `feedback-${ronde}`, fase, soort: 'feedback', label: naam, termijn, verplicht: regels.feedbackVerplicht,
      status: statusVan(tekort === 0, termijn, false),
      detail: `${verzoeken.length} van ${minimum} gevraagd, ${ontvangen} ontvangen`,
      actie: tekort
        ? { tekst: `Vraag ${naam.toLowerCase()} aan ${verzoeken.length ? 'nog ' : ''}${tekort} ${tekort === 1 ? 'collega' : 'collega’s'}`, knop: 'Vraag feedback', pad: `${FEEDBACK_PAD}?vraag=${cyclus.id}.${ronde}` }
        : null,
      signalen: tekort ? [`${naam}: ${verzoeken.length} van ${minimum} gevraagd`] : [],
    });
  };

  const reflectiestap = (moment: Reflectiemoment, fase: Cyclusfase, termijn: string) => {
    const reflectie = db.zelfreflecties.find((z) => z.cyclusId === cyclus.id && z.moment === moment);
    const gesprek = GESPREKSNAAM[moment].toLowerCase();
    const ingediend = !!reflectie?.ingediendOp;
    voeg({
      id: `reflectie-${moment}`, fase, soort: 'reflectie', label: `Zelfreflectie voor het ${gesprek}`, termijn, verplicht: regels.zelfreflectieVerplicht,
      status: statusVan(ingediend, termijn, false),
      detail: ingediend ? `Ingediend op ${fmtDatum(reflectie.ingediendOp)}` : reflectie ? 'Concept bewaard, nog niet ingediend' : 'Nog niet ingevuld',
      actie: ingediend
        ? null
        : { tekst: reflectie ? `Maak je zelfreflectie voor het ${gesprek} af` : `Vul je zelfreflectie in voor het ${gesprek}`, knop: reflectie ? 'Ga verder' : 'Vul je reflectie in', pad: REFLECTIE_PAD },
      signalen: ingediend ? [] : [`Zelfreflectie voor het ${gesprek} nog niet ingediend`],
    });
  };

  // 1. Startgesprek.
  gesprekstap('start', 'start', 'start', GESPREKSNAAM.start, eigenTermijn(termijnVan(db, cyclus, 'start'), INSTROOM_START_DAGEN), gesprekVan('start'));

  // 2. Doelen: opgesteld door de medewerker, akkoord van de leidinggevende.
  const doelen = db.leerdoelen.filter((d) => d.cyclusId === cyclus.id);
  const concept = doelen.filter((d) => d.status === 'concept');
  const terAkkoord = doelen.filter((d) => d.status === 'ter akkoord');
  const afgesloten = doelen.filter(isAfgesloten);
  const akkoord = doelen.length - concept.length - terAkkoord.length;
  const startGepland = gesprekken.some((g) => g.type === 'start' && g.datum);
  const doelentermijn = eigenTermijn(termijnVan(db, cyclus, 'doelen'), INSTROOM_DOELEN_DAGEN);
  voeg({
    id: 'doelen', fase: 'doelen', soort: 'doelen', label: 'Leerdoelen opgesteld en akkoord', termijn: doelentermijn, verplicht: true,
    status: statusVan(doelen.length > 0 && akkoord === doelen.length, doelentermijn, doelen.length > 0),
    detail: doelen.length
      ? [akkoord && `${akkoord} akkoord`, terAkkoord.length && `${terAkkoord.length} wacht op akkoord`, concept.length && `${concept.length} in concept`].filter(Boolean).join(', ')
      : 'Nog geen doelen opgesteld',
    actie: concept.length
      ? { tekst: `Maak je doel concreet en stuur het ter akkoord: ${concept[0].titel}`, knop: 'Open je doel', pad: `/ontwikkeling/doel/${concept[0].id}` }
      : !doelen.length && startGepland
        ? { tekst: 'Stel je leerdoelen op', knop: 'Voeg een doel toe', pad: '/ontwikkeling/doel/nieuw' }
        : null,
    signalen: [
      ...(!doelen.length && startGepland ? ['Doelen nog niet opgesteld'] : []),
      ...(terAkkoord.length ? ['Akkoord op doel open'] : []),
      ...(concept.length ? ['Doel nog in concept'] : []),
    ],
  });

  // Mentorgesprekken: het aantal en de momenten stelt HR in. Alleen voor wie een mentor heeft.
  const voortgangstermijn = termijnVan(db, cyclus, 'voortgang');
  const eindtermijn = termijnVan(db, cyclus, 'eind');
  const mentortermijnen = cyclus.mentorId ? regels.mentorgesprekken.map((d) => verschuifJaar(d, cyclus.jaar - db.instellingen.cyclusJaar)).sort() : [];
  const mentorgesprekken = gesprekken.filter((g) => g.type === 'mentor').sort((a, b) => (a.datum ?? '9').localeCompare(b.datum ?? '9'));
  const mentorstappen = (vroeg: boolean) =>
    mentortermijnen.forEach((termijn, i) => {
      if ((termijn <= voortgangstermijn) !== vroeg) return;
      const label = mentortermijnen.length > 1 ? `Mentorgesprek ${i + 1}` : 'Mentorgesprek';
      gesprekstap(`mentor-${i + 1}`, vroeg ? 'feedback' : 'eind', 'mentor', label, termijn, mentorgesprekken[i]);
    });

  // 3. Eerste helft van het jaar: mentorgesprek, tussentijdse feedback, zelfreflectie en voortgangsgesprek.
  mentorstappen(true);
  feedbackstap('tussentijds', 'feedback', termijnVan(db, cyclus, 'feedback'));
  reflectiestap('voortgang', 'voortgang', plusDagen(voortgangstermijn, -regels.voorbereidingDagen));
  gesprekstap('voortgang', 'voortgang', 'voortgang', GESPREKSNAAM.voortgang, voortgangstermijn, gesprekVan('voortgang'));

  // 4. Tweede helft: mentorgesprek, eindfeedback, zelfreflectie en evaluatiegesprek.
  mentorstappen(false);
  feedbackstap('eind', 'eind', plusDagen(eindtermijn, -regels.voorbereidingDagen));
  reflectiestap('eind', 'eind', plusDagen(eindtermijn, -regels.voorbereidingDagen));
  gesprekstap('eind', 'eind', 'eind', GESPREKSNAAM.eind, eindtermijn, gesprekVan('eind'));

  // 5. Na het evaluatiegesprek legt de leidinggevende per doel de uitkomst vast: behaald of niet behaald.
  const eindgesprek = gesprekVan('eind');
  const eindKlaar = stappen[stappen.length - 1].status === 'klaar';
  const gehouden = !!eindgesprek && (!!eindgesprek.verslag || (!!eindgesprek.datum && dagenTot(eindgesprek.datum) < 0));
  const open = doelen.length - afgesloten.length;
  voeg({
    id: 'uitkomst', fase: 'eind', soort: 'doelen', label: 'Uitkomst per leerdoel', termijn: eindtermijn, verplicht: true,
    status: statusVan(open === 0, eindtermijn, gehouden),
    detail: !doelen.length ? 'Geen doelen in deze cyclus' : open ? `${afgesloten.length} van ${doelen.length} vastgelegd` : `${afgesloten.filter((d) => d.status === 'afgerond').length} van ${doelen.length} behaald`,
    actie: null,
    signalen: gehouden ? ['Uitkomst per leerdoel nog vastleggen'] : [],
  });

  // 6. De beoordeling zelf blijft in AFAS (PC-07).
  const sluittermijn = termijnVan(db, cyclus, 'afgerond');
  voeg({
    id: 'beoordeling', fase: 'eind', soort: 'beoordeling', label: 'Beoordeling in AFAS', termijn: sluittermijn, verplicht: true,
    status: statusVan(cyclus.beoordelingAfgerond, sluittermijn, eindKlaar),
    detail: cyclus.beoordelingAfgerond ? 'Afgerond in AFAS' : 'Nog niet afgerond in AFAS',
    actie: null,
    signalen: eindKlaar ? ['Beoordeling in AFAS nog niet afgerond'] : [],
  });

  return stappen;
}

const vraagtAandacht = (stap: Cyclusstap): boolean => stap.verplicht && (stap.status === 'open' || stap.status === 'te laat');

/** Verplichte stappen waar de medewerker nu zelf iets voor moet doen, op termijn gesorteerd. */
export function cyclustaken(db: Db, persoonId: Id): Cyclusstap[] {
  return openCycli(db, persoonId)
    .flatMap((c) => cyclusstappen(db, c))
    .filter((s) => vraagtAandacht(s) && s.actie)
    .sort((a, b) => a.termijn.localeCompare(b.termijn));
}

/** Signalen uit de cyclus voor mentor en leidinggevende (PC-08). */
export function cyclussignalen(db: Db, persoonId: Id): string[] {
  const cycli = openCycli(db, persoonId);
  const laatste = cycli[cycli.length - 1];
  const signalen: string[] = [];
  for (const cyclus of cycli) {
    const voor = cyclus === laatste ? '' : `${cyclus.jaar}: `;
    for (const stap of cyclusstappen(db, cyclus)) {
      for (const signaal of stap.signalen) signalen.push(`${voor}${signaal}${stap.status === 'te laat' ? ' (te laat)' : ''}`);
    }
    // Een akkoord doel waar na de ingestelde periode nog geen leeractiviteit op staat.
    const sinds = -dagenTot(termijnVan(db, cyclus, 'doelen'));
    if (sinds > db.instellingen.cyclusregels.doelZonderActiviteitDagen) {
      const stil = db.leerdoelen.filter((d) => d.cyclusId === cyclus.id && d.status === 'akkoord' && !db.leerrecords.some((r) => r.leerdoelId === d.id));
      if (stil.length) signalen.push(`${voor}${stil.length === 1 ? 'Doel' : `${stil.length} doelen`} zonder leeractiviteit`);
    }
  }
  return signalen;
}

/** Schuift de fase door zodra alle verplichte stappen van de huidige fase klaar zijn. Een fase gaat nooit terug. */
export function werkFasenBij(db: Db): void {
  for (const cyclus of db.cycli) {
    if (cyclus.fase === 'afgerond') continue;
    const stappen = cyclusstappen(db, cyclus);
    let i = VOLGORDE.indexOf(cyclus.fase);
    while (i < VOLGORDE.length - 1 && stappen.filter((s) => s.fase === VOLGORDE[i] && s.verplicht).every((s) => s.status === 'klaar')) i++;
    cyclus.fase = VOLGORDE[i];
  }
}

/** Per stap hoeveel cycli van een jaar klaar, open of te laat zijn; voor het geaggregeerde overzicht van HR. */
export function stappentelling(db: Db, jaar: number): { label: string; klaar: number; open: number; teLaat: number; later: number }[] {
  const telling = new Map<string, { label: string; klaar: number; open: number; teLaat: number; later: number }>();
  for (const cyclus of db.cycli.filter((c) => c.jaar === jaar)) {
    for (const stap of cyclusstappen(db, cyclus)) {
      if (!stap.verplicht) continue;
      const rij = telling.get(stap.id) ?? { label: stap.label, klaar: 0, open: 0, teLaat: 0, later: 0 };
      rij[stap.status === 'te laat' ? 'teLaat' : stap.status]++;
      telling.set(stap.id, rij);
    }
  }
  return [...telling.values()];
}
