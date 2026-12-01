# Getting started

[العربية](../ar/getting-started.md)

## 1. Install

You need:

- **Node.js 22.12 or newer**: <https://nodejs.org>
- **Google Chrome or Microsoft Edge**: the kit renders with the browser you already have. Without one, Remotion downloads its own Chrome Headless Shell (about 100 MB) the first time you render.
- **Git**, to clone the repository.
- **FFmpeg** on the PATH is optional. Remotion includes its own FFmpeg for encoding, and `amk verify` falls back to it.

```bash
git clone https://github.com/amj199390/arabic-motion-kit.git
cd arabic-motion-kit
npm install
```

## 2. Check the machine

```bash
npm run doctor
```

The report checks Node, npm, Git, FFmpeg, the browser, Remotion, the bundled fonts and free disk space. It also detects the CPU, memory and graphics and suggests a concurrency value. A ✖ means something must be fixed; a ! is informational.

## 3. Render something

```bash
npm run amk -- render TitleReveal --preset draft
```

The first run bundles the project (10–30 s); later runs reuse the bundle until you change a source file. The video lands in `out/` and is checked with FFprobe: resolution, frame rate, duration and codec must match what was requested.

Change the content from the command line:

```bash
npm run amk -- render TitleReveal \
  --set kicker="الحلقة ٢" \
  --set title="كيف تكتب *عنوانًا* لا يُنسى؟" \
  --set subtitle="ثلاث قواعد بسيطة" \
  --format portrait --theme sand
```

- Wrap words in `*asterisks*` to colour them with the accent.
- `--set` values are read as JSON when possible, so `--set holdSeconds=4` is a number and `--set 'items=["أ","ب"]'` is a list.
- On Windows PowerShell, keep double quotes around Arabic text. In `cmd.exe`, use double quotes and avoid `!`.

Or keep the props in a file:

```bash
npm run amk -- render QuoteCard --props examples/props/quote-card.json
```

Every template has a complete example in [`examples/props/`](../../examples/props). `npm run amk -- list QuoteCard` prints every prop with its type.

## 4. Preview and edit visually

```bash
npm run studio
```

Remotion Studio opens in the browser. Pick a composition in the sidebar, change props in the right panel and scrub the timeline. Studio uses the same settings as the CLI (see `remotion.config.ts`).

Prop edits in Studio are **saved into `src/Root.tsx`** as the new defaults. Review them with `git diff` and undo with `git checkout src/Root.tsx` if you only wanted to experiment.

To see the platform safe areas while you work, start Studio with `REMOTION_AMK_GUIDES=1` (PowerShell: `$env:REMOTION_AMK_GUIDES=1; npm run studio`), or render a still with `--guides`.

## 5. Choose formats, themes and quality

| Option     | Values                                                                                  |
| ---------- | --------------------------------------------------------------------------------------- |
| `--format` | `landscape` 1920×1080 · `portrait` 1080×1920 · `square` 1080×1080                       |
| `--theme`  | `midnight` · `sand` · `emerald` · `ink`                                                 |
| `--accent` | any hex colour, e.g. `--accent "#1DA1F2"`; the text colour on it is picked for contrast |
| `--preset` | `draft` half size, fast · `standard` default · `final` best quality                     |
| `--codec`  | `h264` (.mp4) · `prores` (.mov) · `vp9` (.webm) · `gif`                                 |

## 6. Make overlays for your editor

```bash
npm run amk -- render LowerThird --props examples/props/lower-third.json --transparent
# → out/lower-third-landscape-alpha.mov  (ProRes 4444 with alpha)

npm run amk -- render LowerThird --transparent --codec vp9
# → .webm with alpha: much smaller, supported by Premiere (with plugin), Resolve, CapCut and browsers
```

## Troubleshooting

| Symptom                                      | Fix                                                                                                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Unknown prop for …`                         | The prop name is misspelled. `amk list <template>` shows the valid names.                                                                                                    |
| `Invalid props for …`                        | A value breaks a rule (empty title, unknown theme…). The message names the prop.                                                                                             |
| Blank or black frames                        | Add `--gl swangle` (software OpenGL). Rare, depends on the graphics driver.                                                                                                  |
| Chrome not found / wrong browser             | Set `AMK_BROWSER_EXECUTABLE` to the full path of `chrome.exe` or `msedge.exe`. Set `AMK_USE_SYSTEM_BROWSER=0` to let Remotion download its own.                              |
| Machine becomes unresponsive                 | Lower `--concurrency` to 1 and use `--preset draft` while iterating.                                                                                                         |
| A title uses a different font than the theme | Expected when the text contains a letter the theme font lacks (for example ڭ in Cairo): the kit switches to a font that has it. See [Arabic & Darija](arabic-and-darija.md). |
| «٣٠» appears where you wrote «· ٣»           | The Arabic zero is a dot. Do not put a middle dot next to Arabic-Indic digits; use a comma or a dash.                                                                        |
| Full error stack needed                      | Set `AMK_DEBUG=1`.                                                                                                                                                           |

Next: [Templates](templates.md) · [Captions](captions.md) · [CLI](cli.md) · [Performance](performance.md)
