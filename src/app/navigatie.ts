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

const INTERN: DemoRol[] = ['medewerker', 'mentor', 'leidinggevende', 'disciplineverantwoordelijke', 'hrLo', 'secretariaat'];
const TEAM: DemoRol[] = ['mentor', 'leidinggevende'];
const BEHEER: DemoRol[] = ['hrLo'];
const AANBOD: DemoRol[] = ['hrLo', 'disciplineverantwoordelijke'];

/** Navigatiestructuur volgens het schermoverzicht; welke items je ziet hangt af van je rol. */
export const MENU: Menugroep[] = [
  {
    titel: 'Mijn University',
    items: [
      { id: 'S01', label: 'Start', pad: '/start', rollen: INTERN },
      { id: 'S02', label: 'Mijn ontwikkeling', pad: '/ontwikkeling', rollen: INTERN },
      { id: 'S04', label: 'Feedback', pad: '/ontwikkeling/feedback', rollen: INTERN, sub: true },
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
      { id: 'B01', label: 'Dashboard', pad: '/beheer', rollen: AANBOD },
      { id: 'B02', label: 'Catalogus', pad: '/beheer/catalogus', rollen: AANBOD },
      { id: 'B03', label: 'Events en sessies', pad: '/beheer/events', rollen: [...AANBOD, 'secretariaat'] },
      { id: 'B09', label: 'Interesselijsten', pad: '/beheer/interesselijsten', rollen: AANBOD },
      { id: 'B04', label: 'Toewijzingsregels', pad: '/beheer/toewijzingsregels', rollen: BEHEER },
      { id: 'B05', label: 'Rollen en groepen', pad: '/beheer/rollen-en-groepen', rollen: BEHEER },
      { id: 'B06', label: 'Onboarding', pad: '/beheer/onboarding', rollen: BEHEER },
      { id: 'B07', label: 'Studies en facturen', pad: '/beheer/studies', rollen: BEHEER },
      { id: 'B08', label: 'Rapportages', pad: '/beheer/rapportages', rollen: AANBOD },
      { id: 'B10', label: 'Instellingen en integraties', pad: '/beheer/instellingen', rollen: BEHEER },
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

export const menuVoor = (rol: DemoRol): Menugroep[] =>
  MENU.map((groep) => ({ ...groep, items: groep.items.filter((i) => i.rollen.includes(rol)) })).filter((g) => g.items.length);
