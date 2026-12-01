import {describe, expect, it} from 'vitest';
import {groupBidiRuns, resolveWordDirections} from '../../src/core/arabic/bidi';
import {splitWords} from '../../src/core/arabic/split';

/** Group a sentence and show each group as text, marking runs against the base direction. */
const groups = (text: string, base: 'rtl' | 'ltr') =>
  groupBidiRuns(splitWords(text), (w) => w, base).map((g) =>
    g.direction === base
      ? g.items.map((i) => i.item).join(' ')
      : `[${g.direction}: ${g.items.map((i) => i.item).join(' ')}]`,
  );

describe('word-level bidi runs', () => {
  it('groups several French words inside a Darija line', () => {
    expect(groups('حتى les mots en français.', 'rtl')).toEqual([
      'حتى',
      '[ltr: les mots en français.]',
    ]);
  });

  it('groups an Arabic name inside an English line', () => {
    expect(groups('Youssef El Amrani · يوسف العمراني', 'ltr')).toEqual([
      'Youssef',
      'El',
      'Amrani',
      '·',
      '[rtl: يوسف العمراني]',
    ]);
  });

  it('keeps a number with the Latin word before it (rule W7)', () => {
    expect(groups('استخدم Remotion 4 اليوم', 'rtl')).toEqual([
      'استخدم',
      '[ltr: Remotion 4]',
      'اليوم',
    ]);
  });

  it('leaves numbers between Arabic words in the Arabic flow', () => {
    expect(groups('في 2026 كان', 'rtl')).toEqual(['في', '2026', 'كان']);
  });

  it('gives a neutral between two Latin words their direction (rule N1)', () => {
    expect(groups('قال New — York اليوم', 'rtl')).toEqual(['قال', '[ltr: New — York]', 'اليوم']);
  });

  it('does not group a single opposite word or same-direction words', () => {
    expect(groups('تعلّم React اليوم', 'rtl')).toEqual(['تعلّم', '[ltr: React]', 'اليوم']);
    expect(groupBidiRuns(['a', 'b', 'c'], (w) => w, 'ltr')).toHaveLength(3);
  });

  it('resolves word directions', () => {
    expect(resolveWordDirections(['مرحبا', '!', 'hello', '42'], 'rtl')).toEqual([
      'rtl',
      'rtl',
      'ltr',
      'ltr',
    ]);
  });
});
