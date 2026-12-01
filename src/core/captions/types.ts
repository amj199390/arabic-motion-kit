import {z} from 'zod';

/**
 * One timed token. Identical in shape to Remotion's `Caption` type from
 * `@remotion/captions`, so arrays can be passed between the two freely.
 *
 * Following Remotion's convention, every word except the first carries a
 * leading space in `text`.
 */
export const captionSchema = z.object({
  text: z.string(),
  startMs: z.number().min(0),
  endMs: z.number().min(0),
  timestampMs: z.number().nullable(),
  confidence: z.number().nullable(),
  pageBreakAfter: z.boolean().optional(),
});

export type Caption = z.infer<typeof captionSchema>;

export const captionsSchema = z.array(captionSchema);

/** A subtitle cue (one SRT/VTT block or one transcription segment). */
export type Cue = {
  readonly startMs: number;
  readonly endMs: number;
  readonly text: string;
  /** Word timings when the source has them (Whisper word timestamps, karaoke VTT). */
  readonly words?: readonly Caption[];
};

export type CaptionSourceFormat =
  'srt' | 'vtt' | 'whisper-json' | 'whisper-cpp-json' | 'captions-json';

export type ParsedCaptions = {
  readonly format: CaptionSourceFormat;
  /** Word-level captions, ready for the KineticCaptions template. */
  readonly captions: Caption[];
  /** `true` when word timings were estimated from cue timings rather than measured. */
  readonly estimatedWordTiming: boolean;
  readonly cueCount: number;
};
