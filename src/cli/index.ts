/**
 * amk — Arabic Motion Kit command line.
 *
 *   amk list                     templates and their props
 *   amk render <template>        render a video
 *   amk still <template>         render one frame as an image
 *   amk captions <file>          SRT / VTT / Whisper JSON → KineticCaptions props
 *   amk batch <jobs.json>        many renders, one bundle
 *   amk verify <video>           check a file with FFprobe
 *   amk doctor                   check this machine
 *   amk benchmark                find the fastest concurrency
 */
import {Command, InvalidArgumentError, Option} from 'commander';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import path from 'node:path';
import type {OpenGlRenderer} from '@remotion/renderer';
import {buildCaptionPages, pagesToSrt, parseCaptionFile} from '../core/captions';
import {formats} from '../templates/common';
import {findTemplate, templates, type TemplateInfo} from '../templates/registry';
import {themeNames} from '../theme/themes';
import {runBenchmark} from '../node/benchmark';
import {createBundle} from '../node/bundle';
import {runDoctor} from '../node/doctor';
import {PROJECT_ROOT} from '../node/paths';
import {
  codecExtension,
  codecNames,
  presetNames,
  presets,
  recommendedConcurrency,
  type CodecName,
  type PresetName,
} from '../node/presets';
import {checkVideo, probeVideo} from '../node/probe';
import {
  browserSettings,
  launchBrowser,
  renderStillImage,
  renderVideo,
  requireTemplate,
} from '../node/render';
import {loadBatch} from './batch';
import {c, createProgress, formatBytes, formatSeconds, symbols, table} from './output';
import {buildProps, readJsonFile, type PropsInput} from './props';

const VERSION = (
  JSON.parse(readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf8')) as {version: string}
).version;
const GL_RENDERERS = ['angle', 'swangle', 'egl', 'swiftshader', 'vulkan', 'angle-egl'] as const;

const collect = (value: string, previous: string[]): string[] => [...previous, value];
const positiveInt = (value: string): number => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new InvalidArgumentError('must be a whole number ≥ 1');
  return n;
};
const frameRangeArg = (value: string): [number, number] => {
  const m = /^(\d+)(?:-(\d+))?$/.exec(value.trim());
  if (!m) throw new InvalidArgumentError('use START-END, e.g. 0-89');
  const a = Number(m[1]);
  const b = m[2] === undefined ? a : Number(m[2]);
  if (b < a) throw new InvalidArgumentError('END must be ≥ START');
  return [a, b];
};

const kebab = (id: string): string => id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

type PropsOptions = {
  props?: string;
  set: string[];
  format?: string;
  theme?: string;
  accent?: string;
  captions?: string;
  video?: string;
  audio?: string;
};

const addPropsOptions = (cmd: Command): Command =>
  cmd
    .option('-p, --props <file>', 'JSON file with props')
    .option(
      '-s, --set <key=value>',
      'set one prop (repeatable); values are parsed as JSON when possible',
      collect,
      [],
    )
    .addOption(new Option('-f, --format <format>', 'output frame').choices([...formats]))
    .addOption(new Option('-t, --theme <theme>', 'colour and font preset').choices([...themeNames]))
    .option('--accent <color>', 'brand colour that replaces the theme accent, e.g. "#1DA1F2"')
    .option('--captions <file>', 'KineticCaptions: SRT, VTT or Whisper JSON to use as captions')
    .option('--video <file>', 'KineticCaptions: background video (copied into public/.amk-media)')
    .option('--audio <file>', 'KineticCaptions: audio track (copied into public/.amk-media)');

const propsInput = (o: PropsOptions): PropsInput => ({
  propsFile: o.props,
  set: o.set,
  format: o.format,
  theme: o.theme,
  accent: o.accent,
  captions: o.captions,
  video: o.video,
  audio: o.audio,
});

const fail = (error: unknown): void => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`${symbols.fail} ${c.red(message)}`);
  if (process.env['AMK_DEBUG'] && error instanceof Error && error.stack)
    console.error(c.dim(error.stack));
  process.exitCode = 1;
};

