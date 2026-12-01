<div align="center">

# Arabic Motion Kit · عُدّة الحركة العربية

**Right-to-left motion graphics and video automation for Arabic creators.**
Kinetic titles, lower thirds, word-by-word captions, quote cards, counters and lists that keep Arabic letters joined, read in the right direction, support Moroccan Darija, and render on an ordinary laptop CPU.

[![CI](https://github.com/amj199390/arabic-motion-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/amj199390/arabic-motion-kit/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Node ≥ 22.12](https://img.shields.io/badge/node-%E2%89%A5%2022.12-339933)
![Remotion 4](https://img.shields.io/badge/remotion-4.0-0b84f3)

[العربية](README.ar.md) · [Getting started](docs/en/getting-started.md) · [Templates](docs/en/templates.md) · [Captions](docs/en/captions.md) · [Arabic & Darija](docs/en/arabic-and-darija.md) · [CLI](docs/en/cli.md) · [Performance](docs/en/performance.md)

<img src="docs/media/showcase.jpg" alt="Six Arabic Motion Kit templates: title reveal, lower third, karaoke captions in Moroccan Darija, quote card, stat counter and list reveal" width="100%">

<img src="docs/media/title-reveal.gif" alt="TitleReveal animation: an Arabic headline revealed word by word from the right" width="480">&nbsp;<img src="docs/media/captions.gif" alt="KineticCaptions karaoke style: each Arabic word fills with colour from the right as it is spoken" width="152">

<sub>All images above are unedited renders from this repository (`node scripts/make-showcase.mjs`).</sub>

</div>

## Why this kit

Most motion templates are built for left-to-right Latin text. Dropping Arabic into them breaks in familiar ways: letters fall apart when a template animates one character at a time, sentences read backwards when words are animated as boxes, digits and Latin brand names jump to the wrong side, and a letter missing from the font is silently drawn in another one in the middle of a word.

Arabic Motion Kit is built the other way round:

- **Letters stay joined.** Text is animated per word. The letter-by-letter mode keeps harakat, lam-alef and digit runs together and adds zero-width joiners, so every letter keeps its connected form while it appears.
- **Direction is decided, not assumed.** Every line gets an explicit `dir`, chosen by counting words, so `Remotion أداة رائعة` stays right-to-left while Latin words keep their punctuation.
- **Moroccan Darija.** ڭ ڤ پ چ گ render correctly; code-switched Darija/French captions are laid out in the reading direction of the sentence. See [Arabic & Darija](docs/en/arabic-and-darija.md).
- **No font gaps.** The bundled fonts were checked glyph by glyph. When a text needs a letter the theme font lacks (Cairo and Tajawal have no ڭ), that text switches as a whole to a font that has it, instead of mixing fonts inside a word.
- **Arabic numbers.** Arabic-Indic (`١٢٬٥٠٠`) or Latin (`12,500`) digits, formatted identically on every machine.
- **Captions from speech.** SRT, WebVTT (including karaoke timestamps), Whisper, WhisperX and whisper.cpp JSON become word-by-word captions, with six animated styles.
- **Made for a laptop.** CSS and SVG only, rendered by the Chrome you already have. No GPU, no cloud, no paid API, works offline.
- **Automation.** A CLI with presets, batch jobs, FFprobe verification, safe-area guides and a benchmark, plus a typed Node API.
- **Overlays for editors.** Lower thirds and captions render with a transparent background (ProRes 4444 or VP9 WebM) for Premiere, Resolve, Final Cut or CapCut.

## Templates

| Template          | عربي         | What it does                                                                                                                           | Default format |
| ----------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `TitleReveal`     | عنوان متحرك  | Kicker, headline revealed word by word or letter by letter with `*emphasis*`, accent rule growing from the right, subtitle             | 16:9           |
| `LowerThird`      | شريط تعريفي  | Name and role plate that wipes in from the reading side; transparent output                                                            | 16:9           |
| `KineticCaptions` | ترجمة متحركة | Word-by-word captions in six styles: `pill`, `karaoke`, `underline`, `color`, `boxed`, `reveal`; over a theme, a video or transparency | 9:16           |
| `QuoteCard`       | بطاقة اقتباس | Quotation revealed word by word with a calligraphic quote mark, author and source                                                      | 1:1            |
| `StatCounter`     | عداد أرقام   | Number that counts up in Arabic-Indic or Latin digits, optional progress ring                                                          | 16:9           |
| `ListReveal`      | قائمة نقاط   | Numbered points that slide in from the right, timed to narration                                                                       | 9:16           |

Every template renders in **landscape 16:9**, **portrait 9:16** (text kept clear of the Reels, Shorts and TikTok interface, including the button column on the right) and **square 1:1**, in four themes: `midnight`, `sand`, `emerald` and `ink`, or with your own brand colour. Unit tests check every theme for WCAG contrast. Details: [docs/en/templates.md](docs/en/templates.md).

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

Check placement for social platforms (adds a red overlay on the areas the app interface covers):

```bash
npm run amk -- still KineticCaptions --captions examples/captions/sample-darija.srt --guides
```

Open the visual editor (Remotion Studio) to change props with live preview:

```bash
npm run studio
```

> Remotion Studio saves the props you edit in its side panel back into `src/Root.tsx`. Use git to review or undo those edits.

Tip: run `npm link` once to get a global `amk` command, then drop the `npm run amk --` prefix.

## Command line

| Command                 | Purpose                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `amk list [template]`   | List templates, or the props of one template                                                                                                      |
| `amk render <template>` | Render a video (`--props`, `--set`, `--format`, `--theme`, `--accent`, `--preset`, `--codec`, `--transparent`, `--frames`, `--scale`, `--guides`) |
| `amk still <template>`  | Render one frame as PNG/JPEG/WebP: thumbnails and quick checks (`--guides` for safe areas)                                                        |
| `amk captions <file>`   | Turn SRT, VTT or Whisper JSON into KineticCaptions props, and optionally short SRT pages                                                          |
| `amk batch <jobs.json>` | Many videos and stills with one bundle and one browser                                                                                            |
| `amk verify <video>`    | Inspect a file with FFprobe and check size, frame rate, duration, codec and alpha                                                                 |
| `amk doctor`            | Environment report with render settings suited to the machine                                                                                     |
| `amk benchmark`         | Measure render speed at several concurrency levels                                                                                                |

Full reference: [docs/en/cli.md](docs/en/cli.md).

## Captions from speech

```bash
# 1. Transcribe with any Whisper tool that writes word timestamps (or use an existing .srt)
# 2. Convert to captions and pages
npm run amk -- captions talk.json --format portrait --srt talk.pages.srt
# 3. Render over your footage, in the style you like
npm run amk -- render KineticCaptions --props talk.captions.json --set style=karaoke --video talk.mp4
```

Word timings from Whisper are used as they are. For SRT and plain VTT, each word gets a share of its cue proportional to its length. A caption page appears on the exact frame its first word starts (checked by the render tests). Details: [docs/en/captions.md](docs/en/captions.md).

## Use it from code

```ts
import {renderVideo} from './src/node';
import {parseCaptionFile} from './src/core';

const {captions} = parseCaptionFile(srtText, 'talk.srt');
const result = await renderVideo({
  template: 'KineticCaptions',
  props: {captions, format: 'portrait', theme: 'ink', style: 'karaoke'},
  output: 'out/talk.mp4',
  preset: 'standard',
});
console.log(result.info); // FFprobe metadata; result.problems is empty when it matches
```

`src/core` (Arabic text, digits, captions, timing) has no React or Node dependencies and works in any JavaScript runtime.

## Performance on integrated graphics

Developed and measured on a Windows 11 laptop with an Intel Core i7-10610U (4 cores, 8 threads), 16 GB RAM and Intel UHD Graphics, with no dedicated GPU. 1080p renders at about 7 frames per second, so a 30-second vertical clip takes about 2 minutes. Details: [docs/en/performance.md](docs/en/performance.md).

- `--preset draft` renders at half resolution for checking timing; `standard` is for publishing; `final` is for masters.
- The default is 2 frames in parallel: on this hardware more parallel tabs made rendering slower, because Chrome draws every frame in one GPU process. `amk benchmark` measures your machine.
- No dedicated GPU is needed. If frames ever come out blank on an unusual driver, add `--gl swangle`.

## Known limitations

- **Version 0.1.0**, tested on Windows 11 only. Linux and macOS code paths exist (browser detection, CI) but have not been verified on real machines yet.
- **Darija in Latin letters** (Arabizi such as `3afak`) is shown as Latin text; there is no transliteration to Arabic script.
- **Mixed text wrapping.** In animated text, a run of words in the other script (such as "Remotion Studio" in an Arabic title) stays on one line, so a very long English phrase inside an Arabic line wraps as a whole.
- **Six templates.** There are no image, logo or B-roll templates yet. `KineticCaptions` can sit on top of your own video.
- **Render speed** is about 7 frames/s at 1080p on the reference laptop. Long captioned talks take minutes, not seconds.
- **Remotion licence.** Companies above Remotion's free-licence threshold must buy a Remotion company licence (see below).
- The GitHub Actions workflow is included but has not run yet; it will run on the first push.

## Project structure

```
src/
  core/         Arabic text, digits, captions parsing and paging, timing (framework-free)
  theme/        themes, contrast and font-coverage helpers, bundled font loading
  components/   Stage, StarPattern, WordReveal, LetterReveal, SafeAreaGuides, layout
  templates/    one folder per template: schema.ts (Zod + timing) and the React component
  node/         bundling, rendering, FFprobe checks, doctor, benchmark, font-file reader
  cli/          the `amk` command
  Root.tsx      Remotion compositions
examples/       props for every template, sample captions (Arabic, Darija, Whisper), a batch file
scripts/        showcase and font-coverage generators
tests/          unit tests (Vitest) and end-to-end render tests
docs/           English and Arabic guides
```

## Development

```bash
npm run check        # typecheck, lint, format check, unit tests
npm run test:render  # real renders of every template, format and caption style, checked with FFprobe (~1 min)
npm run build        # production Remotion bundle in dist/bundle
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Ideas and bug reports are welcome in Arabic or English.

## Licenses

- **Arabic Motion Kit** is released under the [MIT License](LICENSE).
- **Remotion** has its own [licence](https://www.remotion.dev/license). It is free for individuals, for-profit organisations with up to 3 employees, and non-profits. Larger for-profit organisations need a Remotion company licence to use it, and therefore to use this kit.
- **Fonts** (Cairo, Tajawal, Amiri, Noto Kufi Arabic, IBM Plex Sans Arabic) are under the SIL Open Font License 1.1, installed through [Fontsource](https://fontsource.org).
- **FFmpeg** binaries come inside Remotion's npm packages and are built with GPL components. This repository does not contain or redistribute them.

Details: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
