/**
 * Colour and type presets. React-free so the CLI can validate props without a browser.
 */

export const fontFamilies = [
  'Cairo',
  'Tajawal',
  'Amiri',
  'Noto Kufi Arabic',
  'IBM Plex Sans Arabic',
] as const;
export type FontFamily = (typeof fontFamilies)[number];

/** Weights bundled with the kit for each family (Arabic + Latin subsets). */
export const bundledWeights: Record<FontFamily, readonly number[]> = {
  Cairo: [400, 700, 800, 900],
  Tajawal: [500, 800],
  Amiri: [400, 700],
  'Noto Kufi Arabic': [500, 800],
  'IBM Plex Sans Arabic': [400, 600],
};

export type FontSpec = {readonly family: FontFamily; readonly weight: number};

export const themeNames = ['midnight', 'sand', 'emerald', 'ink'] as const;
export type ThemeName = (typeof themeNames)[number];

export type Theme = {
  readonly name: ThemeName;
  readonly label: string;
  /** Base background colour. */
  readonly background: string;
  /** Second background colour for the gradient glow. */
  readonly backgroundGlow: string;
  /** Panels, cards and lower-third plates. */
  readonly surface: string;
  readonly text: string;
  readonly muted: string;
  readonly accent: string;
  /** Text drawn on top of the accent colour. */
  readonly onAccent: string;
  /** Stroke colour of the geometric background pattern. */
  readonly pattern: string;
  readonly patternOpacity: number;
  /** Headlines, names, numbers. */
  readonly heading: FontSpec;
  /** Subtitles, roles, list items. */
  readonly body: FontSpec;
  /** Quotations. */
  readonly display: FontSpec;
};

export const themes: Record<ThemeName, Theme> = {
  midnight: {
    name: 'midnight',
    label: 'Midnight gold',
    background: '#0A0F1F',
    backgroundGlow: '#1D2850',
    surface: '#121A35',
    text: '#F7F2E8',
    muted: '#A8B0C8',
    accent: '#E9B949',
    onAccent: '#1A1405',
    pattern: '#E9B949',
    patternOpacity: 0.07,
    heading: {family: 'Cairo', weight: 900},
    body: {family: 'Tajawal', weight: 500},
    display: {family: 'Amiri', weight: 700},
  },
  sand: {
    name: 'sand',
    label: 'Sand and terracotta',
    background: '#F3EADB',
    backgroundGlow: '#FFF8EC',
    surface: '#FFFCF6',
    text: '#201A13',
    muted: '#6F6252',
    accent: '#BF4E2B',
    onAccent: '#FFF6EE',
    pattern: '#8C6B3F',
    patternOpacity: 0.1,
    heading: {family: 'Noto Kufi Arabic', weight: 800},
    body: {family: 'IBM Plex Sans Arabic', weight: 600},
    display: {family: 'Amiri', weight: 700},
  },
  emerald: {
    name: 'emerald',
    label: 'Emerald and brass',
    background: '#05261F',
    backgroundGlow: '#0F4A3A',
    surface: '#0A3529',
    text: '#F1F5EC',
    muted: '#9CC0B2',
    accent: '#D9B762',
    onAccent: '#1C1606',
    pattern: '#D9B762',
    patternOpacity: 0.08,
    heading: {family: 'Cairo', weight: 800},
    body: {family: 'Tajawal', weight: 500},
    display: {family: 'Amiri', weight: 700},
  },
  ink: {
    name: 'ink',
    label: 'Ink and mint',
    background: '#09090B',
    backgroundGlow: '#1E1E24',
    surface: '#17171B',
    text: '#FAFAFA',
    muted: '#A1A1AA',
    accent: '#2FE3A4',
    onAccent: '#03140D',
    pattern: '#FFFFFF',
    patternOpacity: 0.05,
    heading: {family: 'Tajawal', weight: 800},
    body: {family: 'IBM Plex Sans Arabic', weight: 400},
    display: {family: 'Noto Kufi Arabic', weight: 500},
  },
};

/** Theme with an optional brand accent colour swapped in. */
export const resolveTheme = (name: ThemeName, accentColor?: string): Theme => {
  const base = themes[name];
  if (!accentColor) return base;
  return {...base, accent: accentColor, onAccent: readableOn(accentColor)};
};

/** WCAG relative luminance of a hex colour (0 = black, 1 = white). */
export const relativeLuminance = (hex: string): number => {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export const contrastRatio = (a: string, b: string): number => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
};

/** Near-black or white, whichever has more contrast on `hex`. */
export const readableOn = (hex: string): string =>
  contrastRatio(hex, '#111111') >= contrastRatio(hex, '#FFFFFF') ? '#111111' : '#FFFFFF';

const parseHex = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

/** CSS font-family value with sensible Arabic fallbacks. */
export const fontStack = (family: FontFamily): string =>
  `"${family}", "Cairo", "Noto Kufi Arabic", sans-serif`;
