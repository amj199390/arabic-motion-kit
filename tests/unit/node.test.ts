import {mkdtempSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {loadBatch} from '../../src/cli/batch';
import {buildProps, parseSetOption} from '../../src/cli/props';
import {findTemplate} from '../../src/templates/registry';
import {browserCandidates, findSystemBrowser} from '../../src/node/browser';
import {encodingFor, presets, recommendedConcurrency} from '../../src/node/presets';
import {checkVideo, type VideoInfo} from '../../src/node/probe';
import {resolveFrame} from '../../src/node/render';

const info: VideoInfo = {
  file: 'x.mp4',
  sizeBytes: 50_000,
  container: 'mov,mp4',
  codec: 'h264',
  pixelFormat: 'yuv420p',
  hasAlpha: false,
  width: 1920,
  height: 1080,
  fps: 30,
  durationSeconds: 5,
  frames: 150,
  hasAudio: false,
  bitRate: 80_000,
};

describe('presets and encoding', () => {
  it('uses JPEG frames for h264 and PNG plus alpha pixel formats for transparency', () => {
    expect(encodingFor('h264', presets.standard, false)).toMatchObject({
      imageFormat: 'jpeg',
      pixelFormat: 'yuv420p',
      crf: 20,
    });
    expect(encodingFor('prores', presets.standard, true)).toMatchObject({
      imageFormat: 'png',
      pixelFormat: 'yuva444p10le',
      proResProfile: '4444',
    });
    expect(encodingFor('vp9', presets.draft, true)).toMatchObject({
      imageFormat: 'png',
      pixelFormat: 'yuva420p',
    });
  });

  it('refuses transparency with codecs that cannot store it', () => {
    expect(() => encodingFor('h264', presets.final, true)).toThrow(/cannot store transparency/);
    expect(() => encodingFor('gif', presets.final, true)).toThrow(/cannot store transparency/);
  });

  it('recommends 2 parallel frames, 1 on tiny machines', () => {
    expect(recommendedConcurrency(8, 16 * 1024 ** 3)).toBe(2);
    expect(recommendedConcurrency(32, 64 * 1024 ** 3)).toBe(2);
    expect(recommendedConcurrency(8, 3 * 1024 ** 3)).toBe(1);
    expect(recommendedConcurrency(1, 16 * 1024 ** 3)).toBe(1);
  });

  it('keeps draft cheaper than final', () => {
    expect(presets.draft.scale).toBeLessThan(presets.final.scale);
    expect(presets.draft.crf).toBeGreaterThan(presets.final.crf);
  });
});

describe('video checks', () => {
  it('passes a matching file', () => {
    expect(
      checkVideo(info, {
        width: 1920,
        height: 1080,
        fps: 30,
        durationSeconds: 5,
        codec: 'h264',
        alpha: false,
        minBytes: 1024,
      }),
    ).toEqual([]);
  });

  it('allows one frame of duration tolerance and reports real mismatches', () => {
    expect(checkVideo(info, {durationSeconds: 5.03, fps: 30})).toEqual([]);
    const problems = checkVideo(
      {...info, width: 1280, durationSeconds: 4},
      {width: 1920, durationSeconds: 5, fps: 30, alpha: true},
    );
    expect(problems).toHaveLength(3);
    expect(problems.join(' ')).toMatch(/width 1280/);
    expect(problems.join(' ')).toMatch(/no alpha channel/);
  });
});

describe('frames', () => {
  it('resolves numbers, percentages and keywords', () => {
    expect(resolveFrame(10, 100, 30)).toBe(10);
    expect(resolveFrame('50%', 101, 30)).toBe(50);
    expect(resolveFrame('end', 100, 30)).toBe(99);
    expect(resolveFrame(500, 100, 30)).toBe(99);
    expect(resolveFrame(undefined, 100, 30)).toBe(82);
    expect(() => resolveFrame('middle', 100, 30)).toThrow(/Invalid frame/);
  });
});

describe('browser detection', () => {
  const env = {
    ProgramFiles: 'C:\\Program Files',
    'ProgramFiles(x86)': 'C:\\Program Files (x86)',
    LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local',
  };

  it('prefers an explicit executable', () => {
    expect(findSystemBrowser({AMK_BROWSER_EXECUTABLE: '/opt/chrome'}, 'linux', () => true)).toEqual(
      {path: '/opt/chrome', kind: 'custom', source: 'env'},
    );
    expect(() =>
      findSystemBrowser({AMK_BROWSER_EXECUTABLE: '/missing'}, 'linux', () => false),
    ).toThrow(/missing file/);
  });

  it('finds Chrome before Edge on Windows', () => {
    const chrome = path.win32.join(
      'C:\\Program Files',
      'Google',
      'Chrome',
      'Application',
      'chrome.exe',
    );
    const edge = path.win32.join(
      'C:\\Program Files (x86)',
      'Microsoft',
      'Edge',
      'Application',
      'msedge.exe',
    );
    expect(findSystemBrowser(env, 'win32', (p) => p === chrome || p === edge)?.kind).toBe('chrome');
    expect(findSystemBrowser(env, 'win32', (p) => p === edge)?.kind).toBe('edge');
    expect(browserCandidates('win32', env).length).toBe(6);
  });

  it('can be switched off', () => {
    expect(findSystemBrowser({AMK_USE_SYSTEM_BROWSER: '0'}, 'linux', () => true)).toBeNull();
    expect(findSystemBrowser({}, 'linux', () => false)).toBeNull();
  });
});

describe('CLI props', () => {
  const title = findTemplate('TitleReveal')!;
  const captions = findTemplate('KineticCaptions')!;

  it('parses --set values as JSON when possible', () => {
    expect(parseSetOption('holdSeconds=3')).toEqual(['holdSeconds', 3]);
    expect(parseSetOption('pattern=false')).toEqual(['pattern', false]);
    expect(parseSetOption('items=["أ","ب"]')).toEqual(['items', ['أ', 'ب']]);
    expect(parseSetOption('title=مرحبا=بكم')).toEqual(['title', 'مرحبا=بكم']);
    expect(() => parseSetOption('novalue')).toThrow(/key=value/);
    expect(() => parseSetOption('bad key=1')).toThrow(/Invalid prop name/);
  });

  it('applies precedence: file < --set < --format/--theme/--accent', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'amk-props-'));
    const file = path.join(dir, 'p.json');
    writeFileSync(file, JSON.stringify({title: 'من الملف', theme: 'sand', format: 'square'}));
    const props = buildProps(title, {
      propsFile: file,
      set: ['title=من السطر'],
      theme: 'ink',
      accent: '#ff0066',
    });
    expect(props).toEqual({
      title: 'من السطر',
      theme: 'ink',
      format: 'square',
      accentColor: '#ff0066',
    });
  });

  it('rejects unknown props and captions on the wrong template', () => {
    expect(() => buildProps(title, {set: ['titel=x']})).toThrow(
      /Unknown prop for TitleReveal: titel/,
    );
    expect(() => buildProps(title, {captions: 'x.srt'})).toThrow(/only applies to KineticCaptions/);
  });

  it('loads captions from an SRT file', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'amk-srt-'));
    writeFileSync(path.join(dir, 'a.srt'), '1\n00:00:00,000 --> 00:00:01,000\nمرحبا بكم\n');
    const props = buildProps(captions, {captions: 'a.srt', baseDir: dir});
    expect((props['captions'] as unknown[]).length).toBe(2);
  });
});

