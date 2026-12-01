import {describe, expect, it} from 'vitest';
import {
  cleanText,
  convertDigits,
  detectDirection,
  firstStrongDirection,
  fitFontSize,
  formatNumber,
  normalizeForMatching,
  readingLength,
  splitArabicLetters,
  splitWords,
  stripDiacritics,
  stripTatweel,
  toArabicIndicDigits,
  toLatinDigits,
  wrapWords,
} from '../../src/core/arabic';

const ZWJ = '\u200D';

describe('direction', () => {
  it('detects Arabic lines as rtl', () => {
    expect(detectDirection('مرحبا بالعالم')).toBe('rtl');
  });

  it('keeps rtl when an Arabic line starts with a Latin brand name', () => {
    expect(detectDirection('Remotion أداة رائعة لصناعة الفيديو')).toBe('rtl');
  });

  it('detects English lines as ltr', () => {
    expect(detectDirection('Hello world from the kit')).toBe('ltr');
  });

  it('breaks ties with the first strong character', () => {
    expect(detectDirection('Hello مرحبا')).toBe('ltr');
    expect(detectDirection('مرحبا Hello')).toBe('rtl');
  });

  it('uses the fallback for text without letters', () => {
    expect(detectDirection('2026 — 100%')).toBe('rtl');
    expect(detectDirection('2026', 'ltr')).toBe('ltr');
  });

  it('accepts a word array', () => {
    expect(detectDirection(['واحد', 'two', 'ثلاثة'])).toBe('rtl');
  });

  it('finds the first strong direction', () => {
    expect(firstStrongDirection('123 abc')).toBe('ltr');
    expect(firstStrongDirection('«عربي»')).toBe('rtl');
    expect(firstStrongDirection('42!')).toBeNull();
  });
});

describe('normalize', () => {
  it('cleans whitespace, bidi controls and zero-width spaces without touching letters', () => {
    expect(cleanText('  مرحبا\u200F   \u202Bبكم\u202C\u200B\n  هنا ')).toBe('مرحبا بكم هنا');
  });

  it('keeps tatweel and harakat by default and can remove them', () => {
    const text = 'جَمِيــل';
    expect(cleanText(text)).toBe(text);
    expect(cleanText(text, {stripTatweel: true, stripDiacritics: true})).toBe('جميل');
    expect(stripTatweel('كـــتاب')).toBe('كتاب');
    expect(stripDiacritics('مُحَمَّد')).toBe('محمد');
  });

  it('folds spelling variants for matching', () => {
    expect(normalizeForMatching('إِلى المدرسةِ')).toBe(normalizeForMatching('الي المدرسه'));
    expect(normalizeForMatching('٢٠٢٦ ی ک')).toBe('2026 ي ك');
  });

  it('counts reading length without marks, punctuation or spaces', () => {
    // مرحبا (5) + يا (2) + صديقي (5)
    expect(readingLength('مَرْحَباً، يا صديقي!')).toBe(12);
  });
});

describe('digits', () => {
  it('converts between Latin and Arabic-Indic digits', () => {
    expect(toArabicIndicDigits('2026')).toBe('٢٠٢٦');
    expect(toLatinDigits('٢٠٢٦ و ۱۴۰۵')).toBe('2026 و 1405');
    expect(convertDigits('١٢ and 34', 'arabic')).toBe('١٢ and ٣٤');
    expect(convertDigits('١٢ and 34', 'latin')).toBe('12 and 34');
  });

  it('formats numbers deterministically', () => {
    expect(formatNumber(1234567)).toBe('١٬٢٣٤٬٥٦٧');
    expect(formatNumber(1234.5, {digits: 'latin', decimals: 2})).toBe('1,234.50');
    expect(formatNumber(2500.25, {digits: 'arabic', decimals: 1})).toBe('٢٬٥٠٠٫٣');
    expect(formatNumber(1000, {grouping: false, digits: 'latin'})).toBe('1000');
    expect(formatNumber(-42, {digits: 'latin'})).toBe(`${String.fromCharCode(0x2212)}42`);
    expect(formatNumber(-42, {digits: 'latin'})).toHaveLength(3);
    expect(formatNumber(-0.0001, {digits: 'latin'})).toBe('0');
    expect(formatNumber(Number.NaN)).toBe('—');
  });
});

describe('split', () => {
  it('splits words and keeps punctuation attached', () => {
    expect(splitWords('  مرحبا،   كيف   الحال؟ ')).toEqual(['مرحبا،', 'كيف', 'الحال؟']);
    expect(splitWords('   ')).toEqual([]);
  });

  it('splits letters with joiners so Arabic stays connected', () => {
    // ب joins both sides, ا joins only to the previous letter, ب is last.
    expect(splitArabicLetters('باب')).toEqual([`ب${ZWJ}`, `${ZWJ}ا`, 'ب']);
  });

  it('keeps lam-alef, harakat and digit runs together', () => {
    const units = splitArabicLetters('سلامٌ 2026');
    expect(units).toContain(`${ZWJ}لا`);
    expect(units.some((u) => u.includes('مٌ'))).toBe(true);
    expect(units).toContain('2026');
    expect(units.join('').replaceAll(ZWJ, '')).toBe('سلامٌ 2026');
  });

  it('never joins across hamza or spaces', () => {
    const units = splitArabicLetters('ماء بارد');
    expect(units.join('').replaceAll(ZWJ, '')).toBe('ماء بارد');
    expect(units).toContain('ء');
    expect(units).toContain(' ');
  });

  it('wraps words greedily by character count', () => {
    expect(wrapWords(['واحد', 'اثنان', 'ثلاثة', 'أربعة'], 11)).toEqual([
      ['واحد', 'اثنان'],
      ['ثلاثة', 'أربعة'],
    ]);
    expect(wrapWords(['كلمةطويلةجدا', 'قصيرة'], 5)).toEqual([['كلمةطويلةجدا'], ['قصيرة']]);
  });

  it('estimates a font size within bounds', () => {
    const short = fitFontSize({text: 'قصير', maxWidthPx: 1000, lines: 1, max: 160, min: 40});
    const long = fitFontSize({
      text: 'عنوان طويل جدا يحتاج إلى خط أصغر حتى يتسع في السطرين',
      maxWidthPx: 1000,
      lines: 2,
      max: 160,
      min: 40,
    });
    expect(short).toBe(160);
    expect(long).toBeLessThan(160);
    expect(long).toBeGreaterThanOrEqual(40);
  });
});
