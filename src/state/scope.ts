import type { Persoon } from '../data';
import type { DemoRol } from './store';

export interface Beheerscope {
  /** Ziet en beheert het aanbod van de hele organisatie. */
  alles: boolean;
  /** Het eigen deel van het aanbod: een discipline of een vestiging. */
  aanbod: string;
  label: string;
}

/** Welk deel van het aanbod een beheerrol ziet en beheert (zie "Rollen en rechten" in het ontwerp). */
export function beheerScope(rol: DemoRol, ik: Persoon): Beheerscope {
  if (rol === 'hrLo' || rol === 'functioneelBeheerder' || rol === 'directie') return { alles: true, aanbod: 'Organisatie', label: 'de hele organisatie' };
  if (rol === 'vestigingsleider') return { alles: false, aanbod: `Vestiging ${ik.vestiging}`, label: `vestiging ${ik.vestiging}` };
  return { alles: false, aanbod: ik.discipline, label: ik.discipline };
}

/** Zichtbaar: het eigen aanbod plus het organisatiebrede aanbod. */
export const zichtbaarInScope = (scope: Beheerscope, discipline: string): boolean =>
  scope.alles || discipline === scope.aanbod || discipline === 'Organisatie';

/** Bewerkbaar: alleen het eigen aanbod, of alles voor organisatiebrede beheerrollen. */
export const bewerkbaarInScope = (scope: Beheerscope, discipline: string): boolean => scope.alles || discipline === scope.aanbod;
