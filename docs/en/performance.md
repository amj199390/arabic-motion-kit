# Performance on laptops and integrated graphics

[العربية](../ar/performance.md)

Arabic Motion Kit is designed to render on the computer you already have. Everything is CSS and SVG drawn by Chrome, encoded by FFmpeg, with no GPU-specific code, cloud service or paid API.

## Reference machine

All numbers below were measured on:

|          |                                                                                    |
| -------- | ---------------------------------------------------------------------------------- |
| OS       | Windows 11 Pro 23H2                                                                |
| CPU      | Intel Core i7-10610U (4 cores, 8 threads, 1.8 GHz base)                            |
| Memory   | 16 GB                                                                              |
| Graphics | Intel UHD Graphics (integrated, no dedicated GPU)                                  |
| Browser  | Installed Google Chrome, Remotion `chrome-for-testing` mode, default ANGLE backend |
| Software | Node 26, Remotion 4.0.548, FFmpeg 9                                                |

## Render times

`TitleReveal`, 161 frames (5.4 s of video), bundle already cached, `amk render` defaults (concurrency 2):

| Preset               | Output                            | Render time | Speed         | File size |
| -------------------- | --------------------------------- | ----------- | ------------- | --------- |
| `draft`              | 960×540 H.264 CRF 28              | 14.9 s      | 10.8 frames/s | 65 KB     |
| `standard`           | 1920×1080 H.264 CRF 20            | 23.6 s      | 6.8 frames/s  | 848 KB    |
| `final`              | 1920×1080 H.264 CRF 16, x264 slow | 27.0 s      | 6.0 frames/s  | 1.3 MB    |
| `standard`, portrait | 1080×1920 H.264                   | 22.3 s      | 7.2 frames/s  | 853 KB    |

Transparent `LowerThird`, 151 frames (5 s):

| Codec                  | Render time | Speed        | File size |
| ---------------------- | ----------- | ------------ | --------- |
| ProRes 4444 (.mov)     | 34.6 s      | 4.4 frames/s | 17.4 MB   |
| VP9 with alpha (.webm) | 43.5 s      | 3.5 frames/s | 69 KB     |

In practice, a 30-second vertical clip at `standard` takes about 2 minutes, and a draft about 1.5 minutes. The first render after a code change adds 5–30 s of bundling.

## Concurrency: why the default is 2

Remotion can render several frames at once in separate browser tabs. On this machine, more tabs made rendering **slower**:

| Concurrency | TitleReveal 1080p | KineticCaptions 1080p | StatCounter 1080p | TitleReveal draft |
| ----------- | ----------------- | --------------------- | ----------------- | ----------------- |
| 1           | **7.4 frames/s**  | **7.1**               | **6.9**           | 8.8               |
| 2           | 6.9               | 6.7                   | 6.3               | **9.0**           |
| 3           | 6.6               |                       |                   |                   |
| 4           | 6.3               | 6.7                   | 6.1               | 7.2               |
| 6           | 5.7               |                       |                   |                   |
| 8           | 6.2               |                       |                   |                   |

All tabs share one Chrome GPU process, which rasterises and captures every frame. With the hardware backend (ANGLE → Direct3D on the Intel UHD) that process is the bottleneck. Software rendering (`--gl swangle`) did not scale either and was about 4× slower (1.7 frames/s at concurrency 1). The template design is not the limit: turning off the background pattern changed nothing (6.4 vs 6.4 frames/s), and half resolution (a quarter of the pixels) is only 1.3–1.6× faster. Most of the ~140 ms per frame is a fixed capture-and-encode cost.

So the kit defaults to **2 parallel frames**. That is within 10% of the best result in every test, the best for drafts, and keeps the machine responsive. On a different machine, measure:

```bash
npm run amk -- benchmark                      # TitleReveal, levels 1,2,cores/2,3·cores/4,cores
npm run amk -- benchmark --template KineticCaptions --levels 1,2,4
```

Then pass the winner with `--concurrency`.

## Tips

- **Iterate with `--preset draft`** or `amk still` (1–2 s per image once bundled). Render `standard` once the timing is right.
- **Render only part of a video** with `--frames 0-89` while adjusting an intro.
- **Batch jobs** (`amk batch`) reuse one bundle and one browser, which saves the start-up time for each job.
- **Keep the default `--gl`.** Use `--gl swangle` only if frames come out blank on an unusual driver.
- **Transparent overlays:** VP9 WebM is about 250× smaller than ProRes 4444 but encodes more slowly. Use ProRes if your editor prefers it (Premiere and Final Cut) and VP9 for the web, CapCut or Resolve.
- **Memory:** every extra tab holds another full-size frame and page. Below 4 GB of RAM the default drops to 1.
- **Thermals:** thin laptops slow down when hot. Long batch renders are faster on mains power with the "Best performance" power mode.
- **Long captions:** a 3-minute talk is about 5 400 frames, roughly 13 minutes at `standard`. Use `draft` to proofread first.
