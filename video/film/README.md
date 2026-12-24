# MacKitty in 18 seconds

The film on https://mackitty.com (`#intro-video`): every frame is drawn by code from its time alone. Light theme only, 20 seconds at most.

- `scenes.js` — the story: seven scenes, everything lands on the music's beat (120 a minute, so every half second)
- `cat.js` — Kitty, the junk and the stuffed Mac
- `cues.js` — the noises, at the times of `scenes.js`
- `config.js` — length, colours, fonts, sound
- `screens.mjs` — the real app screens: the README's screenshots, and the menu bar popover of the site's app preview
- `lib/` — draws, films, makes the sound and checks

The music and the meow are the ones in `../public/audio`.

What the film says has to stay true: the 11 MB is the size of the DMG (11.4 MB for 1.0.27), "29 GB back" is the scan in `docs/screenshots/scan-results.png`, and the code under the magnifying glass is `NativeCleanerService.swift`, word for word.

## Make it

Needs Node 18+, Playwright with Chromium, and ffmpeg.

```bash
cd video/film
npm install
npm run film -- --sheet 0,18,0.25   # contact sheets in work/sheet, seconds
npm run film                        # out/mackitty-film.mp4 and .jpg, about 10 minutes
npm run check                       # length, size, loudness, flashing, frozen pictures
```

## Publish to the website

```bash
ffmpeg -y -i out/mackitty-film.mp4 -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p \
  -profile:v high -movflags +faststart -c:a copy ../../website/assets/mackitty-film.mp4
ffmpeg -y -i out/mackitty-film.jpg -vf scale=1280:720 -q:v 4 ../../website/assets/mackitty-film-poster.jpg
```

If the length changes, update `"duration"` in the page's `VideoObject` JSON-LD, `llms.txt` and `llms-full.txt`.
