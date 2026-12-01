#!/usr/bin/env node
/**
 * Regenerate the README media in docs/media:
 *   showcase.jpg       a 3×2 grid of all templates
 *   title-reveal.gif   animated preview of TitleReveal
 *   captions.gif       animated preview of KineticCaptions (portrait)
 *
 * Usage: node scripts/make-showcase.mjs   (needs ffmpeg on the PATH)
 */
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'out', 'showcase');
const media = path.join(root, 'docs', 'media');
mkdirSync(media, {recursive: true});

const run = (cmd, args) => execFileSync(cmd, args, {stdio: 'inherit', cwd: root});

run(process.execPath, [
  path.join(root, 'bin', 'amk.mjs'),
  'batch',
  path.join(root, 'scripts', 'showcase.json'),
]);

const stills = ['1-title', '2-lower-third', '3-captions', '4-quote', '5-stat', '6-list'].map((n) =>
  path.join(shots, `${n}.png`),
);
const scale = (i) => `[${i}:v]scale=640:360,format=rgb24[v${i}]`;
run('ffmpeg', [
  '-v',
  'error',
  '-y',
  ...stills.flatMap((s) => ['-i', s]),
  '-filter_complex',
  `${[0, 1, 2, 3, 4, 5].map(scale).join(';')};[v0][v1][v2]hstack=inputs=3[a];[v3][v4][v5]hstack=inputs=3[b];[a][b]vstack,pad=iw+0:ih+0[out]`,
  '-map',
  '[out]',
  '-q:v',
  '3',
  path.join(media, 'showcase.jpg'),
]);

const gif = (input, output, width) =>
  run('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    path.join(shots, input),
    '-filter_complex',
    `fps=12,scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
    path.join(media, output),
  ]);
gif('title.mp4', 'title-reveal.gif', 480);
gif('captions.mp4', 'captions.gif', 240);

console.log(`Showcase written to ${path.relative(root, media)}`);
