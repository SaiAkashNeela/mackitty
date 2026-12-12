# MacKitty intro video

Remotion source for the 43-second launch video on https://mackitty.com (`#intro-video`). Light theme only; keep it under 45 seconds.

- `src/Intro.tsx` — nine scenes cut to the music's beat. `b(n)` is the frame of beat `n` (120 BPM, 15.03 frames a beat at 30 fps); scene starts are in `S`, the sound effects in `HITS`.
- `src/theme.tsx` — palette (the app's teal accent from `Theme.swift` on a warm cream), icons, paw print.
- `public/audio/music.mp3` — instrumental generated with ArivuStudio (Lyria), 120 BPM. Its first beat is at 0.267 s, so `MUSIC_TRIM` cuts 8 frames to put beat 0 on frame 0.
- `public/audio/sfx-meow.wav`, `sfx-chime.wav` — generated with ArivuStudio, trimmed and loudness-normalised.
- `public/audio/sfx-whoosh.wav`, `sfx-pop.wav`, `sfx-click.wav`, `sfx-thump.wav` — synthesised (filtered noise and sine sweeps).
- `public/logo.png`, `public/tray.png` — copies of `website/assets/logo.png` and `tray_icon.png`.

## Preview and render

```bash
cd video
npm install
npm run studio     # live preview in the browser
npm run render     # out/mackitty-intro.mp4 (1920×1080, CRF 20, AAC)
```

On Linux with a preinstalled Chromium, add `--browser-executable=/path/to/chrome-headless-shell` to the render command.

## Publish to the website

The site serves a smaller copy with loudness normalised to -16 LUFS, and a poster frame:

```bash
ffmpeg -y -i out/mackitty-intro.mp4 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 \
  -c:a aac -b:a 128k ../website/assets/mackitty-intro.mp4
ffmpeg -y -ss 9.7 -i out/mackitty-intro.mp4 -frames:v 1 -vf scale=1280:720 -q:v 4 \
  ../website/assets/mackitty-intro-poster.jpg
```

If the length changes, update `"duration"` in the page's `VideoObject` JSON-LD and `llms-full.txt`.
