import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Toast, ToastTitle, useToastController } from '@fluentui/react-components';
import { startDb, type Db, type Persoon } from '../data';
import { dagelijkseVerwerking } from './automatisering';
import { werkFasenBij } from './cyclus';

export type DemoRol =
  | 'medewerker'
  | 'mentor'
  | 'leidinggevende'
  | 'vestigingsleider'
  | 'disciplineverantwoordelijke'
  | 'hrLo'
  | 'functioneelBeheerder'
  | 'secretariaat'
  | 'directie'
  | 'externeDocent'
  | 'nieuweMedewerker';

/** De rolwisselaar wisselt ook van persona (zie de briefing in het ontwerpdocument). */
export const DEMO_ROLLEN: { id: DemoRol; label: string; persoonId: string; start: string }[] = [
  { id: 'medewerker', label: 'Medewerker', persoonId: 'p-sanne', start: '/start' },
  { id: 'mentor', label: 'Mentor', persoonId: 'p-mark', start: '/team' },
  { id: 'leidinggevende', label: 'Leidinggevende', persoonId: 'p-mark', start: '/team' },
  { id: 'vestigingsleider', label: 'Vestigingsleider', persoonId: 'p-jesse', start: '/beheer' },
  { id: 'disciplineverantwoordelijke', label: 'Disciplineverantwoordelijke', persoonId: 'p-lisa', start: '/beheer' },
  { id: 'hrLo', label: 'HR / L&O', persoonId: 'p-fatima', start: '/beheer' },
  { id: 'functioneelBeheerder', label: 'Functioneel beheerder', persoonId: 'p-fatima', start: '/beheer/toewijzingsregels' },
  { id: 'secretariaat', label: 'Secretariaat', persoonId: 'p-noor', start: '/beheer/events' },
  { id: 'directie', label: 'Directie', persoonId: 'p-karin', start: '/beheer' },
  { id: 'externeDocent', label: 'Externe docent', persoonId: 'p-ellen', start: '/extern/sessie' },
  { id: 'nieuweMedewerker', label: 'Nieuwe medewerker', persoonId: 'p-tom', start: '/welkom' },
];

export const TOASTER = 'meldingen';
// Verhoog het versienummer als de vorm van de data verandert; oude demostanden worden dan genegeerd.
const SLEUTEL = 'vv-university-mockup-v7';

/** Beginstand: de dummydata na één dagelijkse verwerking, zodat de eerste meldingen klaarstaan. */
function beginstand(): Db {
  const db = startDb();
  werkFasenBij(db);
  dagelijkseVerwerking(db);
  return db;
}

interface Opslag {
  db: Db;
  rol: DemoRol;
}

interface App {
  db: Db;
  rol: DemoRol;
  /** De persona die bij de gekozen rol hoort. */
  ik: Persoon;
  setRol: (rol: DemoRol) => void;
  /** Voert een actie uit op een kopie van de data en slaat die op. */
  muteer: (actie: (db: Db) => void) => void;
  meld: (tekst: string, soort?: 'success' | 'info' | 'warning') => void;
  reset: () => void;
}

const Context = createContext<App | null>(null);

function laad(): Opslag {
  try {
    const ruw = localStorage.getItem(SLEUTEL);
    if (ruw) return JSON.parse(ruw) as Opslag;
  } catch {
    // Onleesbare opslag: begin opnieuw.
  }
  return { db: beginstand(), rol: 'medewerker' };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [staat, setStaat] = useState<Opslag>(laad);
  const { dispatchToast } = useToastController(TOASTER);

  useEffect(() => {
    localStorage.setItem(SLEUTEL, JSON.stringify(staat));
  }, [staat]);

  const muteer = useCallback((actie: (db: Db) => void) => {
    setStaat((huidig) => {
      const db = structuredClone(huidig.db);
      actie(db);
      // De fase van een cyclus volgt uit de stappen die klaar zijn.
      werkFasenBij(db);
      return { ...huidig, db };
    });
  }, []);

  const setRol = useCallback((rol: DemoRol) => setStaat((huidig) => ({ ...huidig, rol })), []);
  const reset = useCallback(() => setStaat((huidig) => ({ db: beginstand(), rol: huidig.rol })), []);

  const meld = useCallback(
    (tekst: string, soort: 'success' | 'info' | 'warning' = 'success') => {
      dispatchToast(
        <Toast>
          <ToastTitle>{tekst}</ToastTitle>
        </Toast>,
        { intent: soort, timeout: 4000 },
      );
    },
    [dispatchToast],
  );

  const waarde = useMemo<App>(() => {
    const persoonId = DEMO_ROLLEN.find((r) => r.id === staat.rol)!.persoonId;
    const ik = staat.db.personen.find((p) => p.id === persoonId)!;
    return { db: staat.db, rol: staat.rol, ik, setRol, muteer, meld, reset };
  }, [staat, setRol, muteer, meld, reset]);

  return <Context.Provider value={waarde}>{children}</Context.Provider>;
}

export function useApp(): App {
  const app = useContext(Context);
  if (!app) throw new Error('useApp hoort binnen AppProvider');
  return app;
}
