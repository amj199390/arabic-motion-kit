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

export const lowerThirdSchema = z.object({
  format: formatSchema,
  theme: themeSchema,
  accentColor: accentColorSchema,
  name: z.string().min(1).max(60).describe('Main line, usually a person'),
  role: z.string().max(90).describe('Second line: role, organisation or place'),
  position: z
    .enum(['auto', 'right', 'left'])
    .describe('auto = right for Arabic, left for Latin text'),
  background: z
    .enum(['theme', 'transparent'])
    .describe('transparent = overlay for your editor (render as ProRes 4444 or WebM)'),
  holdSeconds: holdSecondsSchema,
});

export type LowerThirdProps = z.infer<typeof lowerThirdSchema>;

export type LowerThirdTiming = {
  readonly barIn: number;
  readonly plateIn: number;
  readonly nameIn: number;
  readonly roleIn: number;
  readonly exitStart: number;
  readonly total: number;
};

export const lowerThirdTiming = (props: LowerThirdProps, fps: number): LowerThirdTiming => {
  const barIn = sec(0.1, fps);
  const plateIn = sec(0.3, fps);
  const nameIn = sec(0.5, fps);
  const roleIn = sec(0.75, fps);
  const introEnd = (props.role.trim() ? roleIn : nameIn) + sec(0.6, fps);
  const exitStart = introEnd + sec(props.holdSeconds, fps);
  return {
    barIn,
    plateIn,
    nameIn,
    roleIn,
    exitStart,
    total: exitStart + exitFrames(fps) + sec(0.2, fps),
  };
};

export const calculateLowerThirdMetadata = makeCalculateMetadata<LowerThirdProps>(
  (props, fps) => lowerThirdTiming(props, fps).total,
  (props) => `lower-third-${props.format}`,
);
