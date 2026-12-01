import {readFileSync} from 'node:fs';
import path from 'node:path';
import {describe, expect, it} from 'vitest';
import {parseEmphasis, stripEmphasis} from '../../src/core/arabic/emphasis';
import {FORMAT_SIZES, FPS} from '../../src/templates/common';
import {
  calculateKineticCaptionsMetadata,
  kineticCaptionsDuration,
  kineticCaptionsSchema,
} from '../../src/templates/KineticCaptions/schema';
import {listRevealSchema, listRevealTiming} from '../../src/templates/ListReveal/schema';
import {lowerThirdSchema, lowerThirdTiming} from '../../src/templates/LowerThird/schema';
import {quoteCardSchema, quoteCardTiming} from '../../src/templates/QuoteCard/schema';
import {findTemplate, templates} from '../../src/templates/registry';
import {statCounterSchema, statCounterTiming} from '../../src/templates/StatCounter/schema';
import {
  calculateTitleRevealMetadata,
  titleRevealTiming,
  type TitleRevealProps,
} from '../../src/templates/TitleReveal/schema';
import {contrastRatio, readableOn, resolveTheme, themeNames, themes} from '../../src/theme/themes';

const root = path.resolve(import.meta.dirname, '..', '..');
const readExample = (file: string): Record<string, unknown> =>
  JSON.parse(readFileSync(path.join(root, file), 'utf8'));

const title: TitleRevealProps = {
  format: 'landscape',
  theme: 'midnight',
  kicker: 'الحلقة ١',
  title: 'عنوان *قصير*',
  subtitle: '',
  align: 'center',
  animation: 'words',
  pattern: true,
  holdSeconds: 2,
};

const metadataInput = <T>(props: T) => ({
  props,
  defaultProps: props,
  abortSignal: new AbortController().signal,
  compositionId: 'test',
  isRendering: true,
});

describe('emphasis', () => {
  it('marks words between asterisks', () => {
    expect(parseEmphasis('اصنع *فيديو عربي* بسهولة')).toEqual([
      {text: 'اصنع', emphasized: false},
      {text: 'فيديو', emphasized: true},
      {text: 'عربي', emphasized: true},
      {text: 'بسهولة', emphasized: false},
    ]);
  });

  it('keeps punctuation next to markers', () => {
    expect(parseEmphasis('ومن زرع *حصد*.')).toEqual([
      {text: 'ومن', emphasized: false},
      {text: 'زرع', emphasized: false},
      {text: 'حصد.', emphasized: true},
    ]);
    expect(parseEmphasis('«*كلمة*»')).toEqual([{text: '«كلمة»', emphasized: true}]);
  });

  it('treats unclosed or lone asterisks literally', () => {
    expect(parseEmphasis('نجمة * وحيدة')).toEqual([
      {text: 'نجمة', emphasized: false},
      {text: '*', emphasized: false},
      {text: 'وحيدة', emphasized: false},
    ]);
    expect(stripEmphasis('*غير مغلق')).toBe('*غير مغلق');
    expect(stripEmphasis('*أ* و *ب*')).toBe('أ و ب');
  });
});

describe('registry and example props', () => {
  it('has six templates with unique ids', () => {
    expect(templates).toHaveLength(6);
    expect(new Set(templates.map((t) => t.id)).size).toBe(6);
  });

  it('finds templates case-insensitively and by kebab-case', () => {
    expect(findTemplate('titlereveal')?.id).toBe('TitleReveal');
    expect(findTemplate('lower-third')?.id).toBe('LowerThird');
    expect(findTemplate('nope')).toBeUndefined();
  });

  for (const t of templates) {
    it(`${t.id}: example props are complete and valid`, () => {
      const result = t.schema.safeParse(readExample(t.example));
      expect(
        result.success,
        result.success ? '' : JSON.stringify(result.error.issues, null, 2),
      ).toBe(true);
    });
  }

  it('rejects bad props with useful paths', () => {
    const result = findTemplate('TitleReveal')!.schema.safeParse({
      ...title,
      title: '',
      format: 'tall',
    });
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['title', 'format']));
  });
});

