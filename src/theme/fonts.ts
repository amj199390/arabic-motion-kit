/**
 * Loads the bundled Arabic fonts (SIL Open Font License, via Fontsource) before any frame renders.
 * Fonts are served from the local bundle, so rendering works offline.
 *
 * Import this module once, for its side effect, from the Remotion root.
 */
import {cancelRender, continueRender, delayRender} from 'remotion';

import amiriAr400 from '@fontsource/amiri/files/amiri-arabic-400-normal.woff2';
import amiriAr700 from '@fontsource/amiri/files/amiri-arabic-700-normal.woff2';
import amiriLa400 from '@fontsource/amiri/files/amiri-latin-400-normal.woff2';
import amiriLa700 from '@fontsource/amiri/files/amiri-latin-700-normal.woff2';
import cairoAr400 from '@fontsource/cairo/files/cairo-arabic-400-normal.woff2';
import cairoAr700 from '@fontsource/cairo/files/cairo-arabic-700-normal.woff2';
import cairoAr800 from '@fontsource/cairo/files/cairo-arabic-800-normal.woff2';
import cairoAr900 from '@fontsource/cairo/files/cairo-arabic-900-normal.woff2';
import cairoLa400 from '@fontsource/cairo/files/cairo-latin-400-normal.woff2';
import cairoLa700 from '@fontsource/cairo/files/cairo-latin-700-normal.woff2';
import cairoLa800 from '@fontsource/cairo/files/cairo-latin-800-normal.woff2';
import cairoLa900 from '@fontsource/cairo/files/cairo-latin-900-normal.woff2';
import plexAr400 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2';
import plexAr600 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2';
import plexLa400 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-400-normal.woff2';
import plexLa600 from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-600-normal.woff2';
import kufiAr500 from '@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-arabic-500-normal.woff2';
import kufiAr800 from '@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-arabic-800-normal.woff2';
import kufiLa500 from '@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-latin-500-normal.woff2';
import kufiLa800 from '@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-latin-800-normal.woff2';
import tajawalAr500 from '@fontsource/tajawal/files/tajawal-arabic-500-normal.woff2';
import tajawalAr800 from '@fontsource/tajawal/files/tajawal-arabic-800-normal.woff2';
import tajawalLa500 from '@fontsource/tajawal/files/tajawal-latin-500-normal.woff2';
import tajawalLa800 from '@fontsource/tajawal/files/tajawal-latin-800-normal.woff2';

import type {FontFamily} from './themes';

const ARABIC_RANGE =
  'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const LATIN_RANGE =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

type FaceSource = {family: FontFamily; weight: number; arabic: string; latin: string};

const sources: FaceSource[] = [
  {family: 'Cairo', weight: 400, arabic: cairoAr400, latin: cairoLa400},
  {family: 'Cairo', weight: 700, arabic: cairoAr700, latin: cairoLa700},
  {family: 'Cairo', weight: 800, arabic: cairoAr800, latin: cairoLa800},
  {family: 'Cairo', weight: 900, arabic: cairoAr900, latin: cairoLa900},
  {family: 'Tajawal', weight: 500, arabic: tajawalAr500, latin: tajawalLa500},
  {family: 'Tajawal', weight: 800, arabic: tajawalAr800, latin: tajawalLa800},
  {family: 'Amiri', weight: 400, arabic: amiriAr400, latin: amiriLa400},
  {family: 'Amiri', weight: 700, arabic: amiriAr700, latin: amiriLa700},
  {family: 'Noto Kufi Arabic', weight: 500, arabic: kufiAr500, latin: kufiLa500},
  {family: 'Noto Kufi Arabic', weight: 800, arabic: kufiAr800, latin: kufiLa800},
  {family: 'IBM Plex Sans Arabic', weight: 400, arabic: plexAr400, latin: plexLa400},
  {family: 'IBM Plex Sans Arabic', weight: 600, arabic: plexAr600, latin: plexLa600},
];

const loadAll = async (): Promise<void> => {
  const faces = sources.flatMap(({family, weight, arabic, latin}) => [
    new FontFace(family, `url(${arabic}) format("woff2")`, {
      weight: String(weight),
      unicodeRange: ARABIC_RANGE,
      display: 'block',
    }),
    new FontFace(family, `url(${latin}) format("woff2")`, {
      weight: String(weight),
      unicodeRange: LATIN_RANGE,
      display: 'block',
    }),
  ]);
  const loaded = await Promise.all(faces.map((face) => face.load()));
  for (const face of loaded) document.fonts.add(face);
};

if (typeof document !== 'undefined' && typeof FontFace !== 'undefined') {
  const handle = delayRender('Loading Arabic Motion Kit fonts');
  loadAll()
    .then(() => continueRender(handle))
    .catch((error: unknown) =>
      cancelRender(error instanceof Error ? error : new Error(String(error))),
    );
}
