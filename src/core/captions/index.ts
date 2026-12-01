import {buildCaptionPages, type CaptionPage, type PageOptions} from './pages';
import {parseSrt, serializeSrt} from './srt';
import type {ParsedCaptions} from './types';
import {parseVtt} from './vtt';
import {extractCaptionArray, parseTranscriptJson} from './whisper';
import {cuesToCaptions} from './words';

export * from './pages';
export * from './srt';
export * from './timestamps';
export * from './types';
export * from './vtt';
export * from './whisper';
export * from './words';

const extensionOf = (fileName: string | undefined): string =>
  fileName ? (fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '') : '';

/**
 * Parse an .srt, .vtt or transcript .json file into word-level captions.
 * The format is taken from the file extension, falling back to sniffing the content.
 */
export const parseCaptionFile = (content: string, fileName?: string): ParsedCaptions => {
  const ext = extensionOf(fileName);
  const trimmed = content.replace(/^\uFEFF/, '').trimStart();

  if (ext === 'json' || ((ext === '' || ext === 'txt') && /^[[{]/.test(trimmed))) {
    let data: unknown;
    try {
      data = JSON.parse(trimmed);
    } catch (error) {
      throw new Error(
        `Could not parse JSON${fileName ? ` in ${fileName}` : ''}: ${(error as Error).message}`,
      );
    }
    const direct = extractCaptionArray(data);
    if (direct) {
      return {format: 'captions-json', captions: direct, estimatedWordTiming: false, cueCount: 0};
    }
    const {format, cues} = parseTranscriptJson(data);
    const {captions, estimated} = cuesToCaptions(cues);
    return {format, captions, estimatedWordTiming: estimated, cueCount: cues.length};
  }

  const isVtt = ext === 'vtt' || (ext !== 'srt' && /^WEBVTT/.test(trimmed));
  const cues = isVtt ? parseVtt(trimmed) : parseSrt(trimmed);
  if (cues.length === 0) {
    throw new Error(`No subtitle cues found${fileName ? ` in ${fileName}` : ''}.`);
  }
  const {captions, estimated} = cuesToCaptions(cues);
  return {
    format: isVtt ? 'vtt' : 'srt',
    captions,
    estimatedWordTiming: estimated,
    cueCount: cues.length,
  };
};

/** Export caption pages as SRT, e.g. to upload the same short lines to a video platform. */
export const pagesToSrt = (pages: readonly CaptionPage[]): string =>
  serializeSrt(pages.map((p) => ({startMs: p.startMs, endMs: p.endMs, text: p.text})));

/** Parse a caption file and group it into pages in one step. */
export const parseCaptionPages = (
  content: string,
  fileName?: string,
  options?: PageOptions,
): CaptionPage[] => buildCaptionPages(parseCaptionFile(content, fileName).captions, options);
