/** Itemtypen waarvoor V&V University een bewijs uitgeeft; een video of document geeft alleen een regel in het dossier. */
export const MET_BEWIJS = ['training', 'event', 'e-learning', 'bundel', 'leerlijn'];

const TEKENS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Controlecode van vier tekens, zodat een certificaatnummer niet te raden is.
 * In de mock-up afgeleid van de inhoud; in productie een willekeurige code.
 */
function controlecode(bron: string): string {
  let h = 2166136261;
  for (const teken of bron) h = Math.imul(h ^ teken.charCodeAt(0), 16777619);
  let code = '';
  for (let i = 0; i < 4; i++) code += TEKENS[(h >>> (i * 5)) & 31];
  return code;
}

/** "VVU-2026-0007-K7QF": jaar van uitgifte, volgnummer en controlecode. */
export function maakCertificaatnummer(volgnummer: number, datum: string, persoonId: string, bronId: string): string {
  const reeks = String(volgnummer).padStart(4, '0');
  return `VVU-${datum.slice(0, 4)}-${reeks}-${controlecode(`${persoonId}|${bronId}|${datum}|${reeks}`)}`;
}

/** Volgnummer uit een certificaatnummer; 0 als het geen geldig nummer is. */
export const volgnummerVan = (nummer: string | null): number => Number(nummer?.split('-')[2]) || 0;

/** Maakt invoer van een derde gelijk aan de opgeslagen vorm. */
export const normaliseerNummer = (invoer: string): string => invoer.trim().toUpperCase().replace(/\s+/g, '');
