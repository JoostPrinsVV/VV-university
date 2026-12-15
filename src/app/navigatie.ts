import type { DemoRol } from '../state/store';

export interface Menuitem {
  id: string;
  label: string;
  pad: string;
  rollen: DemoRol[];
  sub?: boolean;
}

export interface Menugroep {
  titel: string;
  items: Menuitem[];
}

const INTERN: DemoRol[] = ['medewerker', 'mentor', 'leidinggevende', 'vestigingsleider', 'disciplineverantwoordelijke', 'hrLo', 'functioneelBeheerder', 'secretariaat', 'directie'];
const TEAM: DemoRol[] = ['mentor', 'leidinggevende'];
/** Organisatiebreed beheer. */
const BEHEER: DemoRol[] = ['hrLo'];
/** Aanbod beheren binnen de eigen scope: organisatie, discipline of vestiging. */
const AANBOD: DemoRol[] = ['hrLo', 'disciplineverantwoordelijke', 'vestigingsleider'];
/** Inrichting zonder ontwikkelaar: catalogus, regels, rollen en instellingen. */
const INRICHTING: DemoRol[] = ['hrLo', 'functioneelBeheerder'];
const CIJFERS: DemoRol[] = [...AANBOD, 'functioneelBeheerder', 'directie'];

/** Navigatiestructuur volgens het schermoverzicht; welke items je ziet hangt af van je rol. */
export const MENU: Menugroep[] = [
  {
    titel: 'Mijn University',
    items: [
      { id: 'S01', label: 'Start', pad: '/start', rollen: INTERN },
      { id: 'S02', label: 'Mijn ontwikkeling', pad: '/ontwikkeling', rollen: INTERN },
      { id: 'S19', label: 'Functie en loopbaan', pad: '/ontwikkeling/loopbaan', rollen: INTERN, sub: true },
      { id: 'S04', label: 'Feedback', pad: '/ontwikkeling/feedback', rollen: INTERN, sub: true },
      { id: 'S20', label: 'Zelfreflectie', pad: '/ontwikkeling/reflectie', rollen: INTERN, sub: true },
      { id: 'S05', label: 'Gesprekken', pad: '/ontwikkeling/gesprekken', rollen: INTERN, sub: true },
      { id: 'S06', label: 'Ontdekken', pad: '/ontdekken', rollen: INTERN },
      { id: 'S09', label: 'Agenda', pad: '/agenda', rollen: INTERN },
      { id: 'S11', label: 'Mijn leerdossier en PE', pad: '/leerdossier', rollen: INTERN },
      { id: 'S12', label: 'Mijn studies', pad: '/studies', rollen: INTERN },
    ],
  },
  {
    titel: 'Mijn team',
    items: [
      { id: 'S14', label: 'Teamoverzicht', pad: '/team', rollen: TEAM },
      { id: 'S16', label: 'Toewijzen', pad: '/toewijzen', rollen: [...TEAM, ...AANBOD] },
    ],
  },
  {
    titel: 'Beheer',
    items: [
      { id: 'B01', label: 'Dashboard', pad: '/beheer', rollen: [...AANBOD, 'directie'] },
      { id: 'B02', label: 'Catalogus', pad: '/beheer/catalogus', rollen: [...AANBOD, 'functioneelBeheerder'] },
      { id: 'B03', label: 'Events en sessies', pad: '/beheer/events', rollen: [...AANBOD, 'functioneelBeheerder', 'secretariaat'] },
      { id: 'B09', label: 'Interesselijsten', pad: '/beheer/interesselijsten', rollen: AANBOD },
      { id: 'B04', label: 'Toewijzingsregels', pad: '/beheer/toewijzingsregels', rollen: INRICHTING },
      { id: 'B05', label: 'Rollen en groepen', pad: '/beheer/rollen-en-groepen', rollen: INRICHTING },
      { id: 'B12', label: 'Functies en competenties', pad: '/beheer/functies', rollen: BEHEER },
      { id: 'B13', label: 'Cyclus en mentoren', pad: '/beheer/cyclus', rollen: BEHEER },
      { id: 'B06', label: 'Onboarding', pad: '/beheer/onboarding', rollen: BEHEER },
      { id: 'B07', label: 'Studies en facturen', pad: '/beheer/studies', rollen: BEHEER },
      { id: 'B11', label: 'Bewijzen', pad: '/beheer/bewijzen', rollen: BEHEER },
      { id: 'B08', label: 'Rapportages', pad: '/beheer/rapportages', rollen: CIJFERS },
      { id: 'B10', label: 'Instellingen en integraties', pad: '/beheer/instellingen', rollen: INRICHTING },
    ],
  },
  {
    titel: 'Extern',
    items: [
      { id: 'E01', label: 'Mijn sessie', pad: '/extern/sessie', rollen: ['externeDocent'] },
      { id: 'E02', label: 'Welkom', pad: '/welkom', rollen: ['nieuweMedewerker'] },
    ],
  },
];

/** Schermen zonder eigen menu-item die toch bij een rol horen. */
const ZONDER_MENU: { pad: string; rollen: DemoRol[] }[] = [{ pad: '/check-in', rollen: INTERN }];

/**
 * Of een rol een pad mag openen. Het menu-item met het langste passende pad beslist, zodat
 * een onderliggend scherm de rechten van zijn menu-item volgt. Het menu verbergen is niet genoeg:
 * wie het adres kent, komt er anders alsnog.
 */
export function magOpenen(rol: DemoRol, pad: string): boolean {
  const regel = [...MENU.flatMap((g) => g.items), ...ZONDER_MENU]
    .filter((i) => pad === i.pad || pad.startsWith(`${i.pad}/`))
    .sort((a, b) => b.pad.length - a.pad.length)[0];
  return !regel || regel.rollen.includes(rol);
}

export const menuVoor = (rol: DemoRol): Menugroep[] =>
  MENU.map((groep) => ({ ...groep, items: groep.items.filter((i) => i.rollen.includes(rol)) })).filter((g) => g.items.length);
