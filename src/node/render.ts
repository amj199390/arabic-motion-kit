/**
 * Programmatic rendering API used by the `amk` CLI, the batch runner and the render tests.
 */
import {
  openBrowser,
  renderMedia,
  renderStill,
  selectComposition,
  type ChromiumOptions,
  type HeadlessBrowser,
  type OpenGlRenderer,
} from '@remotion/renderer';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import type {VideoConfig} from 'remotion';
import {z} from 'zod';
import {findTemplate, templateIds, type TemplateInfo} from '../templates/registry';
import {findSystemBrowser} from './browser';
import {createBundle} from './bundle';
import {stageMediaProps} from './media';
import {
  codecExtension,
  encodingFor,
  presets,
  recommendedConcurrency,
  type CodecName,
  type PresetName,
} from './presets';
import {checkVideo, ffprobeCodecName, probeVideo, type VideoInfo} from './probe';

export class PropsValidationError extends Error {
  constructor(templateId: string, details: string) {
    super(`Invalid props for ${templateId}:\n${details}`);
    this.name = 'PropsValidationError';
  }
}

export const requireTemplate = (id: string): TemplateInfo => {
  const info = findTemplate(id);
  if (!info) throw new Error(`Unknown template "${id}". Available: ${templateIds.join(', ')}`);
  return info;
};

/** Settings shared by every browser-based call. */
export type BrowserSettings = {
  readonly browserExecutable: string | null;
  readonly chromeMode: 'headless-shell' | 'chrome-for-testing';
  readonly chromiumOptions: ChromiumOptions;
};

export const browserSettings = (gl?: OpenGlRenderer | null): BrowserSettings => {
  const system = findSystemBrowser();
  return {
    browserExecutable: system?.path ?? null,
    chromeMode: system ? 'chrome-for-testing' : 'headless-shell',
    chromiumOptions: gl ? {gl} : {},
  };
};

/** Open one browser and reuse it for several renders (saves 1–3 s per job). */
export const launchBrowser = async (settings: BrowserSettings): Promise<HeadlessBrowser> =>
  openBrowser('chrome', {
    browserExecutable: settings.browserExecutable,
    chromiumOptions: settings.chromiumOptions,
    chromeMode: settings.chromeMode,
  });

/** Apply the transparent-background switch and stage local media files. */
export const prepareInputProps = (
  info: TemplateInfo,
  props: Record<string, unknown> = {},
  transparent = false,
): Record<string, unknown> => {
  const out = {...props};
  if (transparent) {
    if (!info.transparentProp) throw new Error(`${info.id} has no transparent background mode.`);
    out[info.transparentProp.key] = info.transparentProp.value;
  }
  return stageMediaProps(out);
};

/** Resolve the composition (default props + input props + calculateMetadata) and validate it. */
export const resolveComposition = async (args: {
  readonly serveUrl: string;
  readonly info: TemplateInfo;
  readonly inputProps: Record<string, unknown>;
  readonly settings: BrowserSettings;
  readonly browser?: HeadlessBrowser;
}): Promise<VideoConfig> => {
  // Validate first with the composition's own defaults filled in by Remotion.
  const composition = await selectComposition({
    serveUrl: args.serveUrl,
    id: args.info.id,
    inputProps: args.inputProps,
    browserExecutable: args.settings.browserExecutable,
    chromeMode: args.settings.chromeMode,
    chromiumOptions: args.settings.chromiumOptions,
    puppeteerInstance: args.browser,
    logLevel: 'error',
  });
  const parsed = args.info.schema.safeParse(composition.props);
  if (!parsed.success) throw new PropsValidationError(args.info.id, z.prettifyError(parsed.error));
  return composition;
};

export type RenderProgress = {
  readonly progress: number;
  readonly renderedFrames: number;
  readonly encodedFrames: number;
  readonly totalFrames: number;
  readonly stage: string;
};

