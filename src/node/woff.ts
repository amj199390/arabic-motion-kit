/**
 * Minimal WOFF 1.0 reader: returns the set of code points a font maps to a glyph.
 * Used by tests to prove the bundled fonts really contain the letters we render.
 */
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';

const readTable = (buf: Buffer, tag: string): Buffer | null => {
  if (buf.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Not a WOFF 1.0 file');
  const numTables = buf.readUInt16BE(12);
  for (let i = 0; i < numTables; i++) {
    const entry = 44 + i * 20;
    if (buf.toString('latin1', entry, entry + 4) !== tag) continue;
    const offset = buf.readUInt32BE(entry + 4);
    const compLength = buf.readUInt32BE(entry + 8);
    const origLength = buf.readUInt32BE(entry + 12);
    const data = buf.subarray(offset, offset + compLength);
    return compLength < origLength ? inflateSync(data) : Buffer.from(data);
  }
  return null;
};

/** Glyph id of a code point in a format-4 subtable (0 = missing). */
const glyphFormat4 = (t: Buffer, at: number, cp: number): number => {
  const segCount = t.readUInt16BE(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + segCount * 2 + 2;
  const deltas = starts + segCount * 2;
  const rangeOffsets = deltas + segCount * 2;
  for (let s = 0; s < segCount; s++) {
    const end = t.readUInt16BE(ends + s * 2);
    const start = t.readUInt16BE(starts + s * 2);
    if (cp < start || cp > end) continue;
    const delta = t.readInt16BE(deltas + s * 2);
    const rangeOffsetAt = rangeOffsets + s * 2;
    const rangeOffset = t.readUInt16BE(rangeOffsetAt);
    if (rangeOffset === 0) return (cp + delta) & 0xffff;
    const g = t.readUInt16BE(rangeOffsetAt + rangeOffset + (cp - start) * 2);
    return g === 0 ? 0 : (g + delta) & 0xffff;
  }
  return 0;
};

/**
 * Advance width of each code point in em (`null` when the font has no glyph for it).
 * Used to size the fixed digit boxes of StatCounter.
 */
export const woffAdvancesEm = (file: string, codePoints: readonly number[]): (number | null)[] => {
  const buf = readFileSync(file);
  const cmap = readTable(buf, 'cmap');
  const head = readTable(buf, 'head');
  const hhea = readTable(buf, 'hhea');
  const hmtx = readTable(buf, 'hmtx');
  if (!cmap || !head || !hhea || !hmtx) throw new Error(`Missing tables in ${file}`);
  const unitsPerEm = head.readUInt16BE(18);
  const numberOfHMetrics = hhea.readUInt16BE(34);
  let sub = -1;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const rec = 4 + i * 8;
    const platform = cmap.readUInt16BE(rec);
    const encoding = cmap.readUInt16BE(rec + 2);
    const offset = cmap.readUInt32BE(rec + 4);
    if ((platform === 3 && encoding === 1) || platform === 0) {
      if (cmap.readUInt16BE(offset) === 4) sub = offset;
    }
  }
  if (sub < 0) throw new Error(`No format-4 cmap in ${file}`);
  return codePoints.map((cp) => {
    const glyph = glyphFormat4(cmap, sub, cp);
    if (glyph === 0) return null;
    const metric = Math.min(glyph, numberOfHMetrics - 1);
    return hmtx.readUInt16BE(metric * 4) / unitsPerEm;
  });
};

const format4 = (t: Buffer, at: number, out: Set<number>): void => {
  const segCount = t.readUInt16BE(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + segCount * 2 + 2;
  const deltas = starts + segCount * 2;
  const rangeOffsets = deltas + segCount * 2;
  for (let s = 0; s < segCount; s++) {
    const end = t.readUInt16BE(ends + s * 2);
    const start = t.readUInt16BE(starts + s * 2);
    const delta = t.readInt16BE(deltas + s * 2);
    const rangeOffsetAt = rangeOffsets + s * 2;
    const rangeOffset = t.readUInt16BE(rangeOffsetAt);
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let glyph: number;
      if (rangeOffset === 0) glyph = (c + delta) & 0xffff;
      else {
        const g = t.readUInt16BE(rangeOffsetAt + rangeOffset + (c - start) * 2);
        glyph = g === 0 ? 0 : (g + delta) & 0xffff;
      }
      if (glyph !== 0) out.add(c);
    }
  }
};

const format12 = (t: Buffer, at: number, out: Set<number>): void => {
  const groups = t.readUInt32BE(at + 12);
  for (let g = 0; g < groups; g++) {
    const base = at + 16 + g * 12;
    const start = t.readUInt32BE(base);
    const end = t.readUInt32BE(base + 4);
    for (let c = start; c <= end; c++) out.add(c);
  }
};

/** Code points that the font maps to a real glyph. */
export const woffCodePoints = (file: string): Set<number> => {
  const cmap = readTable(readFileSync(file), 'cmap');
  if (!cmap) throw new Error(`No cmap table in ${file}`);
  const out = new Set<number>();
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i++) {
    const rec = 4 + i * 8;
    const platform = cmap.readUInt16BE(rec);
    const encoding = cmap.readUInt16BE(rec + 2);
    const offset = cmap.readUInt32BE(rec + 4);
    const isUnicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!isUnicode) continue;
    const format = cmap.readUInt16BE(offset);
    if (format === 4) format4(cmap, offset, out);
    else if (format === 12) format12(cmap, offset, out);
  }
  return out;
};
