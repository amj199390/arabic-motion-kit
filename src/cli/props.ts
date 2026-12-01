/**
 * Turn command-line options into template props.
 * Order of precedence (later wins): composition defaults < --props file < --captions < --set < --format/--theme/--accent < --video/--audio.
 */
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {parseCaptionFile} from '../core/captions';
import type {TemplateInfo} from '../templates/registry';

export type PropsInput = {
  readonly propsFile?: string;
  readonly set?: readonly string[];
  readonly format?: string;
  readonly theme?: string;
  readonly accent?: string;
  readonly captions?: string;
  readonly video?: string;
  readonly audio?: string;
  /** Directory that relative paths are resolved against. Default: current directory. */
  readonly baseDir?: string;
};

export const readJsonFile = (file: string): unknown => {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${(error as Error).message}`);
  }
};

/** `key=value`: the value is parsed as JSON when possible (numbers, booleans, arrays), otherwise kept as text. */
export const parseSetOption = (entry: string): [string, unknown] => {
  const idx = entry.indexOf('=');
  if (idx <= 0) throw new Error(`--set expects key=value, got "${entry}"`);
  const key = entry.slice(0, idx).trim();
  const raw = entry.slice(idx + 1);
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) throw new Error(`Invalid prop name "${key}"`);
  try {
    return [key, JSON.parse(raw)];
  } catch {
    return [key, raw];
  }
};

const resolveLocal = (value: string, baseDir: string): string => {
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  const candidate = path.resolve(baseDir, value);
  return existsSync(candidate) ? candidate : value;
};

export const buildProps = (info: TemplateInfo, input: PropsInput): Record<string, unknown> => {
  const cwd = input.baseDir ?? process.cwd();
  let props: Record<string, unknown> = {};

  if (input.propsFile) {
    const file = path.resolve(cwd, input.propsFile);
    const data = readJsonFile(file);
    if (typeof data !== 'object' || data === null || Array.isArray(data))
      throw new Error(`${file} must contain a JSON object`);
    props = {...(data as Record<string, unknown>)};
    // Media paths inside a props file are relative to that file.
    for (const key of ['videoSrc', 'audioSrc']) {
      const v = props[key];
      if (typeof v === 'string' && v) props[key] = resolveLocal(v, path.dirname(file));
    }
  }

  if (input.captions) {
    if (!('captions' in info.schema.shape))
      throw new Error(`--captions only applies to KineticCaptions, not ${info.id}`);
    const file = path.resolve(cwd, input.captions);
    props.captions = parseCaptionFile(readFileSync(file, 'utf8'), file).captions;
  }

  for (const entry of input.set ?? []) {
    const [key, value] = parseSetOption(entry);
    props[key] = value;
  }

  if (input.format) props.format = input.format;
  if (input.theme) props.theme = input.theme;
  if (input.accent) props.accentColor = input.accent;
  if (input.video) {
    props.videoSrc = resolveLocal(input.video, cwd);
    props.background = 'video';
  }
  if (input.audio) props.audioSrc = resolveLocal(input.audio, cwd);

  const unknown = Object.keys(props).filter((k) => !(k in info.schema.shape));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown prop${unknown.length > 1 ? 's' : ''} for ${info.id}: ${unknown.join(', ')}. Run \`amk list ${info.id}\` to see the props.`,
    );
  }
  return props;
};
