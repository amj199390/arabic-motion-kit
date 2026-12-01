import {describe, expect, it} from 'vitest';
import {
  buildCaptionPages,
  captionsEndMs,
  cuesToCaptions,
  distributeWordTimings,
  findActivePage,
  findActiveWordIndex,
  formatSrtTimestamp,
  pagesToSrt,
  parseCaptionFile,
  parseSrt,
  parseTimestamp,
  parseTranscriptJson,
  parseVtt,
  serializeSrt,
  type Caption,
} from '../../src/core/captions';

const SRT = `\uFEFF1\r
00:00:00,500 --> 00:00:02,000\r
<i>مرحبا</i> بكم في\r
القناة\r
\r
2\r
00:00:02,500 --> 00:00:04,000\r
{\\an8}كيف حالكم اليوم؟\r
\r
`;

const word = (
  text: string,
  startMs: number,
  endMs: number,
  extra: Partial<Caption> = {},
): Caption => ({
  text,
  startMs,
  endMs,
  timestampMs: null,
  confidence: null,
  ...extra,
});

describe('timestamps', () => {
  it('parses SRT and VTT timestamps', () => {
    expect(parseTimestamp('00:00:01,250')).toBe(1250);
    expect(parseTimestamp('01:02:03.004')).toBe(3_723_004);
    expect(parseTimestamp('02:03.5')).toBe(123_500);
    expect(() => parseTimestamp('nope')).toThrow();
    expect(() => parseTimestamp('00:61:00,000')).toThrow();
  });

  it('formats SRT timestamps', () => {
    expect(formatSrtTimestamp(3_723_004)).toBe('01:02:03,004');
    expect(formatSrtTimestamp(-5)).toBe('00:00:00,000');
  });
});

describe('SRT', () => {
  it('parses cues with BOM, CRLF, tags and multi-line text', () => {
    const cues = parseSrt(SRT);
    expect(cues).toEqual([
      {startMs: 500, endMs: 2000, text: 'مرحبا بكم في القناة'},
      {startMs: 2500, endMs: 4000, text: 'كيف حالكم اليوم؟'},
    ]);
  });

  it('round-trips through serializeSrt', () => {
    const cues = parseSrt(SRT);
    expect(parseSrt(serializeSrt(cues))).toEqual(cues);
  });
});

describe('VTT', () => {
  it('skips header, notes and styles and ignores cue settings', () => {
    const vtt = `WEBVTT - Arabic

NOTE هذه ملاحظة

STYLE
::cue { color: yellow }

intro
00:01.000 --> 00:02.500 align:center line:80%
<v المتحدث>أهلا وسهلا</v>
`;
    expect(parseVtt(vtt)).toEqual([{startMs: 1000, endMs: 2500, text: 'أهلا وسهلا'}]);
  });

  it('reads karaoke inline timestamps as word timings', () => {
    const vtt = `WEBVTT

00:00:01.000 --> 00:00:03.000
<00:00:01.000><c>واحد</c><00:00:01.800><c> اثنان</c><00:00:02.400><c> ثلاثة</c>
`;
    const [cue] = parseVtt(vtt);
    expect(cue?.words?.map((w) => [w.text, w.startMs, w.endMs])).toEqual([
      ['واحد', 1000, 1800],
      ['اثنان', 1800, 2400],
      ['ثلاثة', 2400, 3000],
    ]);
  });
});

describe('word timing', () => {
  it('distributes a cue over its words, covering the whole span', () => {
    const words = distributeWordTimings(['قصير', 'كلمةطويلةجدا', 'نعم.'], 1000, 4000);
    expect(words[0]?.startMs).toBe(1000);
    expect(words[2]?.endMs).toBe(4000);
    expect(words[1]!.endMs - words[1]!.startMs).toBeGreaterThan(
      words[0]!.endMs - words[0]!.startMs,
    );
    for (let i = 1; i < words.length; i++) expect(words[i]?.startMs).toBe(words[i - 1]?.endMs);
  });

  it('converts cues to Remotion-style captions with page breaks per cue', () => {
    const {captions, estimated} = cuesToCaptions(parseSrt(SRT));
    expect(estimated).toBe(true);
    expect(captions.map((c) => c.text)).toEqual([
      'مرحبا',
      ' بكم',
      ' في',
      ' القناة',
      ' كيف',
      ' حالكم',
      ' اليوم؟',
    ]);
    expect(captions.filter((c) => c.pageBreakAfter).map((c) => c.text)).toEqual([
      ' القناة',
      ' اليوم؟',
    ]);
  });

  it('attaches punctuation-only tokens to the previous word', () => {
    const {captions} = cuesToCaptions([
      {
        startMs: 0,
        endMs: 1000,
        text: 'نعم ، صحيح',
        words: [word('نعم', 0, 300), word('،', 300, 350), word('صحيح', 400, 1000)],
      },
    ]);
    expect(captions.map((c) => c.text)).toEqual(['نعم،', ' صحيح']);
    expect(captions[0]?.endMs).toBe(350);
  });
});

