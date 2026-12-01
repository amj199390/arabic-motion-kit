# Templates

[العربية](../ar/templates.md)

Every template is a Remotion composition with a Zod schema. Props you leave out take the defaults shown in Remotion Studio (`src/Root.tsx`). Duration is computed from the content: more words or a longer `holdSeconds` make a longer video.

All templates share these props:

| Prop          | Values                                  | Notes                                                                                                                                                                                                                                          |
| ------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format`      | `landscape` · `portrait` · `square`     | 1920×1080, 1080×1920, 1080×1080 at 30 fps. Portrait keeps text clear of the Reels/Shorts/TikTok interface: 250 px top, 420 px bottom, 80 px left and 140 px right (the like/comment/share column). Check with `amk still <template> --guides`. |
| `theme`       | `midnight` · `sand` · `emerald` · `ink` | Colours and fonts, see [Themes](#themes).                                                                                                                                                                                                      |
| `accentColor` | hex colour, optional                    | Replaces the theme accent. The text drawn on it switches to black or white for contrast.                                                                                                                                                       |

Text props accept any mix of Arabic and Latin. Each line's direction is detected by counting words. Stray bidi control characters, zero-width spaces and repeated whitespace from copy-paste are cleaned up, but harakat and tatweel are kept. If a text uses a letter the theme's font does not have (for example ڭ in Cairo or Tajawal), that font role switches to a font that has it. See [Arabic & Darija](arabic-and-darija.md).

---

## TitleReveal · عنوان متحرك

A kicker line, a headline revealed word by word (or letter by letter) from the right, an accent rule that grows from the reading side, and a subtitle.

| Prop          | Type                               | Default                                                                                                                           |
| ------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `kicker`      | text ≤ 60                          | `الحلقة ١`                                                                                                                        |
| `title`       | text 1–140, `*emphasis*` supported | `اصنع *فيديو عربيًا* احترافيًا بسطر واحد`                                                                                           |
| `subtitle`    | text ≤ 160                         | `قوالب حركة مفتوحة المصدر تُكتب من اليمين إلى اليسار`                                                                              |
| `align`       | `center` · `start`                 | `center` (`start` = right for Arabic)                                                                                             |
| `animation`   | `words` · `letters`                | `words`: each word rises from a mask. `letters`: letters fade up one by one and stay joined; the whole title takes at most ~1.6 s |
| `pattern`     | boolean                            | `true`, the drifting eight-pointed-star lattice                                                                                   |
| `holdSeconds` | 0.5–60                             | `2.5`                                                                                                                             |

The headline size adapts to the length: about 140 px for a few words in landscape, down to 64 px for long titles.

```bash
npm run amk -- render TitleReveal --set title="ثلاث *أخطاء* في المونتاج" --set kicker="نصائح" --format portrait
```

## LowerThird · شريط تعريفي

An accent bar grows, a plate wipes out from it, the name rises word by word and the role fades in. The exit reverses the sequence.

| Prop          | Type                      | Default                                             |
| ------------- | ------------------------- | --------------------------------------------------- |
| `name`        | text 1–60                 | `سارة المنصوري`                                     |
| `role`        | text ≤ 90                 | `مصممة موشن جرافيك · الدار البيضاء`                 |
| `position`    | `auto` · `right` · `left` | `auto`: right for Arabic, left for Latin            |
| `background`  | `theme` · `transparent`   | `theme`; `--transparent` on the CLI sets it for you |
| `holdSeconds` | 0.5–60                    | `3`                                                 |

```bash
npm run amk -- render LowerThird --set name="أحمد بن علي" --set role="مهندس صوت" --transparent
```

## KineticCaptions · ترجمة متحركة

Word-by-word captions grouped into short pages. See [Captions](captions.md) for importing SRT, VTT and Whisper files.

| Prop              | Type                              | Default                                                |
| ----------------- | --------------------------------- | ------------------------------------------------------ |
| `captions`        | Remotion `Caption[]`              | a 14-word sample                                       |
| `style`           | see below                         | `pill`                                                 |
| `position`        | `bottom` · `center` · `top`       | `bottom` (inside the safe area)                        |
| `maxWordsPerPage` | 1–12                              | `4`                                                    |
| `maxCharsPerPage` | 6–80                              | `26`                                                   |
| `background`      | `theme` · `transparent` · `video` | `theme`                                                |
| `videoSrc`        | file in `public/` or https URL    | `""`; the CLI `--video` copies a local file in for you |
| `audioSrc`        | file in `public/` or https URL    | `""`; CLI `--audio`                                    |
| `tailSeconds`     | 0–10                              | `0.6` after the last word                              |

Caption styles (words not yet spoken are dimmed, except in `reveal`):

| `style`     | Effect                                                                                                              | Good for                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `pill`      | The spoken word sits on an accent-coloured box that pops in                                                         | Short-form, high energy          |
| `karaoke`   | Each word fills with the accent colour as it is spoken, from the right for Arabic and from the left for Latin words | Songs, poetry, read-along videos |
| `underline` | A bar grows under the spoken word from the reading side                                                             | Calm talking-head videos         |
| `color`     | The spoken word turns accent-coloured and grows slightly                                                            | Busy footage, subtle look        |
| `boxed`     | The page sits on a solid plate, like broadcast subtitles; the spoken word is accent-coloured                        | Bright or busy video backgrounds |
| `reveal`    | Words appear only when spoken, with a small pop                                                                     | Punchy edits, quotes             |

## QuoteCard · بطاقة اقتباس

A calligraphic quotation mark, the quote revealed word by word in Amiri (or the theme's display face), a rule, then author and source.

| Prop          | Type                               | Default                     |
| ------------- | ---------------------------------- | --------------------------- |
| `quote`       | text 1–400, `*emphasis*` supported | `من جدَّ وجد، ومن زرع *حصد*.` |
| `author`      | text ≤ 80                          | `مثل عربي`                  |
| `source`      | text ≤ 120                         | `""`                        |
| `pattern`     | boolean                            | `true`                      |
| `holdSeconds` | 0.5–60                             | `2.5`                       |

Long quotes reveal faster, so the intro never takes much more than three seconds, and the type size steps down to fit.

## StatCounter · عداد أرقام

A number that counts from `from` to `value` with an ease-out curve. Each digit sits in a fixed-width box, sized from the measured digit widths of the font in use, so the number neither jitters nor looks spaced out. An optional ring fills to `value / ringMax`.

| Prop               | Type               | Default                                             |
| ------------------ | ------------------ | --------------------------------------------------- |
| `value`, `from`    | numbers            | `75`, `0`                                           |
| `decimals`         | 0–4                | `0`                                                 |
| `prefix`, `suffix` | text               | `""`, `٪`: before/after the number in reading order |
| `digits`           | `arabic` · `latin` | `arabic` (`٧٥`)                                     |
| `label`            | text ≤ 100         | `نسبة إنجاز المشروع`                                |
| `note`             | text ≤ 140         | small print for a source or date                    |
| `ring`, `ringMax`  | boolean, number    | `true`, `100`                                       |
| `countSeconds`     | 0.3–10             | `2`                                                 |
| `holdSeconds`      | 0.5–60             | `2`                                                 |

Numbers use the Arabic thousands (`٬`) and decimal (`٫`) separators with Arabic-Indic digits, and the true minus sign for negatives.

## ListReveal · قائمة نقاط

A title, then numbered items that slide in from the reading side one after another, timed with `itemSeconds` to match narration.

| Prop          | Type                        | Default                                      |
| ------------- | --------------------------- | -------------------------------------------- |
| `title`       | text ≤ 80, `*emphasis*`     | `ثلاث نصائح *لفيديو أوضح*`                   |
| `items`       | 1–7 texts                   | three tips                                   |
| `numbering`   | `arabic` · `latin` · `none` | `arabic` badges (`١ ٢ ٣`); `none` shows dots |
| `itemSeconds` | 0.3–10                      | `0.9`                                        |
| `holdSeconds` | 0.5–60                      | `2.5`                                        |

---

## Themes

| Theme      | Background | Accent     | Headline · Body · Quote fonts                                 |
| ---------- | ---------- | ---------- | ------------------------------------------------------------- |
| `midnight` | deep navy  | gold       | Cairo 900 · Tajawal 500 · Amiri 700                           |
| `sand`     | warm paper | terracotta | Noto Kufi Arabic 800 · IBM Plex Sans Arabic 600 · Amiri 700   |
| `emerald`  | dark green | brass      | Cairo 800 · Tajawal 500 · Amiri 700                           |
| `ink`      | near black | mint       | Tajawal 800 · IBM Plex Sans Arabic 400 · Noto Kufi Arabic 500 |

Unit tests check every theme: body text ≥ 7:1 contrast on the background and on panels (WCAG AAA), muted text and text on the accent ≥ 4.5:1 (AA), and accent on background ≥ 3:1 (AA for large text).

The fonts shown are the preferred ones. When a composition's text needs a letter one of them lacks, that role switches to Noto Kufi Arabic (or IBM Plex Sans Arabic). Cairo and Tajawal have no ڭ, and Tajawal has no Arabic number separators.

## Writing your own template

1. Create `src/templates/MyTemplate/schema.ts` with a Zod schema (start from `formatSchema`, `themeSchema`, `accentColorSchema`), a timing function and `makeCalculateMetadata(...)`.
2. Create `MyTemplate.tsx`. Use `Stage` for the background, `WordReveal` or `LetterReveal` for Arabic text, `useLayout()` for sizes and safe areas (`safePadding`, `contentWidth`), `withFontsFor(theme, texts)` so missing letters switch fonts, and `ExitWrapper` for the shared exit.
3. Register it in `src/Root.tsx` (wrapped with `withSafeAreaGuides`) and add an entry to `src/templates/registry.ts`.
4. Add `examples/props/my-template.json`. The unit tests check that it validates, and the render tests render it in all three formats.

Rules that keep Arabic correct:

- Never split Arabic with `text.split('')`. Use `parseEmphasis`/`splitWords`, or `splitArabicLetters` when you need letters.
- Put `dir` on every container of words that are `inline-block` (use `detectDirection`).
- No `letterSpacing` or `textTransform` on Arabic text.
- Animate with `useCurrentFrame()` and `interpolate`/`spring`; CSS transitions do not render.