describe('batch files', () => {
  it('applies defaults and resolves outputs next to the batch file', () => {
    const jobs = loadBatch(
      {
        outDir: 'renders',
        defaults: {preset: 'draft', props: {holdSeconds: 1}},
        jobs: [
          {template: 'TitleReveal', out: 'a.mp4', props: {kicker: 'x'}},
          {template: 'QuoteCard', out: 'b.png', kind: 'still', preset: 'final'},
        ],
      },
      path.join('/projects', 'demo', 'batch.json'),
    );
    expect(jobs[0]).toMatchObject({
      preset: 'draft',
      props: {holdSeconds: 1, kicker: 'x'},
      out: path.resolve('/projects/demo/renders/a.mp4'),
    });
    expect(jobs[1]).toMatchObject({preset: 'final', kind: 'still'});
  });

  it('accepts a bare array and rejects invalid entries', () => {
    expect(loadBatch([{template: 'TitleReveal', out: 'x.mp4'}], 'b.json')).toHaveLength(1);
    expect(() => loadBatch({jobs: [{template: 'TitleReveal'}]}, 'b.json')).toThrow(
      /Invalid batch file/,
    );
    expect(() =>
      loadBatch({jobs: [{template: 'TitleReveal', out: 'x', preset: 'ultra'}]}, 'b.json'),
    ).toThrow(/Invalid batch file/);
  });
});
