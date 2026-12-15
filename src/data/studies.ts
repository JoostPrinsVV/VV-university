import { s } from './basis';
import type { Factuur, Studie, Studiedocument, Studievak } from './types';

/** Een lopende studie in de demodata heeft een overeenkomst die door beide partijen is getekend. */
const studie = (x: Omit<Studie, 'aangemaaktOp' | 'gewijzigdOp' | 'gewijzigdDoor' | 'leerdoelId' | 'getekendDoorMedewerker' | 'getekendDoorWerkgever'> & Partial<Studie>): Studie => ({
  ...s(x.id), leerdoelId: null,
  getekendDoorMedewerker: x.status === 'aangevraagd' ? '2026-12-02' : '2024-08-20',
  getekendDoorWerkgever: x.status === 'aangevraagd' ? null : '2024-08-22',
  ...x,
});

export const studies: Studie[] = [
  studie({ id: 'st-sanne', persoonId: 'p-sanne', instelling: 'Avans Hogeschool', opleiding: 'HBO Accountancy (deeltijd)', niveau: 'HBO-bachelor', start: '2024-09-01', verwachtEind: '2028-08-31', contractpartij: 'medewerker', verplichtVoorFunctie: true, studiekostenbeding: false, kostenPerJaar: 4900, status: 'actief', laatsteUpdate: '2026-04-20' }),
  studie({ id: 'st-thijs', persoonId: 'p-thijs', instelling: 'Nyenrode Business Universiteit', opleiding: 'Bachelor Accountancy', niveau: 'WO-bachelor', start: '2024-09-01', verwachtEind: '2028-08-31', contractpartij: 'werkgever', verplichtVoorFunctie: true, studiekostenbeding: false, kostenPerJaar: 9800, status: 'actief', laatsteUpdate: '2026-10-30' }),
  studie({ id: 'st-lotte', persoonId: 'p-lotte', instelling: 'Hogeschool Rotterdam', opleiding: 'HBO Accountancy (deeltijd)', niveau: 'HBO-bachelor', start: '2023-09-01', verwachtEind: '2027-08-31', contractpartij: 'medewerker', verplichtVoorFunctie: true, studiekostenbeding: false, kostenPerJaar: 4700, status: 'actief', laatsteUpdate: '2026-03-15' }),
  // Niet verplicht voor de functie, dus met studiekostenbeding: hier is de terugbetaling bij uitdienst te zien (SM-03).
  studie({ id: 'st-ruben', persoonId: 'p-ruben', instelling: 'Nyenrode Business Universiteit', opleiding: 'Post-hbo Controlling', niveau: 'Post-hbo', start: '2025-09-01', verwachtEind: '2027-06-30', contractpartij: 'werkgever', verplichtVoorFunctie: false, studiekostenbeding: true, kostenPerJaar: 4200, status: 'actief', laatsteUpdate: '2026-11-10', getekendDoorMedewerker: '2025-08-18', getekendDoorWerkgever: '2025-08-20' }),
  studie({ id: 'st-emma', persoonId: 'p-emma', instelling: 'Avans Hogeschool', opleiding: 'Post-hbo Data-analyse voor finance', niveau: 'Post-hbo', start: '2027-02-01', verwachtEind: '2027-12-31', contractpartij: 'medewerker', verplichtVoorFunctie: false, studiekostenbeding: true, kostenPerJaar: 3200, status: 'aangevraagd', laatsteUpdate: null }),
];

let teller = 0;
const vak = (studieId: string, naam: string, studiepunten: number, periode: string, status: Studievak['status'], poging = 1, resultaat: string | null = null): Studievak => ({
  ...s(`sv-${++teller}`), studieId, naam, studiepunten, periode, status, poging, resultaat,
});

