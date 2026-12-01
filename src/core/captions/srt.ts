import {cleanText} from '../arabic/normalize';
import {formatSrtTimestamp, parseTimingLine} from './timestamps';
import type {Cue} from './types';

const normalizeNewlines = (input: string): string =>
  input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

/** Remove HTML-like tags (`<i>`, `<font>`) and ASS override blocks (`{\an8}`). */
export const stripSubtitleMarkup = (text: string): string =>
  text.replace(/<[^>]*>/g, '').replace(/\{\\[^}]*\}/g, '');

/**
 * Parse SubRip (.srt). Tolerates a BOM, CRLF line endings, missing index lines,
 * `.` instead of `,` in timestamps and extra blank lines.
 */
export const parseSrt = (input: string): Cue[] => {
  const blocks = normalizeNewlines(input).split(/\n[ \t]*\n/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex === -1) continue;
    const timing = parseTimingLine(lines[timingIndex] ?? '');
    if (!timing) continue;
    const text = cleanText(stripSubtitleMarkup(lines.slice(timingIndex + 1).join(' ')));
    if (text === '') continue;
    cues.push({...timing, text});
  }
  return cues.sort((a, b) => a.startMs - b.startMs);
};

/** Serialise cues back to SubRip. */
export const serializeSrt = (cues: readonly Pick<Cue, 'startMs' | 'endMs' | 'text'>[]): string =>
  cues
    .map(
      (cue, i) =>
        `${i + 1}\n${formatSrtTimestamp(cue.startMs)} --> ${formatSrtTimestamp(cue.endMs)}\n${cue.text}\n`,
    )
    .join('\n');
