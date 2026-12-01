import {z} from 'zod';
import {parseEmphasis} from '../../core/arabic/emphasis';
import {
  accentColorSchema,
  exitFrames,
  formatSchema,
  holdSecondsSchema,
  makeCalculateMetadata,
  sec,
  themeSchema,
} from '../common';

export const titleRevealSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  kicker: z.string().max(60).describe('Small line above the title, e.g. an episode number'),
  title: z.string().min(1).max(140).describe('Headline. Wrap words in *asterisks* to colour them'),
  subtitle: z.string().max(160),
  align: z.enum(['center', 'start']),
  pattern: z.boolean().describe('Show the geometric background pattern'),
  holdSeconds: holdSecondsSchema,
});

export type TitleRevealProps = z.infer<typeof titleRevealSchema>;

export type TitleRevealTiming = {
  readonly kickerStart: number;
  readonly wordsStart: number;
  readonly wordStagger: number;
  readonly wordDuration: number;
  readonly ruleStart: number;
  readonly subtitleStart: number;
  readonly exitStart: number;
  readonly total: number;
};

export const titleRevealTiming = (props: TitleRevealProps, fps: number): TitleRevealTiming => {
  const words = parseEmphasis(props.title).length;
  const kickerStart = sec(0.2, fps);
  const wordsStart = props.kicker.trim() ? sec(0.45, fps) : sec(0.25, fps);
  const wordStagger = Math.max(2, sec(words > 8 ? 0.09 : 0.13, fps));
  const wordDuration = sec(0.7, fps);
  const ruleStart = wordsStart + Math.max(0, words - 1) * wordStagger + sec(0.25, fps);
  const subtitleStart = ruleStart + sec(0.2, fps);
  const introEnd = (props.subtitle.trim() ? subtitleStart : ruleStart) + sec(0.8, fps);
  const exitStart = introEnd + sec(props.holdSeconds, fps);
  return {
    kickerStart,
    wordsStart,
    wordStagger,
    wordDuration,
    ruleStart,
    subtitleStart,
    exitStart,
    total: exitStart + exitFrames(fps),
  };
};

export const calculateTitleRevealMetadata = makeCalculateMetadata<TitleRevealProps>(
  (props, fps) => titleRevealTiming(props, fps).total,
  (props) => `title-reveal-${props.format}`,
);
