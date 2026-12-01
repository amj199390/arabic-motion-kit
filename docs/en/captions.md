# Captions

[العربية](../ar/captions.md)

`KineticCaptions` shows speech as short pages of words and marks the word being spoken. This guide covers getting captions in, tuning the pages, and rendering over your own footage.

## Supported inputs

| Input                                                | Word timing                              | Notes                                                                        |
| ---------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| Whisper / faster-whisper JSON with `word_timestamps` | measured                                 | `{segments: [{start, end, text, words: [{start, end, word, probability}]}]}` |
| WhisperX JSON                                        | measured                                 | words missing times (numbers, symbols) are filled from their neighbours      |
| whisper.cpp `--output-json`                          | estimated                                | `{transcription: [{offsets: {from, to}, text}]}`                             |
| SRT                                                  | estimated                                | BOM, CRLF, `<i>` tags and `{\an8}` codes are handled                         |
| WebVTT                                               | estimated, or measured with karaoke tags | `<00:00:01.200><c>word</c>` inline timestamps are read as word timings       |
| `Caption[]` JSON / a props file                      | as given                                 | Remotion's caption format, passed through unchanged                          |

**Estimated** means each cue's time is shared among its words in proportion to their length. Diacritics don't count, and a word that ends a sentence gets a little extra time for the pause.

## Convert

```bash
npm run amk -- captions talk.srt --format portrait --theme ink
```

This writes `talk.captions.json`, a props file for `KineticCaptions`, and prints a summary:

```
✔ talk.captions.json
  srt · 23 words · 7 pages (7 right-to-left) · 8.6 s
! word timings were estimated from cue timings; a Whisper JSON with word timestamps is more precise.
```

Options:

| Option                | Default | Effect                                                                             |
| --------------------- | ------- | ---------------------------------------------------------------------------------- |
| `--max-words <n>`     | 4       | Words per page                                                                     |
| `--max-chars <n>`     | 26      | Characters per page, spaces included                                               |
| `--srt <file>`        |         | Also write the pages as a short-line SRT for YouTube, Instagram or TikTok captions |
| `--format`, `--theme` |         | Stored in the props file                                                           |

## How pages are built

Words are added to a page until one of these happens:

1. the page has `maxWordsPerPage` words, or the next word would pass `maxCharsPerPage`;
2. the silence before the next word is longer than 700 ms;
3. the previous word ends a sentence (`.` `!` `?` `؟` `…`);
4. the previous caption has `pageBreakAfter: true` (set at the end of every SRT/VTT cue and Whisper segment).

A page appears on the exact frame its first word starts and stays 500 ms after its last word, unless the next page starts first. The render tests check both edges against the sample SRT.

Each page's direction comes from its words: a page entirely in English or French lays out left to right. A page that mixes scripts, as in Darija/French code-switching (`حتى les mots`), follows the direction of the whole transcript, so Arabic readers start it from the right.

## Styles

Set `style` to one of `pill` (default), `karaoke`, `underline`, `color`, `boxed` or `reveal`. The [templates guide](templates.md#kineticcaptions--ترجمة-متحركة) describes each one. Try them all on the Darija sample:

```bash
npm run amk -- still KineticCaptions --captions examples/captions/sample-darija.srt --set style=karaoke --frame 182
```

## Render

```bash
# Over the theme background
npm run amk -- render KineticCaptions --props talk.captions.json

# Over your video, with its sound
npm run amk -- render KineticCaptions --props talk.captions.json --video talk.mp4

# Separate audio file
npm run amk -- render KineticCaptions --props talk.captions.json --video broll.mp4 --audio voice.wav

# Transparent overlay to place in your editor
npm run amk -- render KineticCaptions --props talk.captions.json --transparent --codec vp9

# Straight from an SRT, without the intermediate file
npm run amk -- render KineticCaptions --captions talk.srt --format portrait --set style=reveal
```

Local media given with `--video`/`--audio`, or set as `videoSrc`/`audioSrc` in a props file, is copied into `public/.amk-media/` so the renderer can read it. That folder is ignored by git.

## Getting word timestamps locally

Any Whisper tool that writes word timestamps works. Two common free, offline options:

```bash
# faster-whisper (Python): CPU-friendly int8 models
pip install faster-whisper
python -c "
from faster_whisper import WhisperModel; import json
m = WhisperModel('small', device='cpu', compute_type='int8')
segs, _ = m.transcribe('talk.wav', language='ar', word_timestamps=True)
json.dump({'segments': [{'start': s.start, 'end': s.end, 'text': s.text,
  'words': [{'start': w.start, 'end': w.end, 'word': w.word, 'probability': w.probability} for w in s.words]}
  for s in segs]}, open('talk.json', 'w', encoding='utf-8'), ensure_ascii=False)
"

# whisper.cpp
./whisper-cli -m models/ggml-small.bin -l ar -oj -f talk.wav
```

These commands are examples of common tools, not part of this kit. For dialects such as Darija, use a multilingual model (never an English-only `.en` model) with `language='ar'`. Transcription quality varies with the speaker and the recording, so always proofread: fix the words in the JSON and keep the times. See [Arabic & Darija](arabic-and-darija.md).

## Tips

- Portrait videos: `maxWordsPerPage` 3–4 and `position: bottom` keep captions above the platform interface. Check with `--guides`.
- Use `reveal` or `pill` for punchy short-form edits, and `underline` or `color` for talking heads and tutorials.
- Use `boxed` when the footage is bright or busy; it keeps text readable without relying on a shadow.
- Long transcripts work the same way; render time grows with length (about 2 minutes per 30 seconds at `standard` on the reference laptop). Use `--preset draft` to proofread first.
