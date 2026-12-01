# Contributing · المساهمة

Thank you for helping make Arabic video tools better. Contributions in **Arabic or English** are welcome: code, templates, translations, bug reports, and especially examples of Arabic text that renders wrongly.

شكرًا لمساهمتك. نرحّب بالمساهمات بالعربية أو الإنجليزية: كود، أو قوالب، أو ترجمات، أو بلاغات، وخصوصًا أمثلة لنصوص عربية تظهر بشكل خاطئ.

## Set up

```bash
git clone https://github.com/amj199390/arabic-motion-kit.git
cd arabic-motion-kit
npm install
npm run doctor
npm run check          # typecheck, lint, format check, unit tests
npm run test:render    # end-to-end renders (about a minute)
```

## Workflow

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Create a branch from `main`.
3. Keep changes focused. Add or update tests. Every template change should keep `npm run test:render` green.
4. Run `npm run format` and `npm run check` before pushing.
5. Open a pull request and describe what changed and how you checked it. Include a still (`amk still …`) for visual changes.

## Guidelines

- **Arabic correctness comes first.** Read the rules in [docs/en/templates.md](docs/en/templates.md#writing-your-own-template). Never animate Arabic letter by letter without `splitArabicLetters`. Always set `dir` on word containers.
- **CPU-friendly.** Templates are CSS/SVG. Avoid WebGL, heavy blur filters on full-frame layers, and per-frame canvas work, unless they are optional.
- **No network at render time.** Fonts and assets must be bundled or provided by the user.
- **Fonts.** After upgrading a `@fontsource` package, run `npm run fonts:coverage` and commit the regenerated `src/theme/font-coverage.ts`; a unit test fails if it is out of date. New templates should pass their texts through `withFontsFor` so letters a font lacks (such as the Darija ڭ) never fall back inside a word.
- **Type everything.** Strict TypeScript, Zod schemas for template props, no `any`.
- **Tests.** Pure logic goes in `src/core` with unit tests. New templates need an example props file (validated by the tests) and are rendered by the render tests automatically.
- **Docs in both languages.** If you change behaviour, update `docs/en` and, if you can, `docs/ar`. If you can't write Arabic, say so in the PR and a maintainer will help.

## Reporting Arabic rendering problems

Please include:

- the exact text (copy-paste it, don't retype it)
- the template, format and theme
- a still showing the problem: `npm run amk -- still <Template> --set ... -o problem.png`
- your OS and browser (`npm run doctor` output)

## Commit messages

Short imperative subject (`Add Persian digit option to StatCounter`), with details in the body when useful.

By contributing, you agree that your contributions are licensed under the MIT License.
