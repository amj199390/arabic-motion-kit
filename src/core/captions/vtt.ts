import {cleanText} from '../arabic/normalize';
import {splitWords} from '../arabic/split';
import {stripSubtitleMarkup} from './srt';
import {parseTimestamp, parseTimingLine} from './timestamps';
import type {Caption, Cue} from './types';
import {distributeWordTimings} from './words';

const INLINE_TIMESTAMP = /<((?:\d+:)?\d{1,2}:\d{1,2}\.\d{1,3})>/g;
const SKIPPED_BLOCK = /^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/;

/**
 * Karaoke-style cues carry inline timestamps: `<00:00:01.200><c>word</c>`.
 * Each stretch of text between two timestamps is spread over its own time span.
 */
const parseInlineWordTimings = (
  raw: string,
  startMs: number,
  endMs: number,
): Caption[] | undefined => {
  const marks = [...raw.matchAll(INLINE_TIMESTAMP)];
  if (marks.length === 0) return undefined;
  const pieces: {text: string; from: number; to: number}[] = [];
  let lastIndex = 0;
  let from = startMs;
  for (const mark of marks) {
    const at = parseTimestamp(mark[1] ?? '0:0');
    pieces.push({text: raw.slice(lastIndex, mark.index), from, to: at});
    lastIndex = (mark.index ?? 0) + mark[0].length;
    from = at;
  }
  pieces.push({text: raw.slice(lastIndex), from, to: endMs});
  const words: Caption[] = [];
  for (const piece of pieces) {
    const text = cleanText(stripSubtitleMarkup(piece.text));
    for (const w of distributeWordTimings(
      splitWords(text),
      piece.from,
      Math.max(piece.from, piece.to),
    )) {
      words.push({
        text: w.text,
        startMs: w.startMs,
        endMs: w.endMs,
        timestampMs: null,
        confidence: null,
      });
    }
  }
  return words.length > 0 ? words : undefined;
};

/** Parse WebVTT (.vtt), including optional karaoke inline timestamps. */
export const parseVtt = (input: string): Cue[] => {
  const blocks = input
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const trimmed = block.trim();
    if (trimmed === '' || SKIPPED_BLOCK.test(trimmed)) continue;
    const lines = trimmed.split('\n');
    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex === -1) continue;
    const timing = parseTimingLine(lines[timingIndex] ?? '');
    if (!timing) continue;
    const raw = lines.slice(timingIndex + 1).join(' ');
    const text = cleanText(stripSubtitleMarkup(raw));
    if (text === '') continue;
    const words = parseInlineWordTimings(raw, timing.startMs, timing.endMs);
    cues.push(words ? {...timing, text, words} : {...timing, text});
  }
  return cues.sort((a, b) => a.startMs - b.startMs);
};