describe('Whisper JSON', () => {
  it('reads faster-whisper output with word timestamps', () => {
    const json = {
      language: 'ar',
      segments: [
        {
          start: 0.2,
          end: 1.6,
          text: ' السلام عليكم',
          words: [
            {start: 0.2, end: 0.8, word: ' السلام', p: 0.98},
            {start: 0.9, end: 1.6, word: ' عليكم', p: 0.91},
          ],
        },
      ],
    };
    const parsed = parseCaptionFile(JSON.stringify(json), 'talk.json');
    expect(parsed.format).toBe('whisper-json');
    expect(parsed.estimatedWordTiming).toBe(false);
    expect(parsed.captions).toEqual([
      {text: 'السلام', startMs: 200, endMs: 800, timestampMs: 500, confidence: 0.98},
      {
        text: ' عليكم',
        startMs: 900,
        endMs: 1600,
        timestampMs: 1250,
        confidence: 0.91,
        pageBreakAfter: true,
      },
    ]);
  });

  it('fills missing WhisperX word times from neighbours', () => {
    const {cues} = parseTranscriptJson({
      segments: [
        {
          start: 0,
          end: 3,
          text: 'عندي 25 سنة',
          words: [
            {word: 'عندي', start: 0, end: 1, score: 0.9},
            {word: '25'},
            {word: 'سنة', start: 2, end: 3},
          ],
        },
      ],
    });
    expect(cues[0]?.words?.[1]).toMatchObject({text: '25', startMs: 1000, endMs: 2000});
  });

  it('estimates word timing for segments without words', () => {
    const parsed = parseCaptionFile(
      JSON.stringify([{start: 0, end: 2, text: 'جملة بدون كلمات'}]),
      'x.json',
    );
    expect(parsed.estimatedWordTiming).toBe(true);
    expect(parsed.captions).toHaveLength(3);
  });

  it('reads whisper.cpp output', () => {
    const parsed = parseCaptionFile(
      JSON.stringify({transcription: [{offsets: {from: 0, to: 1500}, text: ' مرحبا يا صديقي'}]}),
      'cpp.json',
    );
    expect(parsed.format).toBe('whisper-cpp-json');
    expect(parsed.captions.map((c) => c.text.trim())).toEqual(['مرحبا', 'يا', 'صديقي']);
  });

  it('passes through existing caption arrays and props files unchanged', () => {
    const captions = [
      word('أ', 0, 100),
      word(' ب', 100, 200, {pageBreakAfter: true}),
      word(' ج', 200, 300),
    ];
    expect(parseCaptionFile(JSON.stringify(captions), 'c.json').captions).toEqual(captions);
    expect(
      parseCaptionFile(JSON.stringify({captions, theme: 'sand'}), 'props.json').captions,
    ).toEqual(captions);
  });

  it('rejects unknown JSON and invalid files with a clear error', () => {
    expect(() => parseCaptionFile('{"foo": 1}', 'x.json')).toThrow(/Unrecognised transcript JSON/);
    expect(() => parseCaptionFile('{oops', 'x.json')).toThrow(/Could not parse JSON/);
    expect(() => parseCaptionFile('no cues here', 'x.srt')).toThrow(/No subtitle cues/);
  });

  it('sniffs the format when there is no extension', () => {
    expect(parseCaptionFile('WEBVTT\n\n00:00.000 --> 00:01.000\nنص').format).toBe('vtt');
    expect(parseCaptionFile('1\n00:00:00,000 --> 00:00:01,000\nنص').format).toBe('srt');
  });
});

describe('pages', () => {
  const captions = [
    word('هذا', 0, 300),
    word(' مثال', 300, 700),
    word(' بسيط.', 700, 1200),
    word(' ثم', 1300, 1500),
    word(' نكمل', 1500, 1900),
    word(' بعد', 3000, 3300),
    word(' توقف', 3300, 3700),
  ];

  it('breaks pages on punctuation, long gaps and word limits', () => {
    const pages = buildCaptionPages(captions, {maxWords: 4});
    expect(pages.map((p) => p.text)).toEqual(['هذا مثال بسيط.', 'ثم نكمل', 'بعد توقف']);
    expect(pages.every((p) => p.direction === 'rtl')).toBe(true);
  });

  it('respects maxWords and maxChars', () => {
    expect(
      buildCaptionPages(captions, {maxWords: 2, breakOnPunctuation: false, maxGapMs: 10_000}).map(
        (p) => p.words.length,
      ),
    ).toEqual([2, 2, 2, 1]);
    expect(
      buildCaptionPages(captions, {maxChars: 8, maxGapMs: 10_000}).every(
        (p) => p.text.length <= 8 || p.words.length === 1,
      ),
    ).toBe(true);
  });

  it('lingers after the last word but never overlaps the next page', () => {
    const pages = buildCaptionPages(captions, {lingerMs: 500});
    expect(pages[0]?.endMs).toBe(1300);
    expect(pages[1]?.endMs).toBe(2400);
    expect(pages[2]?.endMs).toBe(4200);
  });

  it('honours pageBreakAfter', () => {
    const pages = buildCaptionPages([
      word('أ', 0, 100, {pageBreakAfter: true}),
      word(' ب', 100, 200),
    ]);
    expect(pages).toHaveLength(2);
  });

  it('finds the active page and word', () => {
    const pages = buildCaptionPages(captions);
    expect(findActivePage(pages, 900)?.text).toBe('هذا مثال بسيط.');
    expect(findActivePage(pages, 2600)).toBeNull();
    expect(findActivePage(pages, 3400)?.text).toBe('بعد توقف');
    const first = pages[0]!;
    expect(findActiveWordIndex(first, 0)).toBe(0);
    expect(findActiveWordIndex(first, 750)).toBe(2);
    expect(findActiveWordIndex(pages[2]!, 2999)).toBe(-1);
    expect(captionsEndMs(captions)).toBe(3700);
  });

  it('exports pages as SRT', () => {
    const srt = pagesToSrt(buildCaptionPages(captions));
    expect(srt).toContain('00:00:00,000 --> 00:00:01,300\nهذا مثال بسيط.');
    expect(parseSrt(srt)).toHaveLength(3);
  });
});
