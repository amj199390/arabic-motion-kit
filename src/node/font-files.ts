/**
 * Where the bundled fonts live on disk and which Arabic code points they cover.
 * Used by the coverage generator and the font tests (Node only).
 */
import path from 'node:path';
import {bundledWeights, type FontFamily} from '../theme/themes';
import {PROJECT_ROOT} from './paths';
import {woffAdvancesEm, woffCodePoints} from './woff';

const PACKAGE: Record<FontFamily, string> = {
  Cairo: 'cairo',
  Tajawal: 'tajawal',
  Amiri: 'amiri',
  'Noto Kufi Arabic': 'noto-kufi-arabic',
  'IBM Plex Sans Arabic': 'ibm-plex-sans-arabic',
};

/** The Arabic-subset WOFF file of every bundled weight of a family. */
export const bundledFontFiles = (family: FontFamily): string[] =>
  bundledWeights[family].map((weight) => {
    const pkg = PACKAGE[family];
    return path.join(
      PROJECT_ROOT,
      'node_modules',
      '@fontsource',
      pkg,
      'files',
      `${pkg}-arabic-${weight}-normal.woff`,
    );
  });

/** The Latin-subset WOFF file of every bundled weight of a family. */
export const bundledLatinFontFiles = (family: FontFamily): string[] =>
  bundledFontFiles(family).map((f) =>
    f.replace(/-arabic-(\d+)-normal\.woff$/, '-latin-$1-normal.woff'),
  );

const ARABIC_INDIC = Array.from({length: 10}, (_, i) => 0x0660 + i);
const LATIN_DIGITS = Array.from({length: 10}, (_, i) => 0x30 + i);

/**
 * Width of the fixed box each digit of a counting number sits in, in em.
 *
 * Fonts with tabular digits (all the same width) get exactly that width. Fonts with
 * proportional digits get their mean width plus a little air, capped at the widest
 * digit: wide enough that no digit collides, narrow enough that "12" does not look spaced out.
 * Taken as the largest value across the bundled weights.
 */
export const digitBoxEm = (family: FontFamily): {arabic: number; latin: number} => {
  const box = (files: string[], cps: number[]) =>
    Math.max(
      ...files.map((f) => {
        const widths = woffAdvancesEm(f, cps).filter((w): w is number => w !== null);
        const max = Math.max(...widths);
        const mean = widths.reduce((a, b) => a + b, 0) / widths.length;
        return Math.min(max, mean + 0.04);
      }),
    );
  const round = (n: number) => Math.ceil(n * 100) / 100;
  return {
    arabic: round(box(bundledFontFiles(family), ARABIC_INDIC)),
    latin: round(box(bundledLatinFontFiles(family), LATIN_DIGITS)),
  };
};

/** Code points in U+0600-U+06FF missing from at least one of the given font files. */
export const missingArabicCodePoints = (files: readonly string[]): number[] => {
  const sets = files.map(woffCodePoints);
  const missing: number[] = [];
  for (let cp = 0x0600; cp <= 0x06ff; cp++) {
    if (sets.some((s) => !s.has(cp))) missing.push(cp);
  }
  return missing;
};
