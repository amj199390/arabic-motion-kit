import {detectDirection, firstStrongDirection, type Direction} from '../arabic/direction';
import type {Caption} from './types';

export type PageWord = {
  readonly text: string;
  readonly startMs: number;
  readonly endMs: number;
};

export type CaptionPage = {
  /** When the first word starts. */
  readonly startMs: number;
  /** When the page leaves the screen (last word end + linger, cut short by the next page). */
  readonly endMs: number;
  readonly words: readonly PageWord[];
  readonly text: string;
  readonly direction: Direction;
};

export type PageOptions = {
  /** Maximum words on one page. Default 4. */
  readonly maxWords?: number;
  /** Maximum characters on one page, spaces included. Default 26. */
  readonly maxChars?: number;
  /** Start a new page when the silence between two words is longer than this. Default 700 ms. */
  readonly maxGapMs?: number;
  /** How long a page stays after its last word ends, if the next page has not started. Default 500 ms. */
  readonly lingerMs?: number;
  /** Start a new page after sentence-ending punctuation (. ! ? ؟ …). Default `true`. */
  readonly breakOnPunctuation?: boolean;
  /**
   * Direction of the transcript as a whole, used for pages that mix scripts.
   * Default: detected from all words.
   */
  readonly baseDirection?: Direction;
};

const SENTENCE_END = /[.!?\u061F\u2026\u06D4]$/u;

/**
 * Group word-level captions into short pages for word-by-word ("TikTok style") display.
 * Captions must be word-level; use `cuesToCaptions` first for SRT/VTT input.
 */
export const buildCaptionPages = (
  captions: readonly Caption[],
  options: PageOptions = {},
): CaptionPage[] => {
  const {
    maxWords = 4,
    maxChars = 26,
    maxGapMs = 700,
    lingerMs = 500,
    breakOnPunctuation = true,
  } = options;
  const sorted = [...captions]
    .filter((c) => c.text.trim() !== '')
    .sort((a, b) => a.startMs - b.startMs);

  const groups: PageWord[][] = [];
  let current: PageWord[] = [];
  let chars = 0;
  let breakBefore = false;

  for (const caption of sorted) {
    const word: PageWord = {
      text: caption.text.trim(),
      startMs: caption.startMs,
      endMs: Math.max(caption.startMs, caption.endMs),
    };
    const previous = current[current.length - 1];
    const extraChars = current.length === 0 ? word.text.length : word.text.length + 1;
    const gapTooLong = previous !== undefined && word.startMs - previous.endMs > maxGapMs;
    const tooMany = current.length >= maxWords;
    const tooLong = current.length > 0 && chars + extraChars > maxChars;
    if (current.length > 0 && (breakBefore || gapTooLong || tooMany || tooLong)) {
      groups.push(current);
      current = [];
      chars = 0;
    }
    current.push(word);
    chars += current.length === 1 ? word.text.length : word.text.length + 1;
    breakBefore =
      caption.pageBreakAfter === true || (breakOnPunctuation && SENTENCE_END.test(word.text));
  }
  if (current.length > 0) groups.push(current);

  // Code-switching (Darija with French, Arabic with English): a page that mixes both
  // scripts belongs to the surrounding sentence, so it takes the transcript's direction.
  // A page written entirely in one script keeps its own.
  const baseDirection = options.baseDirection ?? detectDirection(sorted.map((c) => c.text.trim()));

  return groups.map((words, i) => {
    const first = words[0] as PageWord;
    const last = words[words.length - 1] as PageWord;
    const nextStart = groups[i + 1]?.[0]?.startMs ?? Number.POSITIVE_INFINITY;
    const texts = words.map((w) => w.text);
    const mixed =
      texts.some((t) => firstStrongDirection(t) === 'rtl') &&
      texts.some((t) => firstStrongDirection(t) === 'ltr');
    return {
      startMs: first.startMs,
      endMs: Math.max(last.endMs, Math.min(nextStart, last.endMs + lingerMs)),
      words,
      text: texts.join(' '),
      direction: mixed ? baseDirection : detectDirection(texts, baseDirection),
    };
  });
};

/** The page on screen at `timeMs`, or `null` between pages. */
export const findActivePage = (
  pages: readonly CaptionPage[],
  timeMs: number,
): CaptionPage | null => {
  let lo = 0;
  let hi = pages.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const page = pages[mid] as CaptionPage;
    if (timeMs < page.startMs) hi = mid - 1;
    else if (timeMs >= page.endMs) lo = mid + 1;
    else return page;
  }
  return null;
};

/**
 * Index of the word being spoken: the last word that has started.
 * It stays highlighted through short pauses. `-1` before the first word.
 */
export const findActiveWordIndex = (page: CaptionPage, timeMs: number): number => {
  let index = -1;
  page.words.forEach((word, i) => {
    if (word.startMs <= timeMs) index = i;
  });
  return index;
};

/** Total duration covered by a caption array, in milliseconds. */
export const captionsEndMs = (captions: readonly Caption[]): number =>
  captions.reduce((max, c) => Math.max(max, c.endMs), 0);