export type RenderVideoOptions = {
  readonly template: string;
  readonly props?: Record<string, unknown>;
  /** Output file. The extension is fixed up to match the codec. */
  readonly output: string;
  readonly preset?: PresetName;
  readonly codec?: CodecName;
  readonly transparent?: boolean;
  readonly concurrency?: number;
  readonly gl?: OpenGlRenderer | null;
  /** Inclusive frame range, e.g. [0, 59]. */
  readonly frameRange?: readonly [number, number];
  /** Override the preset's scale. */
  readonly scale?: number;
  /** Probe the result with FFprobe and fail on mismatches. Default true. */
  readonly verify?: boolean;
  /** Draw the safe-area overlay (for checking placement, not for publishing). */
  readonly guides?: boolean;
  readonly serveUrl?: string;
  readonly browser?: HeadlessBrowser;
  readonly onProgress?: (p: RenderProgress) => void;
};

/** Environment variables passed into the bundle. */
const envFor = (guides: boolean | undefined): Record<string, string> =>
  guides ? {REMOTION_AMK_GUIDES: '1'} : {};

export type RenderVideoResult = {
  readonly output: string;
  readonly template: string;
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly frames: number;
  readonly renderSeconds: number;
  readonly framesPerSecond: number;
  readonly concurrency: number;
  readonly info: VideoInfo | null;
  readonly problems: string[];
};

const withExtension = (file: string, codec: CodecName): string => {
  const ext = `.${codecExtension[codec]}`;
  return path.extname(file).toLowerCase() === ext
    ? file
    : `${file.replace(/\.[a-z0-9]+$/i, '')}${ext}`;
};

export const renderVideo = async (options: RenderVideoOptions): Promise<RenderVideoResult> => {
  const info = requireTemplate(options.template);
  const preset = presets[options.preset ?? 'standard'];
  const transparent = options.transparent ?? false;
  const codec: CodecName = options.codec ?? (transparent ? 'prores' : 'h264');
  const encoding = encodingFor(codec, preset, transparent);
  const settings = browserSettings(options.gl);
  const inputProps = prepareInputProps(info, options.props, transparent);
  const serveUrl = options.serveUrl ?? (await createBundle()).serveUrl;
  const composition = await resolveComposition({
    serveUrl,
    info,
    inputProps,
    settings,
    browser: options.browser,
  });

  const output = path.resolve(withExtension(options.output, codec));
  mkdirSync(path.dirname(output), {recursive: true});
  const concurrency = options.concurrency ?? recommendedConcurrency();
  const scale = options.scale ?? (codec === 'gif' ? Math.min(preset.scale, 0.5) : preset.scale);
  const everyNthFrame = codec === 'gif' ? 2 : 1;
  const [first, last] = options.frameRange ?? [0, composition.durationInFrames - 1];
  const frames = Math.floor((last - first) / everyNthFrame) + 1;

  const started = Date.now();
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    envVariables: envFor(options.guides),
    codec,
    outputLocation: output,
    overwrite: true,
    imageFormat: encoding.imageFormat,
    ...(encoding.pixelFormat ? {pixelFormat: encoding.pixelFormat} : {}),
    ...(encoding.proResProfile ? {proResProfile: encoding.proResProfile} : {}),
    ...(encoding.crf !== undefined ? {crf: encoding.crf} : {}),
    ...(encoding.x264Preset ? {x264Preset: encoding.x264Preset} : {}),
    ...(encoding.jpegQuality !== undefined && encoding.imageFormat === 'jpeg'
      ? {jpegQuality: encoding.jpegQuality}
      : {}),
    ...(options.frameRange ? {frameRange: [first, last] as [number, number]} : {}),
    everyNthFrame,
    // Tagged BT.709, limited range (yuv420p): what YouTube, Instagram and TikTok expect.
    // Without it the file is full-range yuvj420p, which some players show washed out.
    ...(codec === 'gif' ? {} : {colorSpace: 'bt709' as const}),
    scale,
    concurrency,
    browserExecutable: settings.browserExecutable,
    chromeMode: settings.chromeMode,
    chromiumOptions: settings.chromiumOptions,
    puppeteerInstance: options.browser,
    logLevel: 'error',
    onProgress: (p) =>
      options.onProgress?.({
        progress: p.progress,
        renderedFrames: p.renderedFrames,
        encodedFrames: p.encodedFrames,
        totalFrames: frames,
        stage: p.stitchStage,
      }),
  });
  const renderSeconds = (Date.now() - started) / 1000;

  let probed: VideoInfo | null = null;
  let problems: string[] = [];
  if (options.verify ?? true) {
    probed = await probeVideo(output);
    const fps = composition.fps / everyNthFrame;
    problems = checkVideo(probed, {
      width: Math.round(composition.width * scale),
      height: Math.round(composition.height * scale),
      fps: codec === 'gif' ? undefined : fps,
      durationSeconds: codec === 'gif' ? undefined : frames / fps,
      codec: ffprobeCodecName[codec],
      alpha: codec === 'gif' ? undefined : transparent,
      minBytes: 1024,
    });
  }

  return {
    output,
    template: info.id,
    width: Math.round(composition.width * scale),
    height: Math.round(composition.height * scale),
    // Output frame rate: GIFs keep every second frame.
    fps: composition.fps / everyNthFrame,
    frames,
    renderSeconds,
    framesPerSecond: frames / Math.max(0.001, renderSeconds),
    concurrency,
    info: probed,
    problems,
  };
};

