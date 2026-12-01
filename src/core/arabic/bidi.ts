/**
 * Word-level bidi grouping.
 *
 * Templates animate each word as an inline-block. The browser's bidi algorithm treats
 * an inline-block as a neutral object, so a run of two or more words written in the
 * other script keeps its logical order instead of being reversed:
 * "حتى les mots" in a right-to-left line would show as «mots les حتى».
 *
 * `groupBidiRuns` finds those runs so a template can wrap each one in its own
 * inline-block with the run's direction. Inside it the words are laid out in the right
 * order, and the run as a whole sits at the right place in the line.
 */
import {firstStrongDirection, type Direction} from './direction';

export type BidiGroup<T> = {
  /** Direction of the run. Equal to the base direction for ordinary words. */
  readonly direction: Direction;
  /** Items in logical order, with their index in the original list. */
  readonly items: readonly {readonly item: T; readonly index: number}[];
};

const HAS_DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;

/**
 * Resolve each word's direction at word level, following the Unicode bidi rules that matter here:
 * - a word with a strong letter takes that letter's direction;
 * - a number right after a left-to-right word joins it (rule W7: "Remotion 4");
 * - a neutral word between two words of the same direction takes that direction (rule N1);
 * - anything else takes the base direction.
 */
export const resolveWordDirections = (texts: readonly string[], base: Direction): Direction[] => {
  const strong = texts.map((t) => firstStrongDirection(t));
  const nearest = (from: number, step: 1 | -1): Direction | null => {
    for (let i = from + step; i >= 0 && i < strong.length; i += step) {
      const d = strong[i];
      if (d) return d;
    }
    return null;
  };
  return texts.map((text, i) => {
    const own = strong[i];
    if (own) return own;
    const before = nearest(i, -1);
    const after = nearest(i, 1);
    if (HAS_DIGIT.test(text) && before === 'ltr') return 'ltr';
    if (before && before === after) return before;
    return base;
  });
};

/** Group consecutive words that run against the base direction. Other words stay alone. */
export const groupBidiRuns = <T>(
  items: readonly T[],
  textOf: (item: T) => string,
  base: Direction,
): BidiGroup<T>[] => {
  const directions = resolveWordDirections(items.map(textOf), base);
  const groups: {direction: Direction; items: {item: T; index: number}[]}[] = [];
  items.forEach((item, index) => {
    const direction = directions[index] ?? base;
    const last = groups[groups.length - 1];
    if (direction !== base && last && last.direction === direction) last.items.push({item, index});
    else groups.push({direction, items: [{item, index}]});
  });
  return groups;
};
