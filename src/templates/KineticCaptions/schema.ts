import {z} from 'zod';
import {captionsEndMs} from '../../core/captions/pages';
import {captionsSchema} from '../../core/captions/types';
import {accentColorSchema, formatSchema, makeCalculateMetadata, sec, themeSchema} from '../common';

/** Animated caption presets. */
export const captionStyles = ['pill', 'karaoke', 'underline', 'color', 'boxed', 'reveal'] as const;
export type CaptionStyle = (typeof captionStyles)[number];

export const kineticCaptionsSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  captions: captionsSchema.describe(
    'Word-level captions (Remotion Caption format). Create them with `amk captions`',
  ),
  style: z
    .enum(captionStyles)
    .describe(
      'pill = accent box on the spoken word · karaoke = accent fills each word from the reading side · underline = bar under the spoken word · color = spoken word in accent · boxed = page on a solid plate · reveal = words appear as spoken',
    ),
  position: z.enum(['bottom', 'center', 'top']),
  maxWordsPerPage: z.number().int().min(1).max(12),
  maxCharsPerPage: z.number().int().min(6).max(80),
  background: z.enum(['theme', 'transparent', 'video']),
  videoSrc: z
    .string()
    .describe('Background video: a file in public/ or an https URL. Used when background = video'),
  audioSrc: z.string().describe('Optional audio track: a file in public/ or an https URL'),
  tailSeconds: z.number().min(0).max(10).describe('Extra time after the last word'),
});

export type KineticCaptionsProps = z.infer<typeof kineticCaptionsSchema>;

export const kineticCaptionsDuration = (props: KineticCaptionsProps, fps: number): number =>
  Math.max(
    sec(1, fps),
    Math.ceil((captionsEndMs(props.captions) / 1000) * fps) + sec(props.tailSeconds, fps),
  );

export const calculateKineticCaptionsMetadata = makeCalculateMetadata<KineticCaptionsProps>(
  kineticCaptionsDuration,
  (props) => `kinetic-captions-${props.format}`,
);
