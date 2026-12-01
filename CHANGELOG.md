# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - Unreleased

### Added

- Six templates: `TitleReveal`, `LowerThird`, `KineticCaptions`, `QuoteCard`, `StatCounter`, `ListReveal`, each in landscape, portrait and square, with four themes and a brand accent option.
- Arabic text core: word-majority direction detection, display cleaning, matching normalisation, joining-safe letter splitting, `*emphasis*` markup, deterministic Arabic-Indic number formatting.
- Caption import from SRT, WebVTT (including karaoke timestamps), Whisper / faster-whisper / WhisperX JSON and whisper.cpp JSON, with paging rules and SRT export of pages.
- Bundled Arabic fonts (Cairo, Tajawal, Amiri, Noto Kufi Arabic, IBM Plex Sans Arabic) loaded before the first frame; renders work offline.
- `amk` CLI: `list`, `render`, `still`, `captions`, `batch`, `verify`, `doctor`, `benchmark`.
- Render presets (`draft`, `standard`, `final`), transparent output (ProRes 4444, VP9), BT.709 tagged H.264, FFprobe verification of every render.
- Uses the installed Chrome or Edge; measured CPU/iGPU defaults (concurrency 2).
- Unit tests, end-to-end render tests, CI on Linux and Windows.
- Documentation in English and Arabic.
