// Het kopfont en het beeldmerk zijn huisstijlmateriaal met licentie. Ze staan alleen lokaal in de map
// huisstijl-lokaal/ (buiten git) en laden alleen in de ontwikkelserver. De openbare build bevat ze niet:
// daar valt de kop terug op Georgia en blijft het woordmerk tekst.

/** Het beeldmerk voor in het menu; null in de build. */
export const LOKAAL_BEELDMERK: string | null = import.meta.env.DEV ? '/huisstijl-lokaal/logo-vv.png' : null;

/**
 * Het logo van de University, in volgorde van voorkeur. De witte versie staat direct op het verloop;
 * de versie in kleur krijgt een wit vlak, want het logo zelf passen we niet aan.
 * Ontbreken alle bestanden, dan toont het menu het beeldmerk met de naam als tekst.
 */
export const LOKALE_LOGOS: { src: string; opLicht: boolean }[] = import.meta.env.DEV
  ? [
      { src: '/huisstijl-lokaal/logo-university-wit.svg', opLicht: false },
      { src: '/huisstijl-lokaal/logo-university-wit.png', opLicht: false },
      { src: '/huisstijl-lokaal/logo-university.svg', opLicht: true },
      { src: '/huisstijl-lokaal/logo-university.png', opLicht: true },
    ]
  : [];

/** Laadt het kopfont als het lokaal aanwezig is. Ontbreekt het bestand, dan gebeurt er niets. */
export function laadLokaalKopfont(): void {
  if (!import.meta.env.DEV || typeof FontFace === 'undefined') return;
  const font = new FontFace('VV Serif', "url('/huisstijl-lokaal/vv-serif.woff2') format('woff2')", { weight: '200 900', display: 'swap' });
  font.load().then((geladen) => document.fonts.add(geladen)).catch(() => undefined);
}