const action =
  <A extends unknown[]>(fn: (...args: A) => Promise<void>) =>
  async (...args: A): Promise<void> => {
    try {
      await fn(...args);
    } catch (error) {
      fail(error);
    }
  };

const bundleWithProgress = async (): Promise<string> => {
  const progress = createProgress('Bundling ');
  const result = await createBundle({onProgress: (p) => progress.update(p / 100)});
  if (!result.cached) progress.done();
  console.log(
    `${symbols.info} Bundle ${result.cached ? c.dim('(cached)') : `ready in ${formatSeconds(result.seconds)}`}`,
  );
  return result.serveUrl;
};

/* ------------------------------------------------------------------------------------------ */

type ZodDef = {
  type: string;
  innerType?: unknown;
  entries?: Record<string, string>;
  element?: unknown;
};
const defOf = (schema: unknown): ZodDef => (schema as {_zod: {def: ZodDef}})._zod.def;
const describeType = (schema: unknown): string => {
  const def = defOf(schema);
  switch (def.type) {
    case 'optional':
      return `${describeType(def.innerType)} (optional)`;
    case 'enum':
      return Object.values(def.entries ?? {}).join(' | ');
    case 'array':
      return `${describeType(def.element)}[]`;
    default:
      return def.type;
  }
};

const printTemplateProps = (info: TemplateInfo): void => {
  console.log(`${c.bold(info.id)}  ${info.titleAr}  ${c.dim(`— ${info.description}`)}\n`);
  const rows = Object.entries(info.schema.shape).map(([key, s]) => [
    c.cyan(key),
    describeType(s),
    (s as {description?: string}).description ?? '',
  ]);
  console.log(table(rows, ['prop', 'type', 'notes']));
  console.log(`\nExample: ${c.dim(info.example)}`);
  console.log(`Render:  ${c.dim(`amk render ${info.id} --props ${info.example}`)}`);
};

/* ------------------------------------------------------------------------------------------ */

const program = new Command();
program
  .name('amk')
  .description('Arabic Motion Kit — right-to-left motion graphics and video automation')
  .version(VERSION)
  .showHelpAfterError();

program
  .command('list')
  .argument('[template]', 'show the props of one template')
  .option('--json', 'machine-readable output')
  .description('list templates, or the props of one template')
  .action(
    action(async (id: string | undefined, o: {json?: boolean}) => {
      if (id) {
        printTemplateProps(requireTemplate(id));
        return;
      }
      if (o.json) {
        console.log(
          JSON.stringify(
            templates.map(({schema: _s, ...rest}) => rest),
            null,
            2,
          ),
        );
        return;
      }
      console.log(
        table(
          templates.map((t) => [
            c.cyan(t.id),
            t.titleAr,
            t.defaultFormat,
            t.transparentProp ? 'yes' : '',
            t.description,
          ]),
          ['template', 'عربي', 'format', 'alpha', 'description'],
        ),
      );
      console.log(`\n${c.dim('Props of one template: amk list <template>')}`);
    }),
  );