describe('timing and metadata', () => {
  it('sizes compositions from the format prop', async () => {
    for (const format of ['landscape', 'portrait', 'square'] as const) {
      const meta = await calculateTitleRevealMetadata(metadataInput({...title, format}));
      expect(meta.width).toBe(FORMAT_SIZES[format].width);
      expect(meta.height).toBe(FORMAT_SIZES[format].height);
      expect(meta.fps).toBe(FPS);
    }
  });

  it('grows the title duration with hold time and word count', () => {
    const base = titleRevealTiming(title, FPS).total;
    expect(titleRevealTiming({...title, holdSeconds: 4}, FPS).total).toBe(base + 2 * FPS);
    expect(
      titleRevealTiming({...title, title: 'عنوان أطول بكثير من العنوان الأول هنا'}, FPS).total,
    ).toBeGreaterThan(base);
  });

  it('keeps every intro phase in order', () => {
    const t = titleRevealTiming({...title, subtitle: 'سطر'}, FPS);
    expect(t.kickerStart).toBeLessThan(t.wordsStart);
    expect(t.wordsStart).toBeLessThan(t.ruleStart);
    expect(t.ruleStart).toBeLessThan(t.subtitleStart);
    expect(t.subtitleStart).toBeLessThan(t.exitStart);
    expect(t.exitStart).toBeLessThan(t.total);
  });

  it('times the other templates sensibly', () => {
    const lt = lowerThirdTiming(
      lowerThirdSchema.parse(readExample('examples/props/lower-third.json')),
      FPS,
    );
    expect(lt.exitStart - lt.roleIn).toBeGreaterThanOrEqual(4 * FPS);
    const quote = quoteCardSchema.parse(readExample('examples/props/quote-card.json'));
    const q = quoteCardTiming({...quote, quote: 'كلمة '.repeat(80).trim()}, FPS);
    expect(q.ruleStart).toBeLessThan(5 * FPS); // long quotes reveal faster
    const s = statCounterTiming(
      statCounterSchema.parse(readExample('examples/props/stat-counter.json')),
      FPS,
    );
    expect(s.countEnd - s.countStart).toBe(Math.round(2.2 * FPS));
    const l = listRevealTiming(
      listRevealSchema.parse(readExample('examples/props/list-reveal.json')),
      FPS,
    );
    expect(l.total).toBeGreaterThan(l.itemsStart + 2 * l.itemStep);
  });

  it('ends captions after the last word plus the tail', async () => {
    const props = kineticCaptionsSchema.parse(readExample('examples/props/kinetic-captions.json'));
    expect(kineticCaptionsDuration(props, FPS)).toBe(Math.ceil(5.4 * FPS) + Math.round(0.5 * FPS));
    const meta = await calculateKineticCaptionsMetadata(metadataInput(props));
    expect(meta.height).toBe(1920);
    expect(kineticCaptionsDuration({...props, captions: [], tailSeconds: 0}, FPS)).toBe(FPS);
  });
});

describe('themes', () => {
  for (const name of themeNames) {
    it(`${name}: meets WCAG contrast for text, muted text and accent labels`, () => {
      const t = themes[name];
      expect(t.name).toBe(name);
      expect(contrastRatio(t.text, t.background)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(t.text, t.surface)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(t.muted, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, t.background)).toBeGreaterThanOrEqual(3);
    });
  }

  it('computes contrast ratios like WCAG', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
    expect(readableOn('#FFFF00')).toBe('#111111');
    expect(readableOn('#000080')).toBe('#FFFFFF');
  });

  it('swaps in a brand accent with a readable text colour', () => {
    expect(resolveTheme('midnight', '#ffffff').onAccent).toBe('#111111');
    expect(resolveTheme('midnight', '#1a1a1a').onAccent).toBe('#FFFFFF');
    expect(resolveTheme('sand').accent).toBe(themes.sand.accent);
  });
});
