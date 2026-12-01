/** Parse `HH:MM:SS,mmm`, `HH:MM:SS.mmm`, `MM:SS.mmm` (WebVTT) into milliseconds. */
const TIMESTAMP = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?$/;

export const parseTimestamp = (value: string): number => {
  const match = TIMESTAMP.exec(value.trim());
  if (!match) throw new Error(`Invalid timestamp: "${value}"`);
  const [, h = '0', m = '0', s = '0', frac = '0'] = match;
  const minutes = Number(m);
  const seconds = Number(s);
  if (minutes > 59 || seconds > 59) throw new Error(`Invalid timestamp: "${value}"`);
  return Number(h) * 3_600_000 + minutes * 60_000 + seconds * 1000 + Number(frac.padEnd(3, '0'));
};

const pad = (n: number, width: number): string => String(n).padStart(width, '0');

/** Format milliseconds as an SRT timestamp `HH:MM:SS,mmm`. */
export const formatSrtTimestamp = (ms: number): string => {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(total % 1000, 3)}`;
};

/** Format milliseconds as a WebVTT timestamp `HH:MM:SS.mmm`. */
export const formatVttTimestamp = (ms: number): string => formatSrtTimestamp(ms).replace(',', '.');

/** Split a `start --> end [settings]` line. Returns `null` when the line is not a timing line. */
export const parseTimingLine = (line: string): {startMs: number; endMs: number} | null => {
  const idx = line.indexOf('-->');
  if (idx === -1) return null;
  const start = line.slice(0, idx).trim();
  const end = (
    line
      .slice(idx + 3)
      .trim()
      .split(/\s+/)[0] ?? ''
  ).trim();
  const startMs = parseTimestamp(start);
  const endMs = parseTimestamp(end);
  return {startMs, endMs: Math.max(startMs, endMs)};
};