addPropsOptions(
  program
    .command('render')
    .argument('<template>', 'template id, e.g. TitleReveal')
    .description('render a template to a video file'),
)
  .option('-o, --out <file>', 'output file (default: out/<template>-<format>.<ext>)')
  .addOption(
    new Option('--preset <preset>', 'quality preset').choices([...presetNames]).default('standard'),
  )
  .addOption(
    new Option('--codec <codec>', 'h264 .mp4, prores .mov, vp9 .webm, gif').choices([
      ...codecNames,
    ]),
  )
  .option(
    '--transparent',
    'transparent background (LowerThird, KineticCaptions); implies --codec prores unless vp9 is given',
  )
  .option(
    '-c, --concurrency <n>',
    `frames rendered in parallel (default ${recommendedConcurrency()})`,
    positiveInt,
  )
  .option('--frames <range>', 'render only a frame range, e.g. 0-89', frameRangeArg)
  .option(
    '--scale <factor>',
    "resolution multiplier, overrides the preset's (e.g. 0.75)",
    parseFloat,
  )
  .addOption(new Option('--gl <renderer>', 'Chrome OpenGL backend').choices([...GL_RENDERERS]))
  .option('--guides', 'draw the safe-area overlay (for checking placement only)')
  .option('--no-verify', 'skip the FFprobe check of the result')
  .addHelpText(
    'after',
    `
Examples:
  amk render TitleReveal --set title="مرحبا *بالعالم*" --theme emerald
  amk render KineticCaptions --captions talk.srt --format portrait --preset draft
  amk render LowerThird --set name="سارة" --transparent --codec prores
  amk render QuoteCard --props examples/props/quote-card.json --format portrait`,
  )
  .action(
    action(
      async (
        id: string,
        o: PropsOptions & {
          out?: string;
          preset: PresetName;
          codec?: CodecName;
          transparent?: boolean;
          concurrency?: number;
          frames?: [number, number];
          scale?: number;
          gl?: OpenGlRenderer;
          guides?: boolean;
          verify: boolean;
        },
      ) => {
        if (o.scale !== undefined && !(o.scale > 0 && o.scale <= 4))
          throw new Error('--scale must be between 0 and 4');
        const info = requireTemplate(id);
        const props = buildProps(info, propsInput(o));
        const codec: CodecName = o.codec ?? (o.transparent ? 'prores' : 'h264');
        const format = (props['format'] as string | undefined) ?? info.defaultFormat;
        const out =
          o.out ??
          path.join(
            'out',
            `${kebab(info.id)}-${format}${o.transparent ? '-alpha' : ''}.${codecExtension[codec]}`,
          );
        const serveUrl = await bundleWithProgress();
        const progress = createProgress('Rendering');
        const result = await renderVideo({
          template: info.id,
          props,
          output: out,
          preset: o.preset,
          codec,
          transparent: o.transparent,
          concurrency: o.concurrency,
          frameRange: o.frames,
          scale: o.scale,
          gl: o.gl,
          guides: o.guides,
          verify: o.verify,
          serveUrl,
          onProgress: (p) =>
            progress.update(p.progress, `${p.renderedFrames}/${p.totalFrames} frames`),
        });
        progress.done();
        const size = result.info ? formatBytes(result.info.sizeBytes) : '';
        console.log(
          `${symbols.ok} ${c.bold(path.relative(process.cwd(), result.output) || result.output)}  ${result.width}×${result.height} · ${result.frames} frames @ ${result.fps} fps · ${size}`,
        );
        console.log(
          `  rendered in ${formatSeconds(result.renderSeconds)} (${result.framesPerSecond.toFixed(1)} frames/s, concurrency ${result.concurrency}, preset ${o.preset})`,
        );
        if (result.problems.length > 0) {
          for (const p of result.problems) console.error(`${symbols.fail} verify: ${p}`);
          process.exitCode = 1;
        } else if (result.info) {
          console.log(
            `${symbols.ok} verified: ${result.info.codec}, ${result.info.pixelFormat}, ${result.info.durationSeconds.toFixed(2)} s${result.info.hasAlpha ? ', alpha' : ''}`,
          );
        }
      },
    ),
  );

addPropsOptions(
  program
    .command('still')
    .argument('<template>', 'template id')
    .description('render a single frame as PNG/JPEG/WebP (a thumbnail or a quick preview)'),
)
  .option('-o, --out <file>', 'output image (default: out/<template>-<format>.png)')
  .option(
    '--frame <frame>',
    'frame number, a percentage like 50%, or "end" (default: the fully built layout)',
  )
  .option('--scale <factor>', 'resolution multiplier, e.g. 0.5', parseFloat)
  .option('--transparent', 'transparent background where the template supports it')
  .addOption(new Option('--gl <renderer>', 'Chrome OpenGL backend').choices([...GL_RENDERERS]))
  .option('--guides', 'draw the safe-area overlay to check text placement')
  .action(
    action(
      async (
        id: string,
        o: PropsOptions & {
          out?: string;
          frame?: string;
          scale?: number;
          transparent?: boolean;
          gl?: OpenGlRenderer;
          guides?: boolean;
        },
      ) => {
        const info = requireTemplate(id);
        const props = buildProps(info, propsInput(o));
        const format = (props['format'] as string | undefined) ?? info.defaultFormat;
        const serveUrl = await bundleWithProgress();
        const result = await renderStillImage({
          template: info.id,
          props,
          output: o.out ?? path.join('out', `${kebab(info.id)}-${format}.png`),
          frame: o.frame,
          scale: o.scale,
          transparent: o.transparent,
          gl: o.gl,
          guides: o.guides,
          serveUrl,
        });
        console.log(
          `${symbols.ok} ${c.bold(path.relative(process.cwd(), result.output))}  ${result.width}×${result.height} · frame ${result.frame} · ${formatSeconds(result.seconds)}`,
        );
      },
    ),
  );

