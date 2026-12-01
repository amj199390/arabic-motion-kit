/**
 * The renderer can only read media from the bundle's public folder or from URLs.
 * Local files referenced in props are copied into public/.amk-media and the prop is rewritten.
 */
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {PUBLIC_DIR, STAGED_MEDIA_DIR} from './paths';

export const MEDIA_PROP_KEYS = ['videoSrc', 'audioSrc'] as const;

const isRemote = (src: string): boolean => /^(https?:|data:|blob:)/i.test(src);

/**
 * Return the path to use inside the bundle for `src`:
 * - URLs stay as they are
 * - files already in public/ become a path relative to public/
 * - other existing files are copied into public/.amk-media
 */
export const stageMediaFile = (src: string, cwd: string = process.cwd()): string => {
  if (!src || isRemote(src)) return src;
  const candidates = [path.resolve(cwd, src), path.resolve(PUBLIC_DIR, src)];
  const file = candidates.find((c) => existsSync(c));
  if (!file) throw new Error(`Media file not found: ${src}`);
  const relToPublic = path.relative(PUBLIC_DIR, file);
  if (!relToPublic.startsWith('..') && !path.isAbsolute(relToPublic))
    return relToPublic.split(path.sep).join('/');
  const digest = createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 10);
  const safeName = path.basename(file).replace(/[^\w.-]+/g, '_');
  const target = path.join(STAGED_MEDIA_DIR, `${digest}-${safeName}`);
  mkdirSync(STAGED_MEDIA_DIR, {recursive: true});
  if (!existsSync(target)) copyFileSync(file, target);
  return path.relative(PUBLIC_DIR, target).split(path.sep).join('/');
};

/** Stage every media prop of a props object. Returns a new object. */
export const stageMediaProps = (
  props: Record<string, unknown>,
  cwd?: string,
): Record<string, unknown> => {
  const out = {...props};
  for (const key of MEDIA_PROP_KEYS) {
    const value = out[key];
    if (typeof value === 'string' && value !== '') out[key] = stageMediaFile(value, cwd);
  }
  return out;
};
