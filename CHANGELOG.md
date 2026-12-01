# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-01

First public version.

### Added

- Six templates: `TitleReveal`, `LowerThird`, `KineticCaptions`, `QuoteCard`, `StatCounter`, `ListReveal`, each in landscape, portrait and square, with four themes and a brand accent option.
- `TitleReveal` word or letter-by-letter animation; letters stay joined (harakat, lam-alef and digit runs kept together, zero-width joiners added).
- Six caption styles: `pill`, `karaoke` (fill from the reading side), `underline`, `color`, `boxed`, `reveal`.
- Arabic text core: word-majority direction detection, display cleaning, matching normalisation (including Darija/Maghrebi letters), `*emphasis*` markup, deterministic Arabic-Indic number formatting.
- Moroccan Darija support: ڭ ڤ پ چ گ render correctly; code-switched pages follow the sentence direction; Darija samples.
- Word-level bidi grouping, so several words in the other script ("Remotion Studio" in Arabic, «يوسف العمراني» in English, "les mots en" in Darija) keep their order in animated titles and captions.
- Font coverage read from the bundled font files, with automatic substitution when a theme font lacks a letter (Cairo and Tajawal have no ڭ).
- Caption import from SRT, WebVTT (including karaoke timestamps), Whisper / faster-whisper / WhisperX JSON and whisper.cpp JSON, with paging rules and SRT export of pages.
- Bundled Arabic fonts (Cairo, Tajawal, Amiri, Noto Kufi Arabic, IBM Plex Sans Arabic) loaded before the first frame; renders work offline.
- `amk` CLI: `list`, `render`, `still`, `captions`, `batch`, `verify`, `doctor`, `benchmark`; safe-area `--guides`.
- Render presets (`draft`, `standard`, `final`), transparent output (ProRes 4444, VP9), BT.709 tagged H.264, FFprobe verification of every render.
- Uses the installed Chrome or Edge; measured defaults for laptops with integrated graphics (2 frames in parallel).
- Portrait safe areas that keep text clear of the platform interface, including the right-hand button column.
- Unit tests, end-to-end render tests, CI workflow for Linux and Windows.
- Documentation in English and Arabic.

[0.1.0]: https://github.com/amj199390/arabic-motion-kit/releases/tag/v0.1.0
