# Architecture

```
            ┌───────────────────────── src/core ─────────────────────────┐
            │ arabic/   direction · normalize · digits · split · emphasis │   pure TypeScript,
            │ captions/ srt · vtt · whisper · words · pages               │   no React, no Node
            │ timing                                                     │
            └───────────────┬───────────────────────────────┬────────────┘
                            │                               │
   src/templates/*/schema.ts (Zod + timing)          src/cli (amk)
   src/theme/themes.ts                                     │
                            │                               ▼
   src/components + src/templates/*/*.tsx  ──►  src/Root.tsx ──► Remotion bundle
   src/theme/fonts.ts (bundled woff2)                      │
                                                           ▼
                                        src/node: bundle → selectComposition → validate
                                                  → renderMedia / renderStill → FFprobe check
```

## Layers

**`src/core`**: Arabic text handling and caption processing. It has no dependencies other than Zod, so it runs in Node, in the browser and inside Remotion compositions. Everything here is unit-tested.

**`src/templates/<Name>/schema.ts`**: each template's Zod schema, its timing function (when every element enters and leaves) and its `calculateMetadata`. These files contain no React, so the CLI can validate props and compute durations without a browser.

**`src/components` and `src/templates/<Name>/<Name>.tsx`**: React components drawn by Remotion. Animation is driven by `useCurrentFrame()`, so any frame can be rendered on its own, in any order, in parallel.

**`src/theme`**: themes and contrast helpers (React-free); `font-coverage.ts`, generated from the font files, listing the Arabic-block letters each family lacks and the width of its digits; and `fonts.ts`, which registers the bundled Arabic fonts with `FontFace` and holds rendering with `delayRender` until they have loaded.

**`src/components/layout.ts` and `SafeAreaGuides.tsx`**: safe margins per format (portrait keeps 140 px clear on the right for the platform button column), and an overlay that draws them when `REMOTION_AMK_GUIDES=1` is set (`--guides` on the CLI). Every composition is wrapped with `withSafeAreaGuides`.

**`src/node`**: the rendering pipeline used by the CLI and tests. `createBundle` caches the webpack bundle by a fingerprint of `src/`, `public/`, the lockfile and the config. `renderVideo` resolves the composition with the user's props, validates the merged props against the schema, picks encoder settings from the preset and codec, renders, then probes the output and compares it with what was requested.

**`src/cli`**: the `amk` command (Commander). It turns options into props, prints progress, and runs batches with one bundle and one shared browser.

## How Arabic is kept correct

1. **Words, not letters.** `WordReveal` splits on spaces and wraps each word in an `inline-block`. A letter inside its own inline-block is shaped alone, so per-letter animation would break joining. `splitArabicLetters` exists for when letters are needed: it keeps harakat with their base letter, keeps lam-alef and digit/Latin runs together, and adds ZWJ on both sides of connected units.
2. **Explicit direction.** Inline-blocks are neutral to the bidi algorithm, so a container without `dir` lays words out left to right. Every word container gets `dir` from `detectDirection`, which counts strong RTL and LTR words. Each word span gets `dir="auto"`, so a Latin word keeps its punctuation on the right side.
3. **Masks that don't clip.** The rising-word effect clips only the bottom edge (`clip-path: inset(-60% -40% 0 -40%)`) with extra bottom padding. Tall marks such as hamza and shadda, and wide swashes such as final ي and ن, are never cut.
4. **Deterministic numbers.** `formatNumber` builds the string itself (Arabic-Indic digits, `٬` and `٫` separators, U+2212 minus) instead of using `Intl`, whose output depends on the ICU data of each machine.
5. **Clean input.** `cleanText` removes stray LRM/RLM/embedding controls and zero-width spaces that come with copy-paste, but keeps harakat and tatweel.
6. **No font gaps inside words.** `src/node/woff.ts` reads each bundled WOFF file's `cmap` and `hmtx` tables; `npm run fonts:coverage` writes the result to `src/theme/font-coverage.ts`, and a unit test fails if it ever drifts from the installed fonts. `withFontsFor(theme, texts)` switches a font role as a whole when any text needs a letter that font lacks (Cairo and Tajawal have no ڭ), instead of letting the browser fall back per glyph inside a word.
7. **Code-switched captions.** A caption page that mixes Arabic and Latin words takes the direction of the whole transcript; a page in a single script keeps its own.
8. **Word-level bidi.** Inline-blocks are neutral to the browser's bidi algorithm, so runs of two or more words in the other script would keep their logical order and read backwards. `groupBidiRuns` (`src/core/arabic/bidi.ts`) resolves each word's direction (strong letters, rule W7 for numbers after Latin words, rule N1 for neutrals) and `BidiWords` wraps each opposite-direction run in one inline-block with its own `dir`. Used by `WordReveal`, `LetterReveal` and `KineticCaptions`.

## Rendering choices

- **System browser.** `findSystemBrowser` uses the installed Chrome or Edge with Remotion's `chrome-for-testing` mode, which works offline and avoids a ~100 MB download.
- **Colour.** H.264/VP9 output is tagged BT.709 with limited range. Without this, Remotion writes full-range `yuvj420p`, which some players and platforms show washed out.
- **Concurrency 2.** Measured, see [performance](performance.md).
- **Transparency.** ProRes 4444 (`yuva444p10le`) or VP9 (`yuva420p`) with PNG frame capture.

## Tests

- `tests/unit`: core, templates (schemas, example props, timing, theme contrast), font coverage read from the real font files, Darija handling, CLI props and batch parsing, presets, FFprobe checks, safe areas. Fast, no browser.
- `tests/render`: bundles the project and renders every template in every format, every caption style, the letter animation, H.264, transparent VP9 and SRT-driven captions clips; checks that caption pages appear and disappear on the exact frames their words dictate, and that guides only draw when asked.
