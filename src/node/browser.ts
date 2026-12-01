/**
 * Find a Chromium-based browser that is already installed, so rendering works
 * offline and without Remotion downloading its own Chrome Headless Shell.
 *
 * Order: AMK_BROWSER_EXECUTABLE → installed Chrome → installed Edge → Chromium.
 * Set AMK_USE_SYSTEM_BROWSER=0 to let Remotion manage its own browser instead.
 */
import {existsSync} from 'node:fs';
import path from 'node:path';

export type BrowserChoice = {
  readonly path: string;
  readonly kind: 'chrome' | 'edge' | 'chromium' | 'custom';
  readonly source: 'env' | 'detected';
};

type Candidate = {readonly path: string; readonly kind: BrowserChoice['kind']};

const windowsCandidates = (env: NodeJS.ProcessEnv): Candidate[] => {
  const roots = [env['ProgramFiles'], env['ProgramFiles(x86)'], env['LOCALAPPDATA']].filter(
    (p): p is string => typeof p === 'string' && p.length > 0,
  );
  return [
    ...roots.map((root) => ({
      path: path.win32.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      kind: 'chrome' as const,
    })),
    ...roots.map((root) => ({
      path: path.win32.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      kind: 'edge' as const,
    })),
  ];
};

const macCandidates: Candidate[] = [
  {path: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', kind: 'chrome'},
  {path: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', kind: 'edge'},
  {path: '/Applications/Chromium.app/Contents/MacOS/Chromium', kind: 'chromium'},
];

const linuxCandidates: Candidate[] = [
  {path: '/usr/bin/google-chrome-stable', kind: 'chrome'},
  {path: '/usr/bin/google-chrome', kind: 'chrome'},
  {path: '/usr/bin/microsoft-edge', kind: 'edge'},
  {path: '/usr/bin/chromium', kind: 'chromium'},
  {path: '/usr/bin/chromium-browser', kind: 'chromium'},
];

export const browserCandidates = (
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
): Candidate[] =>
  platform === 'win32'
    ? windowsCandidates(env)
    : platform === 'darwin'
      ? macCandidates
      : linuxCandidates;

export const findSystemBrowser = (
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  exists: (p: string) => boolean = existsSync,
): BrowserChoice | null => {
  const custom = env['AMK_BROWSER_EXECUTABLE'];
  if (custom) {
    if (!exists(custom))
      throw new Error(`AMK_BROWSER_EXECUTABLE points to a missing file: ${custom}`);
    return {path: custom, kind: 'custom', source: 'env'};
  }
  if (env['AMK_USE_SYSTEM_BROWSER'] === '0') return null;
  const found = browserCandidates(platform, env).find((c) => exists(c.path));
  return found ? {path: found.path, kind: found.kind, source: 'detected'} : null;
};
