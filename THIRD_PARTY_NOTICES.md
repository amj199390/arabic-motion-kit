# Third-party notices

Arabic Motion Kit's own code is MIT-licensed (see [LICENSE](LICENSE)). It depends on the following projects, which keep their own licenses. Nothing from them is copied into this repository; they are installed by `npm install`.

## Remotion

- Packages: `remotion`, `@remotion/*`
- License: Remotion License, <https://www.remotion.dev/license>
- Remotion is free for individuals and small organisations. Companies above the threshold in its license must buy a company license to use it, and therefore to use this kit. Check the current terms before commercial use inside an organisation. If you have a license key, Remotion documents how to provide it.

## Fonts (SIL Open Font License 1.1)

Installed through [Fontsource](https://fontsource.org) and bundled into renders:

| Family               | Copyright                                         |
| -------------------- | ------------------------------------------------- |
| Cairo                | Copyright 2009 The Cairo Project Authors          |
| Tajawal              | Google Inc. (as stated in the Fontsource package) |
| Amiri                | Copyright 2010–2022 The Amiri Project Authors     |
| Noto Kufi Arabic     | Copyright 2019–2022 Google LLC                    |
| IBM Plex Sans Arabic | Copyright 2019 IBM Corp.                          |

The full OFL text ships in each `node_modules/@fontsource/<family>/LICENSE`. The fonts may be used in videos you create, including commercial ones. If you redistribute the font files themselves, keep the license with them.

## Other runtime dependencies

React (MIT), Zod (MIT), Commander (MIT) and tsx (MIT). Run `npx license-checker --summary` for a complete list of the installed dependency tree.
