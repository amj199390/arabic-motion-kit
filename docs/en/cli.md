# Command line reference

Run commands with `npm run amk -- <command>` from the project folder, or run `npm link` once and use `amk <command>` anywhere. `amk --help` and `amk <command> --help` print the same information.

## Props options

`render` and `still` accept the same options to set template props. Later sources win:

1. the composition's defaults
2. `-p, --props <file>`: a JSON object. Media paths inside it are relative to the file.
3. `--captions <file>`: KineticCaptions only. SRT, VTT or Whisper JSON, converted on the fly.
4. `-s, --set <key=value>`: repeatable. Values are parsed as JSON when possible (`3`, `false`, `["أ","ب"]`), otherwise used as text.
5. `-f, --format`, `-t, --theme`, `--accent <hex>`
6. `--video <file>`, `--audio <file>`: KineticCaptions; local files are copied into `public/.amk-media/`.

Unknown prop names are rejected before rendering, and so are invalid values. The message names the prop and the rule.

## amk render \<template\>

Renders a video and checks it with FFprobe.

| Option                  | Default                         |                                                                                         |
| ----------------------- | ------------------------------- | --------------------------------------------------------------------------------------- |
| `-o, --out <file>`      | `out/<template>-<format>.<ext>` | The extension is corrected to match the codec                                           |
| `--preset <name>`       | `standard`                      | `draft` (½ size, CRF 28, veryfast), `standard` (CRF 20, faster), `final` (CRF 16, slow) |
| `--codec <name>`        | `h264`                          | `h264` .mp4, `prores` .mov, `vp9` .webm, `gif` (½ size, 15 fps)                         |
| `--transparent`         |                                 | Transparent background; uses ProRes 4444 unless `--codec vp9`                           |
| `-c, --concurrency <n>` | 2                               | Frames rendered in parallel, see [performance](performance.md)                          |
| `--frames <a-b>`        | all                             | Render a frame range, e.g. `0-89`                                                       |
| `--scale <x>`           | preset                          | Resolution multiplier, overrides the preset                                             |
| `--gl <backend>`        | Chrome default                  | `angle`, `swangle`, `egl`, `swiftshader`, `vulkan`, `angle-egl`                         |
| `--guides`              |                                 | Draw the safe-area overlay into the video (for checking only)                           |
| `--no-verify`           |                                 | Skip the FFprobe check                                                                  |

H.264 and VP9 output is tagged BT.709, limited range (`yuv420p`), the format video platforms expect. The command exits with code 1 if verification finds a mismatch.

## amk still \<template\>

Renders one frame. Use it for thumbnails, cover images and quick checks.

| Option             | Default                                   |                                                                            |
| ------------------ | ----------------------------------------- | -------------------------------------------------------------------------- |
| `-o, --out <file>` | `out/<template>-<format>.png`             | `.png`, `.jpg` or `.webp`                                                  |
| `--frame <f>`      | the finished layout, just before the exit | A number, a percentage (`50%`) or `end`                                    |
| `--scale <x>`      | 1                                         |                                                                            |
| `--transparent`    |                                           | PNG with alpha for templates that support it                               |
| `--guides`         |                                           | Shade the margins that platform interfaces cover and outline the safe area |

The guides can also be shown in Remotion Studio: start it with the environment variable `REMOTION_AMK_GUIDES=1` (PowerShell: `$env:REMOTION_AMK_GUIDES=1; npm run studio`).

## amk captions \<input\>

Converts subtitles or a transcript into a KineticCaptions props file. See [captions](captions.md).

| Option                        | Default                         |
| ----------------------------- | ------------------------------- |
| `-o, --out <file>`            | `<input>.captions.json`         |
| `--srt <file>`                | also write caption pages as SRT |
| `--max-words <n>`             | 4                               |
| `--max-chars <n>`             | 26                              |
| `-f, --format`, `-t, --theme` | stored in the props file        |

## amk batch \<jobs.json\>

Renders many jobs with one bundle and one browser. A failing job is reported and the batch continues; the exit code is 1 if any job failed.

```json
{
  "outDir": "../out/batch",
  "defaults": {"preset": "draft", "theme": "emerald"},
  "jobs": [
    {"template": "TitleReveal", "propsFile": "props/title-reveal.json", "out": "title.mp4"},
    {"template": "QuoteCard", "kind": "still", "frame": "end", "out": "thumb.png"},
    {"template": "KineticCaptions", "captions": "captions/sample-ar.srt", "out": "captions.mp4"},
    {
      "template": "LowerThird",
      "set": ["name=سارة"],
      "transparent": true,
      "codec": "vp9",
      "out": "lt.webm"
    }
  ]
}
```

Job fields: `template`, `out` (required), and optionally `kind` (`video`/`still`), `frame`, `props`, `propsFile`, `captions`, `set`, `format`, `theme`, `accent`, `video`, `audio`, `preset`, `codec`, `transparent`, `guides`. Paths are relative to the batch file. A plain array of jobs also works. Options: `-c, --concurrency`, `--preset` (default for jobs without one).

## amk verify \<video\>

Prints container, codec, pixel format, size, frame rate, duration, alpha, audio and file size. With expectations it becomes a check (exit code 1 on mismatch):

```bash
amk verify out/title.mp4 --width 1920 --height 1080 --fps 30 --duration 5.37 --codec h264 --no-alpha
amk verify out/lt.webm --alpha --json
```

## amk doctor

Checks Node, npm, Git, FFmpeg/FFprobe, the browser, Remotion, the fonts and disk space; reports CPU, memory and graphics; suggests settings. `--json` for scripts. Exit code 1 if a required item fails.

## amk benchmark

Renders the same clip at several concurrency levels and prints frames per second.

| Option            | Default                             |
| ----------------- | ----------------------------------- |
| `--template <id>` | `TitleReveal`                       |
| `--frames <n>`    | 90                                  |
| `--levels <list>` | `1,2,<cores/2>,<3·cores/4>,<cores>` |
| `--preset <name>` | `standard`                          |
| `--gl <backend>`  | Chrome default                      |

## amk list [template]

Without an argument: all templates. With one: every prop, its type and notes. `--json` for scripts.

## npm scripts

| Script                     | Does                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| `npm run amk -- <command>` | Runs the CLI                                                                  |
| `npm run studio`           | Remotion Studio (visual editor). It saves prop edits back into `src/Root.tsx` |
| `npm run doctor`           | `amk doctor`                                                                  |
| `npm run check`            | Typecheck, lint, format check, unit tests                                     |
| `npm run test:render`      | End-to-end renders checked with FFprobe                                       |
| `npm run build`            | Production Remotion bundle in `dist/bundle`                                   |
| `npm run fonts:coverage`   | Regenerate `src/theme/font-coverage.ts` after upgrading a font package        |

## Environment variables

| Variable                   | Effect                                                              |
| -------------------------- | ------------------------------------------------------------------- |
| `AMK_BROWSER_EXECUTABLE`   | Full path of the Chrome/Edge/Chromium to render with                |
| `AMK_USE_SYSTEM_BROWSER=0` | Ignore installed browsers; Remotion downloads Chrome Headless Shell |
| `AMK_DEBUG=1`              | Print stack traces on errors                                        |
| `REMOTION_AMK_GUIDES=1`    | Show the safe-area guides in Remotion Studio                        |
