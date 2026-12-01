import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {getLayout} from '../../src/components/layout';
import {detectDirection} from '../../src/core/arabic/direction';
import {normalizeForMatching} from '../../src/core/arabic/normalize';
import {splitArabicLetters} from '../../src/core/arabic/split';
import {buildCaptionPages, parseCaptionFile} from '../../src/core/captions';
import {bundledFontFiles, missingArabicCodePoints} from '../../src/node/font-files';
import {woffCodePoints} from '../../src/node/woff';
import {missingArabicGlyphs} from '../../src/theme/font-coverage';
import {
  fontCovers,
  fontFamilies,
  resolveFontFamily,
  themes,
  withFontsFor,
} from '../../src/theme/themes';
import {
  titleLetterUnits,
  titleRevealSchema,
  titleRevealTiming,
} from '../../src/templates/TitleReveal/schema';

const root = path.resolve(import.meta.dirname, '..', '..');
const range = (from: number, to: number): number[] =>
  Array.from({length: to - from + 1}, (_, i) => from + i);

/** What every bundled font must draw for Modern Standard Arabic. */
const CORE_ARABIC = [
  ...range(0x0621, 0x063a), // hamza … ghain
  0x0640, // tatweel
  ...range(0x0641, 0x064a), // feh … yeh
  ...range(0x064b, 0x0652), // harakat
  ...range(0x0660, 0x0669), // Arabic-Indic digits
  0x060c,
  0x061b,
  0x061f, // ، ؛ ؟
  0x066a, // ٪
];

describe('bundled fonts', () => {
  it('the generated coverage table matches the installed font files (run npm run fonts:coverage)', () => {
    for (const family of fontFamilies) {
      expect(missingArabicGlyphs[family], family).toEqual(
        missingArabicCodePoints(bundledFontFiles(family)),
      );
    }
  });

  for (const family of fontFamilies) {
    it(`${family} draws every core Arabic letter, mark, digit and punctuation in every bundled weight`, () => {
      for (const file of bundledFontFiles(family)) {
        const cps = woffCodePoints(file);
        const missing = CORE_ARABIC.filter((cp) => !cps.has(cp)).map((cp) => cp.toString(16));
        expect(missing, path.basename(file)).toEqual([]);
      }
    });
  }

  it('records the real gaps: Cairo and Tajawal have no ڭ, Tajawal has no ٬ ٫', () => {
    expect(fontCovers('Cairo', 'ڭال')).toBe(false);
    expect(fontCovers('Tajawal', 'ڭال')).toBe(false);
    expect(fontCovers('Tajawal', '١٢٬٥٠٠')).toBe(false);
    expect(fontCovers('Noto Kufi Arabic', 'ڭال ڤيديو پاپا چاي')).toBe(true);
    expect(fontCovers('Amiri', 'ڭال ڤيديو پاپا چاي')).toBe(true);
  });
});

describe('font substitution', () => {
  it('keeps the theme font when it has every letter', () => {
    expect(resolveFontFamily('Cairo', 'مرحبا بالعالم 2026')).toBe('Cairo');
  });

  it('switches the whole block to a font that has Darija letters', () => {
    expect(resolveFontFamily('Cairo', 'ڭاع الكلمات')).toBe('Noto Kufi Arabic');
    expect(resolveFontFamily('Tajawal', 'ڭاع')).toBe('Noto Kufi Arabic');
    expect(resolveFontFamily('Tajawal', '١٢٬٥٠٠')).toBe('Noto Kufi Arabic');
    expect(resolveFontFamily('Amiri', 'ڭاع')).toBe('Amiri');
  });

  it('applies to every role of a theme at once', () => {
    const t = withFontsFor(themes.midnight, ['صاوب ڤيديو', 'ڭاع']);
    expect([t.heading.family, t.body.family, t.display.family]).toEqual([
      'Noto Kufi Arabic',
      'Noto Kufi Arabic',
      'Amiri',
    ]);
    expect(t.heading.weight).toBe(themes.midnight.heading.weight);
    expect(withFontsFor(themes.midnight, ['مرحبا'])).toEqual(themes.midnight);
  });
});

