/**
 * Arabic text cleaning and normalisation.
 *
 * Two different jobs live here:
 * - `cleanText` prepares text for display: it never changes how a word looks.
 * - `normalizeForMatching` folds spelling variants so that two strings can be
 *   compared (for example a script line against a transcript). Never display its output.
 */

export const TATWEEL = 'ـ';

/** Harakat, superscript alef and Quranic annotation marks. */
export const DIACRITICS =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;

/** Directional formatting characters that leak in from copy-paste (LRM, RLM, ALM, embeddings, isolates). */
export const BIDI_CONTROLS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

const ZERO_WIDTH_SPACE = /[\u200B\uFEFF]/g;

export const stripTatweel = (text: string): string => text.split(TATWEEL).join('');

export const stripDiacritics = (text: string): string => text.replace(DIACRITICS, '');

export const stripBidiControls = (text: string): string => text.replace(BIDI_CONTROLS, '');

/** Collapse every run of whitespace (including NBSP and line breaks) to one space and trim. */
export const normalizeWhitespace = (text: string): string =>
  text.replace(/[\s\u00A0\u2007\u202F]+/g, ' ').trim();

export type CleanTextOptions = {
  /** Remove kashida / tatweel (ـ). Default `false`: it is a deliberate stylistic choice. */
  readonly stripTatweel?: boolean;
  /** Remove harakat. Default `false`. */
  readonly stripDiacritics?: boolean;
};

/**
 * Prepare user-supplied text for rendering: Unicode NFC, no stray bidi controls,
 * no zero-width spaces, single spaces.
 */
export const cleanText = (text: string, options: CleanTextOptions = {}): string => {
  let out = text.normalize('NFC');
  out = stripBidiControls(out).replace(ZERO_WIDTH_SPACE, '');
  if (options.stripTatweel) out = stripTatweel(out);
  if (options.stripDiacritics) out = stripDiacritics(out);
  return normalizeWhitespace(out);
};

/**
 * Fold Arabic spelling variants for comparison only:
 * diacritics and tatweel removed, alef forms → ا, alef maqsura → ي,
 * Persian/Urdu yeh and kaf → Arabic forms, Darija/Maghrebi ڭ گ ڤ ڢ ڧ پ چ → ك ف ق ب ج,
 * teh marbuta → ه, Arabic-Indic digits → ASCII.
 */
export const normalizeForMatching = (text: string): string => {
  let out = cleanText(text, {stripTatweel: true, stripDiacritics: true});
  out = out
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, 'ا')
    .replace(/\u0649/g, 'ي')
    .replace(/[\u06CC\u06D0]/g, 'ي')
    .replace(/\u06A9/g, 'ك')
    // Moroccan / Maghrebi letters used in Darija and loanwords: transcribers usually write the standard letter.
    .replace(/[\u06AD\u06AF]/g, 'ك')
    .replace(/[\u06A4\u06A2]/g, 'ف')
    .replace(/\u06A7/g, 'ق')
    .replace(/\u067E/g, 'ب')
    .replace(/\u0686/g, 'ج')
    .replace(/\u0629/g, 'ه')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  return out.toLowerCase();
};

/** Count letters for timing purposes: diacritics, tatweel, punctuation and spaces do not take time to read. */
export const readingLength = (text: string): number => {
  const bare = stripTatweel(stripDiacritics(text)).replace(/[\s\p{P}\p{S}]/gu, '');
  return [...bare].length;
};
