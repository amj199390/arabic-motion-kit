import {splitWords} from './split';

export type EmphasisWord = {readonly text: string; readonly emphasized: boolean};

/** `*` at the start of a word, optionally after opening punctuation such as « or (. */
const OPEN = /^([^*\p{L}\p{N}]*)\*(?=.)/u;
/** `*` at the end of a word, optionally before closing punctuation such as . ، ؟ ». */
const CLOSE = /(?<=.)\*([^*\p{L}\p{N}]*)$/u;

/**
 * Split text into words and mark the ones wrapped in asterisks.
 *
 * `اصنع *فيديو عربي* بسهولة.` → اصنع, **فيديو**, **عربي**, بسهولة.
 * Punctuation next to a marker is kept: `*حصد*.` → **حصد.**
 * A marker that is never closed is kept as a literal character.
 */
export const parseEmphasis = (text: string): EmphasisWord[] => {
  const words = splitWords(text);
  const out: EmphasisWord[] = [];
  let inside = false;
  for (const raw of words) {
    let word = raw;
    let opens = false;
    let closes = false;
    if (!inside) {
      const m = OPEN.exec(word);
      if (m) {
        opens = true;
        word = (m[1] ?? '') + word.slice(m[0].length);
      }
    }
    if (inside || opens) {
      const m = CLOSE.exec(word);
      if (m) {
        closes = true;
        word = word.slice(0, m.index) + (m[1] ?? '');
      }
    }
    out.push({text: word, emphasized: inside || opens});
    if (opens) inside = true;
    if (closes) inside = false;
  }
  // An unclosed marker means the asterisk was meant literally.
  if (inside) return words.map((w) => ({text: w, emphasized: false}));
  return out;
};

/** The text without emphasis markers. */
export const stripEmphasis = (text: string): string =>
  parseEmphasis(text)
    .map((w) => w.text)
    .join(' ');
