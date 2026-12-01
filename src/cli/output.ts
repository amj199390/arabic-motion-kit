import {styleText} from 'node:util';

type Style = Parameters<typeof styleText>[0];

const paint = (style: Style, text: string): string => {
  try {
    return styleText(style, text);
  } catch {
    return text;
  }
};

export const c = {
  bold: (t: string) => paint('bold', t),
  dim: (t: string) => paint('dim', t),
  green: (t: string) => paint('green', t),
  yellow: (t: string) => paint('yellow', t),
  red: (t: string) => paint('red', t),
  cyan: (t: string) => paint('cyan', t),
};

export const symbols = {ok: c.green('✔'), warn: c.yellow('!'), fail: c.red('✖'), info: c.cyan('›')};

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
};

export const formatSeconds = (s: number): string =>
  s < 60 ? `${s.toFixed(1)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;

/** Render a simple aligned table. */
export const table = (
  rows: readonly (readonly string[])[],
  headers?: readonly string[],
): string => {
  const all = headers ? [headers, ...rows] : rows;
  // eslint-disable-next-line no-control-regex
  const visible = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '').length;
  const widths = all[0]?.map((_, col) => Math.max(...all.map((r) => visible(r[col] ?? '')))) ?? [];
  const line = (r: readonly string[]) =>
    r.map((cell, i) => cell + ' '.repeat(Math.max(0, (widths[i] ?? 0) - visible(cell)))).join('  ');
  const out = all.map(line);
  if (headers) out.splice(1, 0, widths.map((w) => '─'.repeat(w)).join('  '));
  return out.join('\n');
};

/** A progress line that redraws in place on a terminal and prints every 25 % otherwise. */
export const createProgress = (label: string) => {
  const tty = Boolean(process.stdout.isTTY);
  let lastBucket = -1;
  return {
    update(progress: number, detail = ''): void {
      const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
      if (tty) {
        const width = 24;
        const filled = Math.round((pct / 100) * width);
        process.stdout.write(
          `\r${label} ${c.cyan('█'.repeat(filled))}${c.dim('░'.repeat(width - filled))} ${String(pct).padStart(3)}% ${c.dim(detail)}   `,
        );
      } else {
        const bucket = Math.floor(pct / 25);
        if (bucket !== lastBucket) {
          lastBucket = bucket;
          console.log(`${label} ${pct}% ${detail}`);
        }
      }
    },
    done(): void {
      if (tty) process.stdout.write('\n');
    },
  };
};
