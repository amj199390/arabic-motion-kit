/**
 * Splitting Arabic text into animatable units without breaking letter joining.
 */

import {normalizeWhitespace, readingLength} from './normalize';

/** Split on whitespace. Punctuation stays attached to its word. */
export const splitWords = (text: string): string[] => {
  const clean = normalizeWhitespace(text);
  return clean === '' ? [] : clean.split(' ');
};

const ZWJ = '\u200D';
/** Letters that join only to the letter before them (alef, dal, thal, ra, zain, waw, teh marbuta …). */
const RIGHT_JOINING =
  /[\u0622-\u0625\u0627\u0629\u062F-\u0632\u0648\u0671-\u0673\u0675-\u0677\u0688-\u0699\u06C0\u06C3-\u06CB\u06CD\u06CF\u06D2\u06D3\u06D5]/;
const LETTER = /[\u0620-\u064A\u066E-\u06D3\u06D5\u06FA-\u06FC\u06FF]/;
const LTR_RUN = /^[0-9\u0660-\u0669\u06F0-\u06F9A-Za-z\u066B\u066C.,:%]+$/;
const MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u200D]/g;
const HAMZA = 'ء';
const TATWEEL = 'ـ';

const firstBase = (unit: string): string => unit.replace(MARKS, '')[0] ?? '';
const lastBase = (unit: string): string => unit.replace(MARKS, '').slice(-1);
const isJoiner = (ch: string): boolean => (LETTER.test(ch) && ch !== HAMZA) || ch === TATWEEL;
const joinsPrevious = (unit: string): boolean => isJoiner(firstBase(unit));
const joinsNext = (unit: string): boolean => {
  const ch = lastBase(unit);
  return isJoiner(ch) && !RIGHT_JOINING.test(ch);
};

/**
 * Split text into per-letter units that the browser still draws joined.
 *
 * - harakat stay with their letter
 * - lam + alef (لا لأ لإ لآ) stay together because they form a ligature
 * - runs of digits and Latin letters stay together so they are not reversed
 * - a zero-width joiner is added on each side of a unit that connects to its neighbour
 *
 * Render the units as `inline-block` spans inside a `dir="rtl"` container.
 * Based on the technique documented in Remotion's Arabic text guide.
 */
export const splitArabicLetters = (text: string): string[] => {
  const clusters: string[] = [];
  for (const ch of text) {
    if (MARK.test(ch) && clusters.length > 0) clusters[clusters.length - 1] += ch;
    else clusters.push(ch);
  }
  const units: string[] = [];
  for (let i = 0; i < clusters.length; i++) {
    const current = clusters[i] ?? '';
    if (LTR_RUN.test(current)) {
      let run = current;
      while (i + 1 < clusters.length && LTR_RUN.test(clusters[i + 1] ?? '')) run += clusters[++i];
      units.push(run);
    } else if (
      firstBase(current) === 'ل' &&
      /[\u0622\u0623\u0625\u0627]/.test(firstBase(clusters[i + 1] ?? ''))
    ) {
      units.push(current + clusters[++i]);
    } else {
      units.push(current);
    }
  }
  return units.map((unit, i) => {
    const prev = units[i - 1];
    const next = units[i + 1];
    const before = prev !== undefined && joinsNext(prev) && joinsPrevious(unit) ? ZWJ : '';
    const after = next !== undefined && joinsNext(unit) && joinsPrevious(next) ? ZWJ : '';
    return before + unit + after;
  });
};

/**
 * Greedy line wrapping by character count (spaces included).
 * A single word longer than `maxChars` gets a line of its own instead of being cut.
 */
export const wrapWords = (words: readonly string[], maxChars: number): string[][] => {
  const lines: string[][] = [];
  let line: string[] = [];
  let length = 0;
  for (const word of words) {
    const extra = line.length === 0 ? word.length : word.length + 1;
    if (line.length > 0 && length + extra > maxChars) {
      lines.push(line);
      line = [word];
      length = word.length;
    } else {
      line.push(word);
      length += extra;
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
};

/**
 * Pick a font size so that `text` fits roughly within `lines` lines of `maxWidthPx`.
 * It is an estimate (average glyph width ≈ `glyphWidthEm` × font size), clamped to [min, max].
 */
export const fitFontSize = ({
  text,
  maxWidthPx,
  lines,
  max,
  min,
  glyphWidthEm = 0.5,
}: {
  readonly text: string;
  readonly maxWidthPx: number;
  readonly lines: number;
  readonly max: number;
  readonly min: number;
  readonly glyphWidthEm?: number;
}): number => {
  const chars = Math.max(1, readingLength(text) + splitWords(text).length - 1);
  const ideal = (maxWidthPx * lines) / (chars * glyphWidthEm);
  return Math.round(Math.max(min, Math.min(max, ideal)));
};
