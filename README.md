<div align="center">

# Arabic Motion Kit · عُدّة الحركة العربية

**Right-to-left motion graphics and video automation for Arabic creators.**
Kinetic titles, lower thirds, word-by-word captions, quote cards, counters and lists that keep Arabic letters joined, read in the right direction, and render on an ordinary laptop CPU.

[![CI](https://github.com/amj199390/arabic-motion-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/amj199390/arabic-motion-kit/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node ≥ 22.12](https://img.shields.io/badge/node-%E2%89%A5%2022.12-339933)
![Remotion 4](https://img.shields.io/badge/remotion-4.0-0b84f3)

[العربية](README.ar.md) · [Getting started](docs/en/getting-started.md) · [Templates](docs/en/templates.md) · [Captions](docs/en/captions.md) · [CLI](docs/en/cli.md) · [Performance](docs/en/performance.md)

<img src="docs/media/showcase.jpg" alt="Six Arabic Motion Kit templates: title reveal, lower third, kinetic captions, quote card, stat counter and list reveal" width="100%">

<img src="docs/media/title-reveal.gif" alt="TitleReveal animation: an Arabic headline revealed word by word from the right" width="480">&nbsp;<img src="docs/media/captions.gif" alt="KineticCaptions animation: Arabic captions highlighted word by word in a vertical video" width="152">

</div>

## Why this kit

Most motion templates are built for left-to-right Latin text. Dropping Arabic into them breaks in familiar ways: letters fall apart when a template animates one character at a time, sentences read backwards when words are animated as boxes, digits and Latin brand names jump to the wrong side, and fonts silently fall back to whatever the machine has.

Arabic Motion Kit is built the other way round:

- **Letters stay joined.** Text is animated per word. Per-letter splitting, when needed, keeps harakat, lam-alef and digit runs together and adds zero-width joiners so every letter keeps its connected form.
- **Direction is decided, not assumed.** Every line gets an explicit `dir`, chosen by counting words, so `Remotion أداة رائعة` stays right-to-left while Latin words keep their punctuation.
- **Arabic numbers.** Arabic-Indic (`١٢٬٥٠٠`) or Latin (`12,500`) digits, formatted identically on every machine.
- **Fonts included.** Cairo, Tajawal, Amiri, Noto Kufi Arabic and IBM Plex Sans Arabic (SIL OFL) are bundled and load before the first frame. Rendering works offline.
- **Captions from speech.** SRT, WebVTT (including karaoke timestamps), Whisper, WhisperX and whisper.cpp JSON become word-by-word captions in one command.
- **Made for a laptop.** CSS and SVG only, rendered by the Chrome you already have, on the CPU. No GPU, no cloud, no paid API.
- **Automation.** A CLI with presets, batch jobs, FFprobe verification and a benchmark, plus a typed Node API.
- **Overlays for editors.** Lower thirds and captions render with a transparent background (ProRes 4444 or VP9 WebM) for Premiere, Resolve, Final Cut or CapCut.

## Templates

| Template          | عربي         | What it does                                                                                        | Default format |
| ----------------- | ------------ | --------------------------------------------------------------------------------------------------- | -------------- |
| `TitleReveal`     | عنوان متحرك  | Kicker, word-by-word headline with `*emphasis*`, accent rule that grows from the right, subtitle    | 16:9           |
| `LowerThird`      | شريط تعريفي  | Name and role plate that wipes in from the reading side; transparent output                         | 16:9           |
| `KineticCaptions` | ترجمة متحركة | Word-by-word captions with a highlight pill or a reveal mode, over a theme, a video or transparency | 9:16           |
| `QuoteCard`       | بطاقة اقتباس | Quotation revealed word by word with a calligraphic quote mark, author and source                   | 1:1            |
| `StatCounter`     | عداد أرقام   | Number that counts up in Arabic-Indic or Latin digits, optional progress ring                       | 16:9           |
| `ListReveal`      | قائمة نقاط   | Numbered points that slide in from the right, timed to narration                                    | 9:16           |

Every template renders in **landscape 16:9**, **portrait 9:16** (with safe areas for Reels, Shorts and TikTok) and **square 1:1**, in four themes: `midnight`, `sand`, `emerald` and `ink`. You can also pass your own brand colour. Every theme passes WCAG AA contrast, and the body text reaches AAA. Details: [docs/en/templates.md](docs/en/templates.md).

## Quick start

Requirements: [Node.js](https://nodejs.org) 22.12 or newer and Google Chrome or Microsoft Edge. FFmpeg on the PATH is optional; Remotion ships its own copy.

```bash
git clone https://github.com/amj199390/arabic-motion-kit.git
cd arabic-motion-kit
npm install
npm run doctor                     # checks Node, browser, fonts, disk, CPU and graphics
```

Render your first video:

```bash
npm run amk -- render TitleReveal --set title="مرحبًا *بالعالم*" --theme emerald --preset draft
# → out/title-reveal-landscape.mp4, verified with FFprobe
```

Open the visual editor (Remotion Studio) to change props with live preview:

```bash
npm run studio
```

Tip: run `npm link` once to get a global `amk` command, then drop the `npm run amk --` prefix.

## Command line

| Command                 | Purpose                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `amk list [template]`   | List templates, or the props of one template                                                                                          |
| `amk render <template>` | Render a video (`--props`, `--set`, `--format`, `--theme`, `--accent`, `--preset`, `--codec`, `--transparent`, `--frames`, `--scale`) |
| `amk still <template>`  | Render one frame as PNG/JPEG/WebP: thumbnails and quick checks                                                                        |
| `amk captions <file>`   | Turn SRT, VTT or Whisper JSON into KineticCaptions props, and optionally short SRT pages                                              |
| `amk batch <jobs.json>` | Many videos and stills with one bundle and one browser                                                                                |
| `amk verify <video>`    | Inspect a file with FFprobe and check size, frame rate, duration, codec and alpha                                                     |
| `amk doctor`            | Environment report with render settings suited to the machine                                                                         |
| `amk benchmark`         | Measure render speed at several concurrency levels                                                                                    |

Full reference: [docs/en/cli.md](docs/en/cli.md).

## Captions from speech

```bash
# 1. Transcribe with any Whisper tool that writes word timestamps (or use an existing .srt)
# 2. Convert to captions and pages
npm run amk -- captions talk.json --format portrait --srt talk.pages.srt
# 3. Render over your footage
npm run amk -- render KineticCaptions --props talk.captions.json --video talk.mp4 --audio talk.wav
```

Word timings from Whisper are used as they are. For SRT and plain VTT, each word gets a share of its cue proportional to its length. Details and tuning: [docs/en/captions.md](docs/en/captions.md).

## Use it from code

```ts
import {renderVideo} from './src/node';
import {parseCaptionFile} from './src/core';

const {captions} = parseCaptionFile(srtText, 'talk.srt');
const result = await renderVideo({
  template: 'KineticCaptions',
  props: {captions, format: 'portrait', theme: 'ink'},
  output: 'out/talk.mp4',
  preset: 'standard',
});
console.log(result.info); // FFprobe metadata; result.problems is empty when it matches
```

`src/core` (Arabic text, digits, captions, timing) has no React or Node dependencies and works in any JavaScript runtime.

## Performance on integrated graphics

The kit was developed and measured on a Windows 11 laptop with an Intel Core i7-10610U (4 cores, 8 threads), 16 GB RAM and Intel UHD Graphics. There is no dedicated GPU. Measured numbers and tuning advice: [docs/en/performance.md](docs/en/performance.md). In short:

- `--preset draft` renders at half resolution for checking timing; `standard` is for publishing; `final` is for masters.
- The default concurrency is half the logical cores; `amk benchmark` finds the best value for your machine.
- No GPU is needed. If frames ever come out blank on an unusual driver, add `--gl swangle`.

## Project structure

```
src/
  core/         Arabic text, digits, captions parsing and paging, timing (framework-free)
  theme/        themes, contrast helpers, bundled font loading
  components/   Stage, StarPattern, WordReveal, AccentRule, layout and safe areas
  templates/    one folder per template: schema.ts (Zod + timing) and the React component
  node/         bundling, rendering, FFprobe checks, doctor, benchmark (Node API)
  cli/          the `amk` command
  Root.tsx      Remotion compositions
examples/       props for every template, sample captions, a batch file
tests/          unit tests (Vitest) and end-to-end render tests
docs/           English and Arabic guides
```

## Development

```bash
npm run check        # typecheck, lint, format check, unit tests
npm run test:render  # real renders of every template and format, checked with FFprobe (~1 min)
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Ideas and bug reports are welcome in Arabic or English.

## Licenses

- **Arabic Motion Kit** is released under the [MIT License](LICENSE).
- **Remotion** is a dependency with its own license. It is free for individuals and small teams, while larger companies need a company license. Read the [Remotion license](https://www.remotion.dev/license) before using the kit commercially in an organisation.
- **Fonts** are distributed under the SIL Open Font License 1.1 through [Fontsource](https://fontsource.org).

Details: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
