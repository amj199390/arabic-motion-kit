import {z} from 'zod';
import {splitWords} from '../../core/arabic/split';
import {
  accentColorSchema,
  exitFrames,
  formatSchema,
  holdSecondsSchema,
  makeCalculateMetadata,
  sec,
  themeSchema,
} from '../common';

export const quoteCardSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  quote: z.string().min(1).max(400),
  author: z.string().max(80),
  source: z.string().max(120).describe('Book, speech or date shown under the author'),
  pattern: z.boolean(),
  holdSeconds: holdSecondsSchema,
});

export type QuoteCardProps = z.infer<typeof quoteCardSchema>;

export type QuoteCardTiming = {
  readonly markIn: number;
  readonly wordsStart: number;
  readonly wordStagger: number;
  readonly ruleStart: number;
  readonly authorStart: number;
  readonly exitStart: number;
  readonly total: number;
};

export const quoteCardTiming = (props: QuoteCardProps, fps: number): QuoteCardTiming => {
  const words = splitWords(props.quote).length;
  const markIn = 0;
  const wordsStart = sec(0.35, fps);
  // Long quotes reveal faster so the intro never drags past ~3.5 s.
  const wordStagger = Math.max(
    1,
    Math.min(sec(0.12, fps), Math.floor(sec(3, fps) / Math.max(1, words))),
  );
  const ruleStart = wordsStart + Math.max(0, words - 1) * wordStagger + sec(0.35, fps);
  const authorStart = ruleStart + sec(0.2, fps);
  const introEnd =
    (props.author.trim() || props.source.trim() ? authorStart : ruleStart) + sec(0.8, fps);
  const exitStart = introEnd + sec(props.holdSeconds, fps);
  return {
    markIn,
    wordsStart,
    wordStagger,
    ruleStart,
    authorStart,
    exitStart,
    total: exitStart + exitFrames(fps),
  };
};

export const calculateQuoteCardMetadata = makeCalculateMetadata<QuoteCardProps>(
  (props, fps) => quoteCardTiming(props, fps).total,
  (props) => `quote-card-${props.format}`,
);
