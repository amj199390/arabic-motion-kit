# Third-party notices

Arabic Motion Kit's own code is MIT-licensed (see [LICENSE](LICENSE)). It depends on the projects below, which keep their own licences. None of their code or binaries are committed to this repository; `npm install` downloads them from npm.

## Remotion

- Packages: `remotion`, `@remotion/*` (version 4.0.548)
- Licence: Remotion License, <https://www.remotion.dev/license> (a copy ships in each package's `LICENSE.md`)
- Free licence: individuals, for-profit organisations with up to 3 employees, non-profit and not-for-profit organisations, and evaluation. Commercial use is allowed for these.
- Company licence: required for for-profit organisations above that size. A company that uses this kit uses Remotion and needs a Remotion company licence.
- Not allowed: selling, renting or relicensing a derivative of Remotion itself.

## FFmpeg

Remotion's platform packages (`@remotion/compositor-*`) contain FFmpeg and FFprobe binaries, used for encoding. Those builds are configured with `--enable-gpl` and include libraries under their own licences. This repository does not contain or distribute them: npm downloads them from Remotion's packages. If you redistribute an application that bundles these binaries, you must follow FFmpeg's licence terms (<https://ffmpeg.org/legal.html>).

A system FFmpeg/FFprobe on the PATH is optional; the kit only runs it to inspect rendered files (`amk verify`).

## Fonts (SIL Open Font License 1.1)

Installed through [Fontsource](https://fontsource.org) and embedded into renders:

| Family               | Copyright line in the font licence                |
| -------------------- | ------------------------------------------------- |
| Cairo                | Copyright 2009 The Cairo Project Authors          |
| Tajawal              | Google Inc. (as stated in the Fontsource package) |
| Amiri                | Copyright 2010–2022 The Amiri Project Authors     |
| Noto Kufi Arabic     | Copyright 2019–2022 Google LLC                    |
| IBM Plex Sans Arabic | Copyright 2019 IBM Corp.                          |

The full OFL text ships in each `node_modules/@fontsource/<family>/LICENSE`. The fonts may be used in videos you create, commercial ones included. If you redistribute the font files themselves, keep the licence with them.

## Other dependencies

Runtime: React, React DOM, Zod, Commander and tsx (all MIT). Development: TypeScript (Apache-2.0), Vitest, ESLint, Prettier (MIT). `npm audit` reported 0 known vulnerabilities at release time.
