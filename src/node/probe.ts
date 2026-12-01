/**
 * Inspect rendered files with FFprobe and check them against expectations.
 * Uses the system `ffprobe`, or the copy bundled with Remotion when there is none.
 */
import {execFile} from 'node:child_process';
import {statSync} from 'node:fs';
import path from 'node:path';
import {promisify} from 'node:util';
import {PROJECT_ROOT} from './paths';

const run = promisify(execFile);

export type VideoInfo = {
  readonly file: string;
  readonly sizeBytes: number;
  readonly container: string;
  readonly codec: string;
  readonly pixelFormat: string;
  readonly hasAlpha: boolean;
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly durationSeconds: number;
  readonly frames: number | null;
  readonly hasAudio: boolean;
  readonly bitRate: number | null;
};

type FfprobeStream = {
  codec_type?: string;
  codec_name?: string;
  pix_fmt?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  nb_frames?: string;
  duration?: string;
  tags?: Record<string, string>;
};

type FfprobeOutput = {
  streams?: FfprobeStream[];
  format?: {format_name?: string; duration?: string; bit_rate?: string; size?: string};
};

const parseRate = (rate: string | undefined): number => {
  if (!rate) return 0;
  const [num, den] = rate.split('/').map(Number);
  if (!num || !den) return Number(num) || 0;
  return num / den;
};

const ffprobeJson = async (file: string): Promise<FfprobeOutput> => {
  const args = ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file];
  try {
    const {stdout} = await run('ffprobe', args, {maxBuffer: 16 * 1024 * 1024, windowsHide: true});
    return JSON.parse(stdout) as FfprobeOutput;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    // No system ffprobe: use the one that ships with Remotion.
    const cli = path.join(PROJECT_ROOT, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
    const {stdout} = await run(process.execPath, [cli, 'ffprobe', ...args], {
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
      cwd: PROJECT_ROOT,
    });
    return JSON.parse(stdout) as FfprobeOutput;
  }
};

export const probeVideo = async (file: string): Promise<VideoInfo> => {
  const data = await ffprobeJson(file);
  const video = data.streams?.find((s) => s.codec_type === 'video');
  if (!video) throw new Error(`No video stream found in ${file}`);
  const fps = parseRate(video.avg_frame_rate) || parseRate(video.r_frame_rate);
  const durationSeconds = Number(video.duration ?? data.format?.duration ?? 0);
  const pixelFormat = video.pix_fmt ?? '';
  const alphaMode = video.tags?.['alpha_mode'] ?? video.tags?.['ALPHA_MODE'];
  return {
    file,
    sizeBytes: statSync(file).size,
    container: data.format?.format_name ?? '',
    codec: video.codec_name ?? '',
    pixelFormat,
    // VP9 alpha lives in a side channel that ffprobe reports as an `alpha_mode` tag.
    hasAlpha: /yuva|rgba|argb|bgra|abgr|ya8|pal8/.test(pixelFormat) || alphaMode === '1',
    width: video.width ?? 0,
    height: video.height ?? 0,
    fps,
    durationSeconds,
    frames: video.nb_frames
      ? Number(video.nb_frames)
      : fps > 0
        ? Math.round(durationSeconds * fps)
        : null,
    hasAudio: Boolean(data.streams?.some((s) => s.codec_type === 'audio')),
    bitRate: data.format?.bit_rate ? Number(data.format.bit_rate) : null,
  };
};

export type VideoExpectations = {
  readonly width?: number;
  readonly height?: number;
  readonly fps?: number;
  /** Expected duration in seconds; one frame of tolerance. */
  readonly durationSeconds?: number;
  readonly codec?: string;
  readonly alpha?: boolean;
  /** Fail when the file is smaller than this (catches empty or black renders). */
  readonly minBytes?: number;
};

/** Compare a probed file with expectations. Returns human-readable problems; empty means it passed. */
export const checkVideo = (info: VideoInfo, expect: VideoExpectations): string[] => {
  const problems: string[] = [];
  if (expect.width !== undefined && info.width !== expect.width)
    problems.push(`width ${info.width}, expected ${expect.width}`);
  if (expect.height !== undefined && info.height !== expect.height)
    problems.push(`height ${info.height}, expected ${expect.height}`);
  if (expect.fps !== undefined && Math.abs(info.fps - expect.fps) > 0.01)
    problems.push(`fps ${info.fps.toFixed(3)}, expected ${expect.fps}`);
  if (expect.durationSeconds !== undefined) {
    const tolerance = 1 / (expect.fps ?? (info.fps || 30)) + 0.05;
    if (Math.abs(info.durationSeconds - expect.durationSeconds) > tolerance) {
      problems.push(
        `duration ${info.durationSeconds.toFixed(3)} s, expected ${expect.durationSeconds.toFixed(3)} s`,
      );
    }
  }
  if (expect.codec !== undefined && info.codec !== expect.codec)
    problems.push(`codec ${info.codec}, expected ${expect.codec}`);
  if (expect.alpha !== undefined && info.hasAlpha !== expect.alpha) {
    problems.push(
      expect.alpha
        ? `no alpha channel (pixel format ${info.pixelFormat})`
        : 'unexpected alpha channel',
    );
  }
  if (expect.minBytes !== undefined && info.sizeBytes < expect.minBytes)
    problems.push(`file is only ${info.sizeBytes} bytes`);
  return problems;
};

/** The codec name ffprobe reports for each output codec. */
export const ffprobeCodecName = {h264: 'h264', prores: 'prores', vp9: 'vp9', gif: 'gif'} as const;
