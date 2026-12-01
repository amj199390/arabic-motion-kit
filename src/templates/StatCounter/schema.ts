import {z} from 'zod';
import {
  accentColorSchema,
  exitFrames,
  formatSchema,
  holdSecondsSchema,
  makeCalculateMetadata,
  sec,
  themeSchema,
} from '../common';

export const statCounterSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  value: z.number().finite().describe('Number to count up to'),
  from: z.number().finite().describe('Number to count from'),
  decimals: z.number().int().min(0).max(4),
  prefix: z.string().max(12).describe('Shown before the number in reading order, e.g. $ or +'),
  suffix: z.string().max(24).describe('Shown after the number in reading order, e.g. ٪ or مليون'),
  label: z.string().max(100),
  note: z.string().max(140).describe('Small print: source or date'),
  digits: z.enum(['arabic', 'latin']).describe('arabic = ٠١٢٣, latin = 0123'),
  ring: z.boolean().describe('Draw a progress ring around the number'),
  ringMax: z
    .number()
    .positive()
    .describe('Value at which the ring is full, e.g. 100 for percentages'),
  countSeconds: z.number().min(0.3).max(10),
  holdSeconds: holdSecondsSchema,
});

export type StatCounterProps = z.infer<typeof statCounterSchema>;

export type StatCounterTiming = {
  readonly countStart: number;
  readonly countEnd: number;
  readonly labelStart: number;
  readonly exitStart: number;
  readonly total: number;
};

export const statCounterTiming = (props: StatCounterProps, fps: number): StatCounterTiming => {
  const countStart = sec(0.3, fps);
  const countEnd = countStart + sec(props.countSeconds, fps);
  const labelStart = countStart + sec(0.35, fps);
  const exitStart = Math.max(countEnd, labelStart + sec(0.8, fps)) + sec(props.holdSeconds, fps);
  return {countStart, countEnd, labelStart, exitStart, total: exitStart + exitFrames(fps)};
};

export const calculateStatCounterMetadata = makeCalculateMetadata<StatCounterProps>(
  (props, fps) => statCounterTiming(props, fps).total,
  (props) => `stat-counter-${props.format}`,
);
