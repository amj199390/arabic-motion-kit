import {z} from 'zod';
import {cleanText} from '../arabic/normalize';
import {captionsSchema, type Caption, type CaptionSourceFormat, type Cue} from './types';

/**
 * Accepts the JSON written by:
 * - faster-whisper / openai-whisper / WhisperX: `{segments: [{start, end, text, words: [{start, end, word, probability|p|score}]}]}`
 * - a bare array of such segments
 * - whisper.cpp `--output-json`: `{transcription: [{offsets: {from, to}, text}]}`
 * - Remotion `Caption[]`, or an Arabic Motion Kit props file `{captions: Caption[]}`
 */

const whisperWordSchema = z.object({
  word: z.string().optional(),
  text: z.string().optional(),
  start: z.number().nullable().optional(),
  end: z.number().nullable().optional(),
  probability: z.number().optional(),
  p: z.number().optional(),
  score: z.number().optional(),
});

const whisperSegmentSchema = z.object({
  start: z.number(),
  end: z.number(),
  text: z.string(),
  words: z.array(whisperWordSchema).optional(),
});

const whisperDocSchema = z.object({segments: z.array(whisperSegmentSchema)});

const whisperCppSchema = z.object({
  transcription: z.array(
    z.object({
      offsets: z.object({from: z.number(), to: z.number()}),
      text: z.string(),
    }),
  ),
});

type WhisperWord = z.infer<typeof whisperWordSchema>;

const toMs = (seconds: number): number => Math.round(seconds * 1000);

/**
 * WhisperX leaves `start`/`end` empty for some tokens (numbers, symbols).
 * Fill those gaps by splitting the time between the neighbouring timed words.
 */
const fillMissingWordTimes = (
  words: readonly WhisperWord[],
  segStart: number,
  segEnd: number,
): Caption[] => {
  const times: {start: number | null; end: number | null}[] = words.map((w) => ({
    start: typeof w.start === 'number' ? w.start : null,
    end: typeof w.end === 'number' ? w.end : null,
  }));
  let i = 0;
  while (i < times.length) {
    if (times[i]?.start !== null && times[i]?.end !== null) {
      i++;
      continue;
    }
    let j = i;
    while (j < times.length && (times[j]?.start === null || times[j]?.end === null)) j++;
    const from = i > 0 ? (times[i - 1]?.end ?? segStart) : segStart;
    const to = j < times.length ? (times[j]?.start ?? segEnd) : segEnd;
    const step = (to - from) / (j - i);
    for (let k = i; k < j; k++)
      times[k] = {start: from + step * (k - i), end: from + step * (k - i + 1)};
    i = j;
  }
  return words.map((w, idx) => {
    const t = times[idx] ?? {start: segStart, end: segEnd};
    const start = t.start ?? segStart;
    const end = Math.max(start, t.end ?? segEnd);
    return {
      text: cleanText(w.word ?? w.text ?? ''),
      startMs: toMs(start),
      endMs: toMs(end),
      timestampMs: null,
      confidence: w.probability ?? w.p ?? w.score ?? null,
    };
  });
};

export type WhisperParseResult = {readonly format: CaptionSourceFormat; readonly cues: Cue[]};

/**
 * Return the caption array when `data` already is word-level captions
 * (`Caption[]` or `{captions: Caption[]}`), otherwise `null`.
 */
export const extractCaptionArray = (data: unknown): Caption[] | null => {
  const direct = captionsSchema.safeParse(data);
  if (direct.success && direct.data.length > 0) return direct.data;
  if (typeof data === 'object' && data !== null && !Array.isArray(data) && 'captions' in data) {
    const wrapped = captionsSchema.safeParse((data as {captions: unknown}).captions);
    if (wrapped.success) return wrapped.data;
  }
  return null;
};

/** Parse Whisper-family transcript JSON into cues. */
export const parseTranscriptJson = (data: unknown): WhisperParseResult => {
  const segments = Array.isArray(data)
    ? z.array(whisperSegmentSchema).safeParse(data)
    : whisperDocSchema.safeParse(data).success
      ? z.array(whisperSegmentSchema).safeParse((data as {segments: unknown}).segments)
      : null;
  if (segments?.success) {
    const cues: Cue[] = segments.data
      .map((seg) => {
        const text = cleanText(seg.text);
        const words =
          seg.words && seg.words.length > 0
            ? fillMissingWordTimes(seg.words, seg.start, seg.end)
            : undefined;
        const usable = words?.filter((w) => w.text !== '');
        return usable && usable.length > 0
          ? {startMs: toMs(seg.start), endMs: toMs(seg.end), text, words: usable}
          : {startMs: toMs(seg.start), endMs: toMs(seg.end), text};
      })
      .filter((cue) => cue.text !== '');
    return {format: 'whisper-json', cues};
  }

  const cpp = whisperCppSchema.safeParse(data);
  if (cpp.success) {
    const cues = cpp.data.transcription
      .map((t) => ({
        startMs: t.offsets.from,
        endMs: Math.max(t.offsets.from, t.offsets.to),
        text: cleanText(t.text),
      }))
      .filter((cue) => cue.text !== '');
    return {format: 'whisper-cpp-json', cues};
  }

  throw new Error(
    'Unrecognised transcript JSON. Expected Whisper segments ({segments:[...]}), whisper.cpp output ({transcription:[...]}) or a Caption[] array.',
  );
};
