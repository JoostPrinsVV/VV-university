import { s } from './basis';
import type { Loopbaanprofiel, Niveau } from './types';

/** De vier niveaus van een competentie. De namen zijn een voorstel; HR legt ze vast met het functiehuis. */
export const NIVEAUS: { niveau: Niveau; naam: string; uitleg: string }[] = [
  { niveau: 1, naam: 'Basis', uitleg: 'Je past het toe onder begeleiding.' },
  { niveau: 2, naam: 'Zelfstandig', uitleg: 'Je doet het zelf in gangbare situaties.' },
  { niveau: 3, naam: 'Ervaren', uitleg: 'Je doet het ook in complexe situaties en helpt anderen.' },
  { niveau: 4, naam: 'Richtinggevend', uitleg: 'Je bepaalt hoe het team of het kantoor het doet.' },
];

export const niveauNaam = (niveau: Niveau | null | undefined): string =>
  NIVEAUS.find((n) => n.niveau === niveau)?.naam ?? 'Niet gevraagd';

const profiel = (persoonId: string, doelFunctieId: string | null, inschattingen: Loopbaanprofiel['inschattingen']): Loopbaanprofiel => ({
  ...s(`lp-${persoonId}`), persoonId, doelFunctieId, inschattingen,
});

export const loopbaanprofielen: Loopbaanprofiel[] = [
  profiel('p-sanne', null, [
    { competentieId: 'k-data', niveau: 2, toelichting: 'Een standaardanalyse lukt me zelf. Bij de opzet van een nieuwe analyse vraag ik nog hulp.', datum: '2026-12-01' },
    { competentieId: 'k-communicatie', niveau: 1, toelichting: 'Bevindingen bespreek ik nu nog samen met de senior.', datum: '2026-12-01' },
  ]),
  profiel('p-youssef', 'f-man-audit', [
    { competentieId: 'k-coachen', niveau: 2, toelichting: 'Ik begeleid assistenten op de opdracht, maar voer nog geen ontwikkelgesprekken.', datum: '2026-11-25' },
  ]),
];
