import { createLightTheme, type BrandVariants, type Theme } from '@fluentui/react-components';

// Alle waarden komen uit design/vv/tokens.css. Fluent heeft een merkreeks van
// zestien tinten nodig; die is gevuld met de bestaande V&V-kleuren.
const vv = {
  donkerblauw: '#101d4f',
  petrolblauw: '#28899f',
  petrolblauwDonker: '#156f7e',
  turquoise: '#00b49c',
  overlapTurquoisePetrol: '#006161',
  overlapRoodTurquoise: '#00102f',
  overlapDrie: '#00081d',
  surface: '#ffffff',
  surfaceSubtle: '#f1f6f9',
  inkMuted: '#4b5578',
  line: '#d6dfe8',
};

const merk: BrandVariants = {
  10: vv.overlapDrie,
  20: vv.overlapRoodTurquoise,
  30: vv.overlapRoodTurquoise,
  40: vv.donkerblauw,
  50: vv.donkerblauw,
  60: vv.donkerblauw,
  70: vv.donkerblauw,
  80: vv.donkerblauw,
  90: vv.petrolblauwDonker,
  100: vv.petrolblauwDonker,
  110: vv.petrolblauw,
  120: vv.petrolblauw,
  130: vv.turquoise,
  140: vv.line,
  150: vv.surfaceSubtle,
  160: vv.surfaceSubtle,
};

const basis = createLightTheme(merk);

export const vvTheme: Theme = {
  ...basis,
  fontFamilyBase: '"IBM Plex Sans", Arial, sans-serif',
  // Ronde afwerking: radius-sm voor kleine vormen, daarboven de maten van de spacing-tokens.
  borderRadiusSmall: '4px',
  borderRadiusMedium: '12px',
  borderRadiusLarge: '16px',
  borderRadiusXLarge: '24px',
  // Geen schaduwen.
  shadow2: 'none',
  shadow4: 'none',
  shadow8: 'none',
  shadow16: 'none',
  shadow28: 'none',
  shadow64: 'none',
  shadow2Brand: 'none',
  shadow4Brand: 'none',
  shadow8Brand: 'none',
  shadow16Brand: 'none',
  shadow28Brand: 'none',
  shadow64Brand: 'none',
  // Tekst en vlakken.
  colorNeutralForeground1: vv.donkerblauw,
  colorNeutralForeground2: vv.donkerblauw,
  colorNeutralForeground3: vv.inkMuted,
  colorNeutralForeground4: vv.inkMuted,
  colorNeutralBackground2: vv.surfaceSubtle,
  colorNeutralBackground3: vv.surfaceSubtle,
  colorNeutralStroke1: vv.line,
  colorNeutralStroke2: vv.line,
  colorNeutralStrokeAccessible: vv.inkMuted,
  // Acties.
  colorBrandBackground: vv.donkerblauw,
  colorBrandBackgroundHover: vv.petrolblauwDonker,
  colorBrandBackgroundPressed: vv.overlapTurquoisePetrol,
  colorBrandBackgroundSelected: vv.donkerblauw,
  colorBrandForeground1: vv.donkerblauw,
  colorBrandForegroundLink: vv.petrolblauwDonker,
  colorBrandForegroundLinkHover: vv.donkerblauw,
  colorCompoundBrandBackground: vv.donkerblauw,
  colorCompoundBrandBackgroundHover: vv.petrolblauwDonker,
  colorCompoundBrandBackgroundPressed: vv.overlapTurquoisePetrol,
  colorCompoundBrandForeground1: vv.donkerblauw,
  colorCompoundBrandStroke: vv.donkerblauw,
  colorCompoundBrandStrokeHover: vv.petrolblauwDonker,
  colorStrokeFocus2: vv.donkerblauw,
};
