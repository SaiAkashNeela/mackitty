# MacKitty intro video

Remotion source for the 41-second intro on https://mackitty.com (`#intro-video`). Light theme only; keep it under 45 seconds.

- `src/Intro.tsx` — the seven scenes and their lengths (`SCENES`, 30 fps)
- `src/theme.tsx` — palette (the app's teal accent from `Theme.swift` on a warm cream), icons, animation helpers
- `public/logo.png` — copy of `website/assets/logo.png`

## Preview and render

```bash
cd video
npm install
npm run studio     # live preview in the browser
npm run render     # out/mackitty-intro.mp4 (1920×1080, CRF 20)
```

On Linux with a preinstalled Chromium, add `--browser-executable=/path/to/chrome-headless-shell` to the render command.

## Publish to the website

The site serves a smaller, web-optimised copy and a poster frame (both under `website/assets/`):

```bash
ffmpeg -y -i out/mackitty-intro.mp4 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -an ../website/assets/mackitty-intro.mp4
ffmpeg -y -ss 7.4 -i out/mackitty-intro.mp4 -frames:v 1 -vf scale=1280:720 -q:v 4 \
  ../website/assets/mackitty-intro-poster.jpg
```

If the length changes, update `"duration"` in the page's `VideoObject` JSON-LD, the "40 seconds" copy in `index.html`, and `llms-full.txt`.