program
  .command('captions')
  .argument('<input>', '.srt, .vtt or Whisper/whisper.cpp .json')
  .description('convert subtitles or a transcript into KineticCaptions props')
  .option('-o, --out <file>', 'props JSON to write (default: <input>.captions.json)')
  .option('--srt <file>', 'also write the caption pages as SRT (short lines for platforms)')
  .option('--max-words <n>', 'words per page', positiveInt, 4)
  .option('--max-chars <n>', 'characters per page', positiveInt, 26)
  .addOption(new Option('-f, --format <format>', 'output frame').choices([...formats]))
  .addOption(new Option('-t, --theme <theme>', 'colour and font preset').choices([...themeNames]))
  .action(
    action(
      async (
        input: string,
        o: {
          out?: string;
          srt?: string;
          maxWords: number;
          maxChars: number;
          format?: string;
          theme?: string;
        },
      ) => {
        const file = path.resolve(input);
        const parsed = parseCaptionFile(readFileSync(file, 'utf8'), file);
        const pages = buildCaptionPages(parsed.captions, {
          maxWords: o.maxWords,
          maxChars: o.maxChars,
        });
        const props: Record<string, unknown> = {
          ...(o.format ? {format: o.format} : {}),
          ...(o.theme ? {theme: o.theme} : {}),
          maxWordsPerPage: o.maxWords,
          maxCharsPerPage: o.maxChars,
          captions: parsed.captions,
        };
        const out = path.resolve(o.out ?? file.replace(/\.[a-z0-9]+$/i, '') + '.captions.json');
        mkdirSync(path.dirname(out), {recursive: true});
        writeFileSync(out, `${JSON.stringify(props, null, 2)}\n`, 'utf8');
        const endMs = parsed.captions.reduce((m, cap) => Math.max(m, cap.endMs), 0);
        const rtlPages = pages.filter((p) => p.direction === 'rtl').length;
        console.log(`${symbols.ok} ${c.bold(path.relative(process.cwd(), out))}`);
        console.log(
          `  ${parsed.format} · ${parsed.captions.length} words · ${pages.length} pages (${rtlPages} right-to-left) · ${(endMs / 1000).toFixed(1)} s`,
        );
        if (parsed.estimatedWordTiming) {
          console.log(
            `${symbols.warn} word timings were estimated from cue timings; a Whisper JSON with word timestamps is more precise.`,
          );
        }
        if (o.srt) {
          const srt = path.resolve(o.srt);
          writeFileSync(srt, pagesToSrt(pages), 'utf8');
          console.log(
            `${symbols.ok} ${c.bold(path.relative(process.cwd(), srt))} ${c.dim('(pages as SRT)')}`,
          );
        }
        console.log(
          c.dim(`  next: amk render KineticCaptions --props ${path.relative(process.cwd(), out)}`),
        );
      },
    ),
  );