describe('Moroccan Darija', () => {
  it('folds Darija letters for matching against transcripts', () => {
    expect(normalizeForMatching('ڭال')).toBe(normalizeForMatching('كال'));
    expect(normalizeForMatching('ڤيديو')).toBe(normalizeForMatching('فيديو'));
    expect(normalizeForMatching('پاپا چاي')).toBe(normalizeForMatching('بابا جاي'));
  });

  it('detects direction for Darija mixed with French', () => {
    expect(detectDirection('ڭاع الكلمات كيبانو مزيان، حتى les mots')).toBe('rtl');
    expect(detectDirection('les mots en français وصافي')).toBe('ltr');
  });

  it('treats Darija letters as joining letters when splitting', () => {
    const units = splitArabicLetters('ڭال');
    expect(units.join('').replaceAll('\u200D', '')).toBe('ڭال');
    expect(units[0]?.endsWith('\u200D')).toBe(true); // ڭ connects to ا
  });

  it('lays out code-switched pages in the direction of the surrounding Darija', () => {
    const srt = readFileSync(path.join(root, 'examples', 'captions', 'sample-darija.srt'), 'utf8');
    const pages = buildCaptionPages(parseCaptionFile(srt, 'x.srt').captions);
    const mixed = pages.find((p) => p.text.includes('حتى') && p.text.includes('les'));
    expect(mixed?.direction).toBe('rtl');
    // A page written only in French keeps its own direction inside an Arabic transcript.
    const w = (text: string, startMs: number, pageBreakAfter = false) => ({
      text,
      startMs,
      endMs: startMs + 300,
      timestampMs: null,
      confidence: null,
      pageBreakAfter,
    });
    const own = buildCaptionPages([
      w('مرحبا', 0),
      w(' بيكم', 300),
      w(' بزاف', 600, true),
      w(' les', 900),
      w(' mots', 1200),
    ]);
    expect(own.map((p) => [p.text, p.direction])).toEqual([
      ['مرحبا بيكم بزاف', 'rtl'],
      ['les mots', 'ltr'],
    ]);
  });

  it('parses the Darija sample SRT, French words included', () => {
    const srt = readFileSync(path.join(root, 'examples', 'captions', 'sample-darija.srt'), 'utf8');
    const {captions, format} = parseCaptionFile(srt, 'sample-darija.srt');
    expect(format).toBe('srt');
    expect(captions[0]).toMatchObject({text: 'السلام', startMs: 500});
    expect(captions.some((c) => c.text.trim() === 'ڭاع')).toBe(true);
    expect(captions.some((c) => c.text.trim() === 'français.')).toBe(true);
    expect(captions[captions.length - 1]?.endMs).toBe(10_800);
  });

  it('validates the Darija example props', () => {
    const props = JSON.parse(
      readFileSync(path.join(root, 'examples', 'props', 'darija-title.json'), 'utf8'),
    );
    expect(titleRevealSchema.safeParse(props).success).toBe(true);
  });
});

describe('letter animation timing', () => {
  it('counts letter units like LetterReveal and keeps the reveal short', () => {
    expect(titleLetterUnits('لا *باب*')).toBe(4); // لا is one ligature unit; ب ا ب
    const base = {
      format: 'landscape' as const,
      theme: 'midnight' as const,
      kicker: '',
      title: 'عنوان طويل جدا يحتوي على حروف كثيرة لاختبار السرعة',
      subtitle: '',
      align: 'center' as const,
      pattern: true,
      holdSeconds: 1,
    };
    const letters = titleRevealTiming({...base, animation: 'letters'}, 30);
    expect(letters.ruleStart - letters.wordsStart).toBeLessThanOrEqual(
      Math.round(1.6 * 30 + 0.25 * 30) + 1,
    );
  });
});

describe('safe areas', () => {
  it('keeps portrait text clear of the right-hand action buttons', () => {
    const l = getLayout(1080, 1920);
    expect(l.safe.right).toBeGreaterThan(l.safe.left);
    expect(l.contentWidth).toBe(1080 - 80 - 140);
    expect(l.safePadding).toBe('250px 140px 420px 80px');
  });

  it('is symmetric in landscape and square', () => {
    expect(getLayout(1920, 1080).safe.left).toBe(getLayout(1920, 1080).safe.right);
    expect(getLayout(1080, 1080).contentWidth).toBe(880);
  });
});
