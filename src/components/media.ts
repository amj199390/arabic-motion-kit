import {staticFile} from 'remotion';

/** Remote URLs and data URIs are used as-is; anything else is a file in `public/`. */
export const resolveMediaSrc = (src: string): string =>
  /^(https?:|data:|blob:)/i.test(src)
    ? src
    : staticFile(src.replace(/^\/+/, '').replace(/^public\//, ''));
