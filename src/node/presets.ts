/**
 * Render presets and output codecs, tuned for laptops with integrated graphics.
 *
 * The templates are CSS and SVG only, so frames are rasterised by Chrome on the CPU;
 * the main costs are the number of pixels (scale), the JPEG quality of captured
 * frames and the x264 preset. See docs/en/performance.md for measurements.
 */
import os from 'node:os';

export const presetNames = ['draft', 'standard', 'final'] as const;
export type PresetName = (typeof presetNames)[number];

export type X264Preset =
  'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower';

export type RenderPreset = {
  readonly name: PresetName;
  readonly description: string;
  /** Output scale. 0.5 renders a 1920×1080 composition at 960×540. */
  readonly scale: number;
  readonly crf: number;
  readonly x264Preset: X264Preset;
  readonly jpegQuality: number;
};

export const presets: Record<PresetName, RenderPreset> = {
  draft: {
    name: 'draft',
    description: 'Half resolution, fast encode. For checking timing and layout.',
    scale: 0.5,
    crf: 28,
    x264Preset: 'veryfast',
    jpegQuality: 70,
  },
  standard: {
    name: 'standard',
    description: 'Full resolution, good quality. The default for publishing to social platforms.',
    scale: 1,
    crf: 20,
    x264Preset: 'faster',
    jpegQuality: 88,
  },
  final: {
    name: 'final',
    description:
      'Full resolution, highest quality, slower encode. For masters and further editing.',
    scale: 1,
    crf: 16,
    x264Preset: 'slow',
    jpegQuality: 95,
  },
};

export const codecNames = ['h264', 'prores', 'vp9', 'gif'] as const;
export type CodecName = (typeof codecNames)[number];

export const codecExtension: Record<CodecName, string> = {
  h264: 'mp4',
  prores: 'mov',
  vp9: 'webm',
  gif: 'gif',
};

export type EncodingSettings = {
  readonly codec: CodecName;
  readonly imageFormat: 'jpeg' | 'png';
  readonly pixelFormat?: 'yuv420p' | 'yuva420p' | 'yuva444p10le';
  readonly proResProfile?: '4444' | 'hq';
  readonly crf?: number;
  readonly x264Preset?: X264Preset;
  readonly jpegQuality?: number;
};

/**
 * Encoder settings for a codec and preset.
 * Transparent output needs PNG frames and an alpha pixel format: ProRes 4444 (.mov) or VP9 (.webm).
 */
export const encodingFor = (
  codec: CodecName,
  preset: RenderPreset,
  transparent: boolean,
): EncodingSettings => {
  if (transparent && (codec === 'h264' || codec === 'gif')) {
    throw new Error(
      `${codec} cannot store transparency. Use --codec prores (.mov) or --codec vp9 (.webm).`,
    );
  }
  switch (codec) {
    case 'h264':
      return {
        codec,
        imageFormat: 'jpeg',
        pixelFormat: 'yuv420p',
        crf: preset.crf,
        x264Preset: preset.x264Preset,
        jpegQuality: preset.jpegQuality,
      };
    case 'prores':
      return transparent
        ? {codec, imageFormat: 'png', pixelFormat: 'yuva444p10le', proResProfile: '4444'}
        : {
            codec,
            imageFormat: 'jpeg',
            proResProfile: 'hq',
            jpegQuality: Math.max(90, preset.jpegQuality),
          };
    case 'vp9':
      return transparent
        ? {codec, imageFormat: 'png', pixelFormat: 'yuva420p', crf: Math.min(40, preset.crf + 12)}
        : {
            codec,
            imageFormat: 'jpeg',
            crf: Math.min(40, preset.crf + 12),
            jpegQuality: preset.jpegQuality,
          };
    case 'gif':
      return {codec, imageFormat: 'png'};
  }
};

/**
 * Default number of frames rendered in parallel.
 *
 * These templates are cheap to lay out but every frame is rasterised and captured
 * by Chrome's single GPU process, so extra tabs mostly wait for each other. On the
 * reference laptop (i7-10610U, Intel UHD) 1–2 tabs were fastest and 4–8 were
 * 10–20 % slower, with both hardware (ANGLE) and software (SwiftShader) OpenGL.
 * See docs/en/performance.md. `amk benchmark` measures other machines.
 *
 * 2 tabs, or 1 on a single-core machine or below 4 GB of RAM.
 */
export const recommendedConcurrency = (
  logicalCores: number = os.cpus().length,
  totalMemBytes: number = os.totalmem(),
): number => {
  if (logicalCores < 2 || totalMemBytes < 4 * 1024 ** 3) return 1;
  return 2;
};