export const studievakken: Studievak[] = [
  vak('st-sanne', 'Bedrijfseconomie 1', 5, '2024-2025 P1', 'behaald', 1, '7,2'),
  vak('st-sanne', 'Financial accounting 1', 5, '2024-2025 P2', 'behaald', 1, '6,8'),
  vak('st-sanne', 'Belastingrecht 1', 5, '2024-2025 P3', 'behaald', 2, '6,1'),
  vak('st-sanne', 'Statistiek', 5, '2024-2025 P4', 'behaald', 1, '7,5'),
  vak('st-sanne', 'Financial accounting 2', 5, '2025-2026 P1', 'behaald', 1, '6,4'),
  vak('st-sanne', 'Management accounting', 5, '2025-2026 P2', 'niet behaald', 2, '4,9'),
  vak('st-sanne', 'Bestuurlijke informatieverzorging', 5, '2025-2026 P3', 'bezig', 1),
  vak('st-sanne', 'Audit en assurance 1', 5, '2026-2027 P2', 'gepland', 1),
  vak('st-thijs', 'Financial accounting', 6, '2024-2025', 'behaald', 1, '7,0'),
  vak('st-thijs', 'Externe verslaggeving', 6, '2025-2026', 'behaald', 1, '6,6'),
  vak('st-thijs', 'Bestuurlijke informatieverzorging', 6, '2025-2026', 'behaald', 2, '6,0'),
  vak('st-thijs', 'Auditing 1', 6, '2026-2027', 'bezig', 1),
  vak('st-ruben', 'Management control', 6, '2025-2026', 'behaald', 1, '7,4'),
  vak('st-ruben', 'Financial planning', 6, '2025-2026', 'behaald', 1, '6,9'),
  vak('st-ruben', 'Strategie en organisatie', 6, '2026-2027', 'bezig', 1),
  vak('st-lotte', 'Financial accounting 2', 5, '2024-2025 P1', 'behaald', 1, '6,9'),
  vak('st-lotte', 'Belastingrecht 2', 5, '2025-2026 P1', 'niet behaald', 4, '5,1'),
  vak('st-lotte', 'Audit en assurance 2', 5, '2025-2026 P3', 'bezig', 1),
  vak('st-lotte', 'Afstuderen', 15, '2026-2027', 'gepland', 1),
];

const document = (id: string, studieId: string, type: Studiedocument['type'], bestand: string, datum: string, gevalideerdDoor: string | null = 'p-fatima'): Studiedocument => ({
  ...s(id), studieId, type, bestand, datum, gevalideerdDoor,
});

export const studiedocumenten: Studiedocument[] = [
  document('sd-1', 'st-sanne', 'overeenkomst', 'studieovereenkomst-sanne-de-vries.pdf', '2024-08-20'),
  document('sd-2', 'st-sanne', 'curriculum', 'curriculum-hbo-accountancy.pdf', '2026-04-20'),
  document('sd-3', 'st-sanne', 'voortgang', 'voortgang-april-2026.pdf', '2026-04-20'),
  document('sd-4', 'st-thijs', 'overeenkomst', 'studieovereenkomst-thijs-de-boer.pdf', '2024-08-22'),
  document('sd-5', 'st-thijs', 'voortgang', 'nyenrode-voortgangsrapportage-okt-2026.pdf', '2026-10-30'),
  document('sd-6', 'st-thijs', 'voortgang', 'nyenrode-voortgangsrapportage-dec-2026.pdf', '2026-12-04', null),
  document('sd-9', 'st-ruben', 'overeenkomst', 'studieovereenkomst-ruben-kok.pdf', '2025-08-20'),
  document('sd-10', 'st-ruben', 'voortgang', 'nyenrode-voortgangsrapportage-nov-2026.pdf', '2026-11-10'),
  document('sd-7', 'st-lotte', 'overeenkomst', 'studieovereenkomst-lotte-peters.pdf', '2023-08-25'),
  document('sd-8', 'st-lotte', 'voortgang', 'voortgang-maart-2026.pdf', '2026-03-15'),
];

const factuur = (id: string, studieId: string, bedrag: number, periode: string, status: Factuur['status'], datum: string): Factuur => ({
  ...s(id), studieId, soort: 'factuur', datum, bedrag, periode, status, override: false, overrideReden: null,
});

export const facturen: Factuur[] = [
  factuur('fa-1', 'st-sanne', 2450, '2026-2027 semester 1', 'aangehouden', '2026-10-05'),
  factuur('fa-2', 'st-lotte', 2350, '2026-2027 semester 1', 'aangehouden', '2026-10-06'),
  factuur('fa-3', 'st-thijs', 4900, '2026-2027 semester 1', 'vrijgegeven', '2026-10-02'),
  factuur('fa-4', 'st-sanne', 2450, '2025-2026 semester 2', 'betaald', '2026-03-10'),
  factuur('fa-5', 'st-lotte', 2350, '2025-2026 semester 2', 'betaald', '2026-03-12'),
  factuur('fa-6', 'st-ruben', 2100, '2025-2026 semester 1', 'betaald', '2025-10-10'),
  factuur('fa-7', 'st-ruben', 2100, '2025-2026 semester 2', 'betaald', '2026-03-15'),
];

/** Uitkomst van de PDF-import (SM-07): door AI uitgelezen regels die HR nog controleert. */
export const pdfImport = {
  documentId: 'sd-6',
  studieId: 'st-thijs',
  regels: [
    { vak: 'Auditing 1', status: 'behaald', poging: 1, resultaat: '6,8', zekerheid: 'hoog' },
    { vak: 'Belastingrecht', status: 'bezig', poging: 1, resultaat: null, zekerheid: 'hoog' },
    { vak: 'Corporate governance', status: 'niet behaald', poging: 1, resultaat: '5,2', zekerheid: 'laag' },
  ],
};