program
  .command('batch')
  .argument('<jobs>', 'batch JSON file (see examples/batch.json)')
  .description('render many videos and stills with one bundle and one browser')
  .option('-c, --concurrency <n>', 'frames rendered in parallel', positiveInt)
  .addOption(
    new Option('--preset <preset>', 'default preset for jobs that do not set one').choices([
      ...presetNames,
    ]),
  )
  .action(
    action(async (jobsFile: string, o: {concurrency?: number; preset?: PresetName}) => {
      const jobs = loadBatch(readJsonFile(path.resolve(jobsFile)), jobsFile);
      const baseDir = path.dirname(path.resolve(jobsFile));
      // Stage media and validate prop names before the (slow) bundle step.
      const prepared = jobs.map((job) => {
        const info = requireTemplate(job.template);
        const fromFile = buildProps(info, {
          propsFile: job.propsFile,
          captions: job.captions,
          set: job.set,
          format: job.format,
          theme: job.theme,
          accent: job.accent,
          video: job.video,
          audio: job.audio,
          baseDir,
        });
        return {job, info, props: {...job.props, ...fromFile}};
      });
      const serveUrl = await bundleWithProgress();
      const browser = await launchBrowser(browserSettings());
      const rows: string[][] = [];
      let failed = 0;
      const started = Date.now();
      try {
        for (const [i, {job, info, props}] of prepared.entries()) {
          const label = `[${i + 1}/${prepared.length}] ${info.id}`;
          try {
            if (job.kind === 'still') {
              const r = await renderStillImage({
                template: info.id,
                props,
                output: job.out,
                frame: job.frame,
                transparent: job.transparent,
                guides: job.guides,
                serveUrl,
                browser,
              });
              rows.push([
                symbols.ok,
                info.id,
                path.relative(process.cwd(), r.output),
                `${r.width}×${r.height}`,
                formatSeconds(r.seconds),
              ]);
              console.log(`${symbols.ok} ${label} → ${path.relative(process.cwd(), r.output)}`);
            } else {
              const progress = createProgress(label);
              const r = await renderVideo({
                template: info.id,
                props,
                output: job.out,
                preset: job.preset ?? o.preset ?? 'standard',
                codec: job.codec,
                transparent: job.transparent,
                guides: job.guides,
                concurrency: o.concurrency,
                serveUrl,
                browser,
                onProgress: (p) => progress.update(p.progress),
              });
              progress.done();
              const ok = r.problems.length === 0;
              if (!ok) failed++;
              rows.push([
                ok ? symbols.ok : symbols.fail,
                info.id,
                path.relative(process.cwd(), r.output),
                `${r.width}×${r.height}`,
                formatSeconds(r.renderSeconds),
              ]);
              if (!ok) for (const p of r.problems) console.error(`  ${symbols.fail} verify: ${p}`);
            }
          } catch (error) {
            failed++;
            rows.push([
              symbols.fail,
              info.id,
              path.relative(process.cwd(), path.resolve(job.out)),
              '',
              (error as Error).message.split('\n')[0] ?? '',
            ]);
            fail(error);
          }
        }
      } finally {
        await browser.close({silent: true}).catch(() => undefined);
      }
      console.log(`\n${table(rows, ['', 'template', 'output', 'size', 'time'])}`);
      console.log(
        `\n${prepared.length - failed}/${prepared.length} jobs succeeded in ${formatSeconds((Date.now() - started) / 1000)}`,
      );
      if (failed > 0) process.exitCode = 1;
    }),
  );

