/**
 * Measure render speed at several concurrency levels to find the best setting for this machine.
 */
import {mkdtempSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {OpenGlRenderer} from '@remotion/renderer';
import {createBundle} from './bundle';
import type {PresetName} from './presets';
import {browserSettings, launchBrowser, renderVideo} from './render';

export type BenchmarkResult = {
  readonly concurrency: number;
  readonly seconds: number;
  readonly framesPerSecond: number;
};

export const defaultConcurrencyLevels = (cores: number = os.cpus().length): number[] =>
  [
    ...new Set([
      1,
      2,
      Math.max(1, Math.floor(cores / 2)),
      Math.max(1, Math.floor((cores * 3) / 4)),
      cores,
    ]),
  ].sort((a, b) => a - b);

export const runBenchmark = async (options: {
  readonly template?: string;
  readonly props?: Record<string, unknown>;
  readonly frames?: number;
  readonly levels?: readonly number[];
  readonly preset?: PresetName;
  readonly gl?: OpenGlRenderer | null;
  readonly onResult?: (r: BenchmarkResult) => void;
}): Promise<BenchmarkResult[]> => {
  const frames = options.frames ?? 90;
  const levels = options.levels ?? defaultConcurrencyLevels();
  const {serveUrl} = await createBundle();
  const settings = browserSettings(options.gl);
  const browser = await launchBrowser(settings);
  const dir = mkdtempSync(path.join(os.tmpdir(), 'amk-bench-'));
  const results: BenchmarkResult[] = [];
  try {
    for (const concurrency of levels) {
      const r = await renderVideo({
        template: options.template ?? 'TitleReveal',
        props: options.props,
        output: path.join(dir, `bench-${concurrency}.mp4`),
        preset: options.preset ?? 'standard',
        frameRange: [0, frames - 1],
        concurrency,
        gl: options.gl,
        verify: false,
        serveUrl,
        browser,
      });
      const result = {concurrency, seconds: r.renderSeconds, framesPerSecond: r.framesPerSecond};
      results.push(result);
      options.onResult?.(result);
    }
  } finally {
    await browser.close({silent: true}).catch(() => undefined);
    rmSync(dir, {recursive: true, force: true});
  }
  return results;
};
