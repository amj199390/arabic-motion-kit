/**
 * End-to-end renders: bundle the project, render stills and short clips of every
 * template through Chrome, and check the files with FFprobe.
 */
import type {HeadlessBrowser} from '@remotion/renderer';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync} from 'node:fs';
import path from 'node:path';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {buildProps} from '../../src/cli/props';
import {createBundle} from '../../src/node/bundle';
import {
  browserSettings,
  launchBrowser,
  PropsValidationError,
  renderStillImage,
  renderVideo,
} from '../../src/node/render';
import {findTemplate, templates} from '../../src/templates/registry';

const root = path.resolve(import.meta.dirname, '..', '..');
const outDir = path.join(root, 'out', 'test-render');

let serveUrl = '';
let browser: HeadlessBrowser;

/** PNG header: width and height are big-endian at bytes 16–23. */
const pngSize = (file: string): {width: number; height: number} => {
  const b = readFileSync(file);
  return {width: b.readUInt32BE(16), height: b.readUInt32BE(20)};
};

beforeAll(async () => {
  rmSync(outDir, {recursive: true, force: true});
  mkdirSync(outDir, {recursive: true});
  serveUrl = (await createBundle()).serveUrl;
  browser = await launchBrowser(browserSettings());
});

afterAll(async () => {
  await browser?.close({silent: true}).catch(() => undefined);
});

describe('stills of every template and format', () => {
  for (const t of templates) {
    for (const format of ['landscape', 'portrait', 'square'] as const) {
      it(`${t.id} · ${format}`, async () => {
        const output = path.join(outDir, `${t.id}-${format}.png`);
        const r = await renderStillImage({
          template: t.id,
          props: {format},
          output,
          scale: 0.5,
          serveUrl,
          browser,
        });
        expect(existsSync(r.output)).toBe(true);
        const expected =
          format === 'landscape' ? [960, 540] : format === 'portrait' ? [540, 960] : [540, 540];
        expect(pngSize(r.output)).toEqual({width: expected[0], height: expected[1]});
        // A frame with text and a background compresses to well over 8 KB; a blank one does not.
        expect(statSync(r.output).size).toBeGreaterThan(8 * 1024);
      });
    }
  }
});

describe('videos', () => {
  it('renders a 1-second draft H.264 clip with the expected metadata', async () => {
    const r = await renderVideo({
      template: 'TitleReveal',
      output: path.join(outDir, 'title.mp4'),
      preset: 'draft',
      frameRange: [0, 29],
      serveUrl,
      browser,
    });
    expect(r.problems).toEqual([]);
    expect(r.info).toMatchObject({
      codec: 'h264',
      pixelFormat: 'yuv420p',
      width: 960,
      height: 540,
      hasAlpha: false,
    });
    expect(r.info?.durationSeconds).toBeCloseTo(1, 1);
  });

  it('renders a transparent lower third as VP9 with an alpha channel', async () => {
    const r = await renderVideo({
      template: 'LowerThird',
      output: path.join(outDir, 'lower-third.webm'),
      preset: 'draft',
      codec: 'vp9',
      transparent: true,
      frameRange: [0, 29],
      serveUrl,
      browser,
    });
    expect(r.problems).toEqual([]);
    expect(r.info?.hasAlpha).toBe(true);
  });

  it('renders captions built from an SRT file', async () => {
    const info = findTemplate('KineticCaptions')!;
    const props = buildProps(info, {
      captions: path.join(root, 'examples', 'captions', 'sample-ar.srt'),
      theme: 'emerald',
    });
    const r = await renderVideo({
      template: info.id,
      props,
      output: path.join(outDir, 'captions.mp4'),
      preset: 'draft',
      frameRange: [0, 59],
      serveUrl,
      browser,
    });
    expect(r.problems).toEqual([]);
    expect(r.info).toMatchObject({width: 540, height: 960});
  });

  it('renders every caption style and the letter-by-letter title', async () => {
    const info = findTemplate('KineticCaptions')!;
    const darija = path.join(root, 'examples', 'captions', 'sample-darija.srt');
    for (const style of ['pill', 'karaoke', 'underline', 'color', 'boxed', 'reveal']) {
      const r = await renderStillImage({
        template: info.id,
        props: buildProps(info, {captions: darija, set: [`style="${style}"`]}),
        output: path.join(outDir, `style-${style}.png`),
        frame: 182,
        scale: 0.5,
        serveUrl,
        browser,
      });
      expect(statSync(r.output).size, style).toBeGreaterThan(8 * 1024);
    }
    const letters = await renderVideo({
      template: 'TitleReveal',
      props: {animation: 'letters', format: 'portrait'},
      output: path.join(outDir, 'letters.mp4'),
      preset: 'draft',
      frameRange: [0, 44],
      serveUrl,
      browser,
    });
    expect(letters.problems).toEqual([]);
  });

  it('shows each caption page on the exact frame its first word starts', async () => {
    const info = findTemplate('KineticCaptions')!;
    // First word at 0.500 s = frame 15 at 30 fps. A transparent frame with no text is a tiny PNG.
    const props = buildProps(info, {
      captions: path.join(root, 'examples', 'captions', 'sample-darija.srt'),
      set: ['background="transparent"'],
    });
    const sizeAt = async (frame: number) => {
      const r = await renderStillImage({
        template: info.id,
        props,
        output: path.join(outDir, `timing-${frame}.png`),
        frame,
        scale: 0.25,
        serveUrl,
        browser,
      });
      return statSync(r.output).size;
    };
    const before = await sizeAt(14);
    const at = await sizeAt(15);
    // Last word ends at 10.800 s; the page lingers 0.5 s, so it is gone from 11.300 s (frame 339).
    const lastShown = await sizeAt(337);
    const after = await sizeAt(339);
    // Empty transparent frames are byte-identical; frames with a caption page are much larger.
    expect(after).toBe(before);
    expect(at).toBeGreaterThan(before * 2);
    expect(lastShown).toBeGreaterThan(before * 2);
  });

  it('draws the safe-area guides only when asked', async () => {
    const plain = await renderStillImage({
      template: 'TitleReveal',
      props: {format: 'portrait'},
      output: path.join(outDir, 'guides-off.png'),
      scale: 0.5,
      serveUrl,
      browser,
    });
    const guided = await renderStillImage({
      template: 'TitleReveal',
      props: {format: 'portrait'},
      output: path.join(outDir, 'guides-on.png'),
      scale: 0.5,
      guides: true,
      serveUrl,
      browser,
    });
    expect(statSync(guided.output).size).not.toBe(statSync(plain.output).size);
  });

  it('fails early with a readable message on invalid props', async () => {
    await expect(
      renderStillImage({
        template: 'TitleReveal',
        props: {title: ''},
        output: path.join(outDir, 'bad.png'),
        serveUrl,
        browser,
      }),
    ).rejects.toThrow(PropsValidationError);
    expect(existsSync(path.join(outDir, 'bad.png'))).toBe(false);
  });
});
