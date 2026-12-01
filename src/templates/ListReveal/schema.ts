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

export const listRevealSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  title: z.string().max(80),
  items: z.array(z.string().min(1).max(120)).min(1).max(7),
  numbering: z
    .enum(['arabic', 'latin', 'none'])
    .describe('Badge digits: arabic = ١٢٣, latin = 123, none = dots'),
  itemSeconds: z.number().min(0.3).max(10).describe('Time between two items, to match narration'),
  holdSeconds: holdSecondsSchema,
});

export type ListRevealProps = z.infer<typeof listRevealSchema>;

export type ListRevealTiming = {
  readonly titleStart: number;
  readonly itemsStart: number;
  readonly itemStep: number;
  readonly exitStart: number;
  readonly total: number;
};

export const listRevealTiming = (props: ListRevealProps, fps: number): ListRevealTiming => {
  const titleStart = sec(0.15, fps);
  const itemsStart = props.title.trim() ? sec(0.8, fps) : sec(0.3, fps);
  const itemStep = sec(props.itemSeconds, fps);
  const introEnd = itemsStart + (props.items.length - 1) * itemStep + sec(0.8, fps);
  const exitStart = introEnd + sec(props.holdSeconds, fps);
  return {titleStart, itemsStart, itemStep, exitStart, total: exitStart + exitFrames(fps)};
};

export const calculateListRevealMetadata = makeCalculateMetadata<ListRevealProps>(
  (props, fps) => listRevealTiming(props, fps).total,
  (props) => `list-reveal-${props.format}`,
);
