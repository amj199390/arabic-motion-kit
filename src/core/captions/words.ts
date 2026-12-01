import {readingLength} from '../arabic/normalize';
import {splitWords} from '../arabic/split';
import type {Caption, Cue} from './types';

const SENTENCE_END = /[.!?\u061F\u2026\u06D4:\u061B]$/u;
const CLAUSE_END = /[,\u060C;]$/u;
const PUNCTUATION_ONLY = /^[\p{P}\p{S}]+$/u;

/** Relative time a word takes to say: its letters, plus a little for a following pause. */
const wordWeight = (word: string): number => {
  let weight = Math.max(1, readingLength(word)) + 1;
  if (SENTENCE_END.test(word)) weight += 3;
  else if (CLAUSE_END.test(word)) weight += 1.5;
  return weight;
};

export type TimedWord = {
  readonly text: string;
  readonly startMs: number;
  readonly endMs: number;
  readonly confidence?: number | null;
};

/**
 * Spread a span of time over words in proportion to their length.
 * Used when a source only has cue-level timing (SRT, plain VTT).
 */
export const distributeWordTimings = (
  words: readonly string[],
  startMs: number,
  endMs: number,
): TimedWord[] => {
  if (words.length === 0) return [];
  const span = Math.max(0, endMs - startMs);
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  const out: TimedWord[] = [];
  let cursor = startMs;
  words.forEach((text, i) => {
    const isLast = i === words.length - 1;
    const next = isLast ? endMs : cursor + (span * (weights[i] ?? 1)) / total;
    out.push({text, startMs: Math.round(cursor), endMs: Math.round(next)});
    cursor = next;
  });
  return out;
};

/**
 * Turn cues into word-level captions in Remotion's `Caption` format.
 *
 * - Cues with measured word timings keep them; others get estimated timings.
 * - Punctuation-only tokens (a lone `،` or `؟` from a transcriber) are attached to the previous word.
 * - The last word of every cue gets `pageBreakAfter: true`, so a caption page never spans two cues.
 */
export const cuesToCaptions = (cues: readonly Cue[]): {captions: Caption[]; estimated: boolean} => {
  const captions: Caption[] = [];
  let estimated = false;
  for (const cue of cues) {
    let timed: TimedWord[];
    if (cue.words && cue.words.length > 0) {
      timed = cue.words.map((w) => ({
        text: w.text.trim(),
        startMs: w.startMs,
        endMs: w.endMs,
        confidence: w.confidence,
      }));
    } else {
      estimated = true;
      timed = distributeWordTimings(splitWords(cue.text), cue.startMs, cue.endMs);
    }
    const cueStartIndex = captions.length;
    for (const word of timed) {
      if (word.text === '') continue;
      const previous = captions[captions.length - 1];
      if (PUNCTUATION_ONLY.test(word.text) && previous && captions.length > cueStartIndex) {
        captions[captions.length - 1] = {
          ...previous,
          text: previous.text + word.text,
          endMs: Math.max(previous.endMs, word.endMs),
        };
        continue;
      }
      const endMs = Math.max(word.startMs, word.endMs);
      captions.push({
        text: captions.length === 0 ? word.text : ` ${word.text}`,
        startMs: word.startMs,
        endMs,
        timestampMs: Math.round((word.startMs + endMs) / 2),
        confidence: word.confidence ?? null,
      });
    }
    const last = captions[captions.length - 1];
    if (last && captions.length > cueStartIndex)
      captions[captions.length - 1] = {...last, pageBreakAfter: true};
  }
  return {captions, estimated};
};
