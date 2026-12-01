# Arabic, Darija and mixed text

[العربية](../ar/arabic-and-darija.md)

What the kit does to keep Arabic correct, what it does for Moroccan Darija and code-switching, and the pitfalls it cannot fix for you.

## Letters stay joined

- Text is animated **per word**. A word is never split into separately boxed letters, which would break cursive joining.
- `TitleReveal` with `animation: "letters"` reveals letter by letter without breaking joins: `splitArabicLetters` keeps harakat with their letter, keeps lam-alef (لا) and digit/Latin runs together, and adds a zero-width joiner on each side of a connected unit. Verified in renders: half-revealed words such as «الخ» show each letter in its connected form.
- Every block of words gets an explicit `dir`, chosen by counting Arabic and Latin words, and every word gets `dir="auto"`, so Latin words keep their punctuation on the correct side.
- **Several words in the other script keep their order.** Animated words are inline-blocks, which the browser's bidi algorithm treats as neutral objects, so "Remotion Studio" inside an Arabic line, or «يوسف العمراني» inside an English one, would otherwise come out reversed. The kit groups such runs at word level (numbers after a Latin word join it, as in "Remotion 4"; punctuation between two Latin words joins them) and lays each run out in its own direction. One trade-off: a run is kept together on one line, so a very long English phrase inside an Arabic line moves to the next line as a whole.

## Fonts and missing letters

The five bundled fonts were checked glyph by glyph, by reading the font files themselves (`npm run fonts:coverage`, verified in the tests):

| Font                 | Core Arabic, harakat, digits | ڭ (Moroccan g) | ڤ پ | چ گ | ٫ ٬ separators |
| -------------------- | ---------------------------- | -------------- | --- | --- | -------------- |
| Cairo                | ✓                            | ✗              | ✓   | ✓   | ✓              |
| Tajawal              | ✓                            | ✗              | ✓   | ✗   | ✗              |
| Amiri                | ✓                            | ✓              | ✓   | ✓   | ✓              |
| Noto Kufi Arabic     | ✓                            | ✓              | ✓   | ✓   | ✓              |
| IBM Plex Sans Arabic | ✓                            | ✓              | ✓   | ✓   | ✓              |

A browser would draw a missing letter from another font _inside the word_, breaking the joins around it. The kit prevents that: when any text in a composition uses a letter the theme's font does not have, that font role (headline, body or quote) switches as a whole to the closest font that has it, usually Noto Kufi Arabic for the sans fonts. Every word stays in a single font. This happens automatically; you will see it with Darija text in the `midnight`, `emerald` and `ink` themes, and with large numbers in `ink`.

## Moroccan Darija

- **Letters:** ڭ (g), ڤ (v), پ (p), چ, گ and the Maghrebi ڢ ڧ render correctly thanks to the substitution above.
- **Mixed with French or English:** caption pages are laid out by script. A page entirely in French stays left to right. A page that mixes Darija and French (`حتى les mots`) follows the direction of the whole transcript, so an Arabic reader starts it from the right.
- **Matching transcripts:** `normalizeForMatching` folds ڭ گ → ك, ڤ ڢ → ف, ڧ → ق, پ → ب, چ → ج (as well as alef forms, harakat and digits). Whisper usually writes the standard letter, so a script line and a transcript can be compared.
- **Sample:** [`examples/captions/sample-darija.srt`](../../examples/captions/sample-darija.srt) and [`examples/props/darija-title.json`](../../examples/props/darija-title.json).
- **Transcription:** use a multilingual Whisper model with `language='ar'`. Proofread the words; keep the times.
- **Not supported:** Darija written in Latin letters with digits (Arabizi: `3afak`, `9alb`) is shown as Latin text, left to right. The kit does not transliterate it to Arabic script.

## Numbers

- `formatNumber` writes Arabic-Indic (`١٢٬٥٠٠٫٥`) or Latin (`12,500.5`) digits identically on every machine, with the true minus sign (U+2212).
- `StatCounter` sizes each digit box from the measured digit widths of the font in use, so a counting number neither jitters nor looks spaced out.

## Pitfalls to avoid in your text

- **Middle dot next to Arabic-Indic digits.** The Arabic zero `٠` is itself a dot, so «الحلقة · ٣» reads as «الحلقة ٣٠». Use a comma, a dash or words instead: «سلسلة التصميم، الحلقة ٣».
- **Copy-pasted direction marks** (LRM, RLM, embeddings) are removed automatically, but text typed in a left-to-right editor may still have words in an unexpected order. Check a still (`amk still`) before rendering.
- **letterSpacing / textTransform** break Arabic. The templates never use them; do not add them to your own.
- **Cairo's Arabic comma** (،) is drawn like a Latin comma at heavy weights. That is the font's design, not a bug.
