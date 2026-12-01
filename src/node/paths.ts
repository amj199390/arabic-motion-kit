import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** Repository root (the folder that holds package.json). */
export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ENTRY_POINT = path.join(PROJECT_ROOT, 'src', 'index.ts');
export const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
/** Media copied in by the CLI so the renderer can serve it. Ignored by git. */
export const STAGED_MEDIA_DIR = path.join(PUBLIC_DIR, '.amk-media');
export const CACHE_DIR = path.join(PROJECT_ROOT, '.amk-cache');
