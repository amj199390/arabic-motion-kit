/**
 * Shared, React-free pieces of every template: output formats, common prop schemas,
 * and the `calculateMetadata` factory that sizes and times a composition from its props.
 */
import {zColor} from '@remotion/zod-types';
import type {CalculateMetadataFunction} from 'remotion';
import {z} from 'zod';
import {themeNames} from '../theme/themes';

export const FPS = 30;

export const formats = ['landscape', 'portrait', 'square'] as const;
export type Format = (typeof formats)[number];

export const FORMAT_SIZES: Record<Format, {readonly width: number; readonly height: number}> = {
  landscape: {width: 1920, height: 1080},
  portrait: {width: 1080, height: 1920},
  square: {width: 1080, height: 1080},
};

export const formatSchema = z
  .enum(formats)
  .describe('Output frame: landscape 16:9, portrait 9:16, square 1:1');
export const themeSchema = z.enum(themeNames).describe('Colour and font preset');
export const accentColorSchema = zColor()
  .optional()
  .describe('Brand colour that replaces the theme accent');
export const holdSecondsSchema = z
  .number()
  .min(0.5)
  .max(60)
  .describe('Seconds the finished layout stays on screen');

/** Frames used by the shared exit animation at the end of each template. */
export const exitFrames = (fps: number): number => Math.round(0.45 * fps);

export const sec = (seconds: number, fps: number): number => Math.round(seconds * fps);

type WithFormat = Record<string, unknown> & {readonly format: Format};

/**
 * Build a `calculateMetadata` function: dimensions come from `format`,
 * duration from the template's own timing function.
 */
export const makeCalculateMetadata =
  <T extends WithFormat>(
    durationInFrames: (props: T, fps: number) => number,
    outName: (props: T) => string,
  ): CalculateMetadataFunction<T> =>
  ({props}) => {
    const size = FORMAT_SIZES[props.format] ?? FORMAT_SIZES.landscape;
    return {
      ...size,
      fps: FPS,
      durationInFrames: Math.max(1, Math.round(durationInFrames(props, FPS))),
      defaultOutName: outName(props),
    };
  };