export type RenderStillOptions = {
  readonly template: string;
  readonly props?: Record<string, unknown>;
  readonly output: string;
  /** Frame number, a percentage such as "50%", or "end". Default "end" minus the exit animation. */
  readonly frame?: number | string;
  readonly scale?: number;
  readonly transparent?: boolean;
  readonly gl?: OpenGlRenderer | null;
  /** Draw the safe-area overlay. */
  readonly guides?: boolean;
  readonly serveUrl?: string;
  readonly browser?: HeadlessBrowser;
};

/** Turn "50%", "end" or a number into a frame index within [0, duration - 1]. */
export const resolveFrame = (
  frame: number | string | undefined,
  durationInFrames: number,
  fps: number,
): number => {
  const lastFrame = Math.max(0, durationInFrames - 1);
  let value: number;
  if (frame === undefined)
    value = durationInFrames - Math.round(0.6 * fps); // fully built, before the exit
  else if (typeof frame === 'number') value = frame;
  else if (frame === 'end') value = lastFrame;
  else if (/^\d+(\.\d+)?%$/.test(frame)) value = Math.round((parseFloat(frame) / 100) * lastFrame);
  else if (/^\d+$/.test(frame)) value = Number(frame);
  else throw new Error(`Invalid frame "${frame}". Use a number, a percentage like 50%, or "end".`);
  return Math.min(lastFrame, Math.max(0, Math.round(value)));
};

export const renderStillImage = async (
  options: RenderStillOptions,
): Promise<{output: string; frame: number; width: number; height: number; seconds: number}> => {
  const info = requireTemplate(options.template);
  const settings = browserSettings(options.gl);
  const inputProps = prepareInputProps(info, options.props, options.transparent);
  const serveUrl = options.serveUrl ?? (await createBundle()).serveUrl;
  const composition = await resolveComposition({
    serveUrl,
    info,
    inputProps,
    settings,
    browser: options.browser,
  });
  const frame = resolveFrame(options.frame, composition.durationInFrames, composition.fps);
  const output = path.resolve(
    options.output.match(/\.(png|jpe?g|webp)$/i) ? options.output : `${options.output}.png`,
  );
  const imageFormat = /\.jpe?g$/i.test(output) ? 'jpeg' : /\.webp$/i.test(output) ? 'webp' : 'png';
  mkdirSync(path.dirname(output), {recursive: true});
  const scale = options.scale ?? 1;
  const started = Date.now();
  await renderStill({
    serveUrl,
    composition,
    inputProps,
    envVariables: envFor(options.guides),
    output,
    frame,
    imageFormat,
    scale,
    overwrite: true,
    browserExecutable: settings.browserExecutable,
    chromeMode: settings.chromeMode,
    chromiumOptions: settings.chromiumOptions,
    puppeteerInstance: options.browser,
    logLevel: 'error',
  });
  return {
    output,
    frame,
    width: Math.round(composition.width * scale),
    height: Math.round(composition.height * scale),
    seconds: (Date.now() - started) / 1000,
  };
};