program
  .command('verify')
  .argument('<video>', 'video file to inspect')
  .description('inspect a video with FFprobe and optionally check it against expectations')
  .option('--width <px>', 'expected width', positiveInt)
  .option('--height <px>', 'expected height', positiveInt)
  .option('--fps <fps>', 'expected frame rate', parseFloat)
  .option('--duration <seconds>', 'expected duration (±1 frame)', parseFloat)
  .option('--codec <name>', 'expected codec as FFprobe names it (h264, prores, vp9)')
  .option('--alpha', 'expect an alpha channel')
  .option('--no-alpha', 'expect no alpha channel')
  .option('--json', 'machine-readable output')
  .action(
    action(
      async (
        video: string,
        o: {
          width?: number;
          height?: number;
          fps?: number;
          duration?: number;
          codec?: string;
          alpha?: boolean;
          json?: boolean;
        },
      ) => {
        if (!existsSync(video)) throw new Error(`File not found: ${video}`);
        const info = await probeVideo(path.resolve(video));
        const problems = checkVideo(info, {
          width: o.width,
          height: o.height,
          fps: o.fps,
          durationSeconds: o.duration,
          codec: o.codec,
          alpha: o.alpha,
          minBytes: 1024,
        });
        if (o.json) {
          console.log(JSON.stringify({...info, problems, ok: problems.length === 0}, null, 2));
        } else {
          console.log(
            table([
              ['file', info.file],
              ['container', info.container],
              ['codec', `${info.codec} (${info.pixelFormat})`],
              ['size', `${info.width}×${info.height}`],
              ['frame rate', `${info.fps.toFixed(3)} fps`],
              [
                'duration',
                `${info.durationSeconds.toFixed(3)} s${info.frames ? ` · ${info.frames} frames` : ''}`,
              ],
              ['alpha', info.hasAlpha ? 'yes' : 'no'],
              ['audio', info.hasAudio ? 'yes' : 'no'],
              ['file size', formatBytes(info.sizeBytes)],
            ]),
          );
          for (const p of problems) console.error(`${symbols.fail} ${p}`);
          if (problems.length === 0) console.log(`${symbols.ok} OK`);
        }
        if (problems.length > 0) process.exitCode = 1;
      },
    ),
  );

program
  .command('doctor')
  .description('check Node, FFmpeg, the browser, fonts and hardware, and suggest render settings')
  .option('--json', 'machine-readable output')
  .action(
    action(async (o: {json?: boolean}) => {
      const report = await runDoctor();
      if (o.json) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        const icon = {ok: symbols.ok, warn: symbols.warn, fail: symbols.fail};
        console.log(table(report.checks.map((ch) => [icon[ch.status], ch.name, ch.detail])));
        console.log(`\n${c.bold('System')}`);
        console.log(
          table([
            ['OS', report.system.os],
            ['CPU', `${report.system.cpu} · ${report.system.logicalCores} logical cores`],
            ['Memory', `${report.system.totalMemoryGb} GB`],
            ['Graphics', report.system.gpus.join(', ') || 'unknown'],
          ]),
        );
        console.log(`\n${c.bold('Recommendations')}`);
        for (const r of report.recommendations) console.log(`${symbols.info} ${r}`);
      }
      if (report.checks.some((ch) => ch.status === 'fail')) process.exitCode = 1;
    }),
  );

program
  .command('benchmark')
  .description('render the same clip at several concurrency levels and report the fastest')
  .option('--template <id>', 'template to render', 'TitleReveal')
  .option('--frames <n>', 'frames per run', positiveInt, 90)
  .option('--levels <list>', 'comma-separated concurrency levels, e.g. 1,2,4,6')
  .addOption(
    new Option('--preset <preset>', 'quality preset').choices([...presetNames]).default('standard'),
  )
  .addOption(new Option('--gl <renderer>', 'Chrome OpenGL backend').choices([...GL_RENDERERS]))
  .action(
    action(
      async (o: {
        template: string;
        frames: number;
        levels?: string;
        preset: PresetName;
        gl?: OpenGlRenderer;
      }) => {
        const levels = o.levels?.split(',').map((s) => positiveInt(s.trim()));
        const info = findTemplate(o.template) ?? requireTemplate(o.template);
        console.log(
          `${symbols.info} ${info.id}, ${o.frames} frames, preset ${o.preset} (${presets[o.preset].description})`,
        );
        const results = await runBenchmark({
          template: info.id,
          frames: o.frames,
          levels,
          preset: o.preset,
          gl: o.gl,
          onResult: (r) =>
            console.log(
              `  concurrency ${String(r.concurrency).padStart(2)}: ${formatSeconds(r.seconds).padStart(8)} · ${r.framesPerSecond.toFixed(1)} frames/s`,
            ),
        });
        const best = [...results].sort((a, b) => b.framesPerSecond - a.framesPerSecond)[0];
        if (best)
          console.log(
            `${symbols.ok} fastest: --concurrency ${best.concurrency} (${best.framesPerSecond.toFixed(1)} frames/s)`,
          );
      },
    ),
  );

await program.parseAsync(process.argv);
