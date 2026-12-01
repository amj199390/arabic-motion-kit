/**
 * Environment report: what this machine has, what is missing, and render settings that suit it.
 */
import {exec, execFile} from 'node:child_process';
import {existsSync, readFileSync, statfsSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {findSystemBrowser} from './browser';
import {PROJECT_ROOT} from './paths';
import {recommendedConcurrency} from './presets';

const run = promisify(execFile);
const runShell = promisify(exec);

export type CheckStatus = 'ok' | 'warn' | 'fail';
export type DoctorCheck = {
  readonly name: string;
  readonly status: CheckStatus;
  readonly detail: string;
};

export type DoctorReport = {
  readonly checks: DoctorCheck[];
  readonly system: {
    readonly os: string;
    readonly cpu: string;
    readonly logicalCores: number;
    readonly totalMemoryGb: number;
    readonly gpus: string[];
    readonly integratedGraphicsOnly: boolean;
  };
  readonly recommendations: string[];
};

const firstLine = (text: string): string => text.split(/\r?\n/)[0]?.trim() ?? '';

const tryCommand = async (cmd: string, args: string[], timeout = 8000): Promise<string | null> => {
  try {
    const {stdout} = await run(cmd, args, {timeout, windowsHide: true});
    return stdout;
  } catch {
    return null;
  }
};

/** For fixed command lines only (no user input): needed for .cmd scripts such as npm on Windows. */
const tryShell = async (commandLine: string, timeout = 15000): Promise<string | null> => {
  try {
    const {stdout} = await runShell(commandLine, {timeout, windowsHide: true});
    return stdout;
  } catch {
    return null;
  }
};

const INTEGRATED =
  /intel|uhd|iris|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics|apple m\d|microsoft basic|llvmpipe/i;

export const detectGpus = async (): Promise<string[]> => {
  let out: string | null = null;
  if (process.platform === 'win32') {
    out = await tryCommand('powershell', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      '(Get-CimInstance Win32_VideoController).Name',
    ]);
  } else if (process.platform === 'darwin') {
    out = await tryCommand('sh', [
      '-c',
      'system_profiler SPDisplaysDataType | grep "Chipset Model" | cut -d: -f2',
    ]);
  } else {
    out = await tryCommand('sh', [
      '-c',
      "lspci 2>/dev/null | grep -iE 'vga|3d|display' | cut -d: -f3",
    ]);
  }
  return (out ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
};

const packageVersion = (name: string): string | null => {
  const file = path.join(PROJECT_ROOT, 'node_modules', ...name.split('/'), 'package.json');
  if (!existsSync(file)) return null;
  return (JSON.parse(readFileSync(file, 'utf8')) as {version?: string}).version ?? null;
};

export const runDoctor = async (): Promise<DoctorReport> => {
  const checks: DoctorCheck[] = [];
  const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
  const nodeOk = major > 22 || (major === 22 && minor >= 12);
  checks.push({
    name: 'Node.js',
    status: nodeOk ? 'ok' : 'fail',
    detail: `${process.versions.node}${nodeOk ? '' : ' (need 22.12 or newer)'}`,
  });

  // npm is a .cmd script on Windows, which Node only starts through a shell.
  const npm = await tryShell('npm --version');
  checks.push({
    name: 'npm',
    status: npm ? 'ok' : 'warn',
    detail: npm ? firstLine(npm) : 'not found on PATH',
  });

  const git = await tryCommand('git', ['--version']);
  checks.push({
    name: 'Git',
    status: git ? 'ok' : 'warn',
    detail: git
      ? firstLine(git).replace('git version ', '')
      : 'not found (only needed to contribute)',
  });

  const ffmpeg = await tryCommand('ffmpeg', ['-version']);
  checks.push({
    name: 'FFmpeg',
    status: ffmpeg ? 'ok' : 'warn',
    detail: ffmpeg
      ? firstLine(ffmpeg).replace(/ Copyright.*/, '')
      : 'not on PATH; rendering still works with the FFmpeg bundled with Remotion',
  });
  const ffprobe = await tryCommand('ffprobe', ['-version']);
  checks.push({
    name: 'FFprobe',
    status: ffprobe ? 'ok' : 'warn',
    detail: ffprobe
      ? firstLine(ffprobe).replace(/ Copyright.*/, '')
      : 'not on PATH; `amk verify` falls back to Remotion’s copy',
  });

  let browserDetail: DoctorCheck;
  try {
    const browser = findSystemBrowser();
    browserDetail = browser
      ? {name: 'Browser', status: 'ok', detail: `${browser.kind} at ${browser.path}`}
      : {
          name: 'Browser',
          status: 'warn',
          detail:
            'no Chrome/Edge found; Remotion downloads Chrome Headless Shell (~100 MB) on first render',
        };
  } catch (error) {
    browserDetail = {name: 'Browser', status: 'fail', detail: (error as Error).message};
  }
  checks.push(browserDetail);

  const remotion = packageVersion('remotion');
  checks.push({
    name: 'Remotion',
    status: remotion ? 'ok' : 'fail',
    detail: remotion ?? 'not installed: run npm install',
  });
  const fonts = ['cairo', 'tajawal', 'amiri', 'noto-kufi-arabic', 'ibm-plex-sans-arabic'].filter(
    (f) => !existsSync(path.join(PROJECT_ROOT, 'node_modules', '@fontsource', f)),
  );
  checks.push({
    name: 'Arabic fonts',
    status: fonts.length === 0 ? 'ok' : 'fail',
    detail: fonts.length === 0 ? '5 families bundled (OFL)' : `missing: ${fonts.join(', ')}`,
  });

  let freeGb = NaN;
  try {
    const s = statfsSync(PROJECT_ROOT);
    freeGb = (s.bavail * s.bsize) / 1024 ** 3;
  } catch {
    // statfs is unavailable on some file systems
  }
  checks.push({
    name: 'Disk space',
    status: Number.isNaN(freeGb) ? 'warn' : freeGb < 2 ? 'fail' : freeGb < 10 ? 'warn' : 'ok',
    detail: Number.isNaN(freeGb) ? 'unknown' : `${freeGb.toFixed(1)} GB free`,
  });

  const cpus = os.cpus();
  const gpus = await detectGpus();
  const integratedGraphicsOnly = gpus.length > 0 && gpus.every((g) => INTEGRATED.test(g));
  const totalMemoryGb = os.totalmem() / 1024 ** 3;
  const concurrency = recommendedConcurrency(cpus.length, os.totalmem());

  const recommendations = [
    `Default --concurrency is ${concurrency}: Chrome rasterises every frame in one GPU process, so more parallel tabs rarely help. Run \`amk benchmark\` to measure this machine.`,
    'Use --preset draft (half resolution) while iterating, then --preset standard for the final file.',
    gpus.length === 0
      ? 'No graphics adapter detected (common on servers and CI). Rendering still works: the project’s Linux CI renders on machines like this.'
      : integratedGraphicsOnly
        ? 'Integrated graphics only: that is fine. Chrome draws these CSS/SVG templates through its default ANGLE backend, about 4× faster than software rendering. Only if frames come out blank, add --gl swangle.'
        : 'A dedicated GPU is present; the default ANGLE backend will use it.',
  ];
  if (totalMemoryGb < 8)
    recommendations.push('Under 8 GB of RAM: close other apps while rendering.');
  if (!Number.isNaN(freeGb) && freeGb < 10)
    recommendations.push(
      'Low disk space: ProRes 4444 overlays are large (~100 MB per 10 s at 1080p).',
    );

  return {
    checks,
    system: {
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      cpu: cpus[0]?.model.trim() ?? 'unknown',
      logicalCores: cpus.length,
      totalMemoryGb: Math.round(totalMemoryGb * 10) / 10,
      gpus,
      integratedGraphicsOnly,
    },
    recommendations,
  };
};
