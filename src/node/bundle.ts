/**
 * Bundle the Remotion project once and reuse the bundle while nothing changed.
 * Bundling takes 10–30 s on a laptop; a cache hit takes milliseconds.
 */
import {bundle} from '@remotion/bundler';
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, rmSync, statSync} from 'node:fs';
import path from 'node:path';
import {CACHE_DIR, ENTRY_POINT, PROJECT_ROOT, PUBLIC_DIR} from './paths';

const listFiles = (dir: string): string[] => {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
};

/** Hash of every input that ends up in the bundle: sources, public files, lockfile, config. */
export const bundleFingerprint = (): string => {
  const hash = createHash('sha256');
  const files = [
    ...listFiles(path.join(PROJECT_ROOT, 'src')),
    ...listFiles(PUBLIC_DIR),
    path.join(PROJECT_ROOT, 'package-lock.json'),
    path.join(PROJECT_ROOT, 'remotion.config.ts'),
  ]
    .filter((f) => existsSync(f))
    .sort();
  for (const file of files) {
    const s = statSync(file);
    hash.update(`${path.relative(PROJECT_ROOT, file)}|${s.size}|${s.mtimeMs}\n`);
  }
  return hash.digest('hex').slice(0, 16);
};

export type BundleResult = {
  readonly serveUrl: string;
  readonly cached: boolean;
  readonly seconds: number;
};

export const createBundle = async (
  options: {readonly onProgress?: (percent: number) => void; readonly force?: boolean} = {},
): Promise<BundleResult> => {
  const started = Date.now();
  const fingerprint = bundleFingerprint();
  const outDir = path.join(CACHE_DIR, `bundle-${fingerprint}`);
  if (!options.force && existsSync(path.join(outDir, 'index.html'))) {
    return {serveUrl: outDir, cached: true, seconds: (Date.now() - started) / 1000};
  }
  // Keep only the newest bundle on disk.
  if (existsSync(CACHE_DIR)) {
    for (const entry of readdirSync(CACHE_DIR)) {
      if (entry.startsWith('bundle-'))
        rmSync(path.join(CACHE_DIR, entry), {recursive: true, force: true});
    }
  }
  const serveUrl = await bundle({
    entryPoint: ENTRY_POINT,
    outDir,
    rootDir: PROJECT_ROOT,
    publicDir: PUBLIC_DIR,
    enableCaching: true,
    onProgress: (p) => options.onProgress?.(p),
  });
  return {serveUrl, cached: false, seconds: (Date.now() - started) / 1000};
};
