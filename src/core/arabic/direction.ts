/**
 * Text direction helpers.
 *
 * Arabic captions often start with a Latin brand name or a number, so the
 * direction of a line is decided by counting words rather than by reading the
 * first character.
 */

export type Direction = 'rtl' | 'ltr';

/** Hebrew, Arabic, Syriac, Thaana, NKo, Samaritan, Mandaic, Arabic Extended and presentation forms. */
export const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/** Strong left-to-right letters: Latin (incl. accented), Greek, Cyrillic. */
export const LTR_CHAR = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/;

export const hasRtlChars = (text: string): boolean => RTL_CHAR.test(text);
export const hasLtrChars = (text: string): boolean => LTR_CHAR.test(text);

/** Direction of the first strong character, or `null` when the text has none (digits, punctuation). */
export const firstStrongDirection = (text: string): Direction | null => {
  for (const ch of text) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LTR_CHAR.test(ch)) return 'ltr';
  }
  return null;
};

/**
 * Decide the base direction of a line from its words.
 *
 * - More right-to-left words than left-to-right words → `rtl`.
 * - More left-to-right words → `ltr`.
 * - A tie is broken by the first strong character.
 * - Text with no strong characters at all (e.g. "2026") uses `fallback`.
 */
export const detectDirection = (
  input: string | readonly string[],
  fallback: Direction = 'rtl',
): Direction => {
  const words = typeof input === 'string' ? input.split(/\s+/).filter(Boolean) : input;
  let rtl = 0;
  let ltr = 0;
  for (const word of words) {
    const dir = firstStrongDirection(word);
    if (dir === 'rtl') rtl++;
    else if (dir === 'ltr') ltr++;
  }
  if (rtl > ltr) return 'rtl';
  if (ltr > rtl) return 'ltr';
  if (rtl === 0) return fallback;
  return firstStrongDirection(words.join(' ')) ?? fallback;
};

/** CSS `text-align` value for the start of a line in the given direction. */
export const startAlign = (dir: Direction): 'right' | 'left' => (dir === 'rtl' ? 'right' : 'left');

/** CSS `transform-origin` keyword for the side a line starts on. */
export const startSide = (dir: Direction): 'right' | 'left' => (dir === 'rtl' ? 'right' : 'left');

/** +1 when the reading direction moves towards +x (LTR), -1 for RTL. Useful for slide-in offsets. */
export const readingSign = (dir: Direction): 1 | -1 => (dir === 'rtl' ? -1 : 1);
