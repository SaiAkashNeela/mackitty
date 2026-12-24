/** Everything about this film that isn't the story. */
const font = (weight) => `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff2`;

export const FILM = {
  name: "mackitty-film",
  width: 1920,
  height: 1080,
  fps: 60,
  length: 18,
  bpm: 120,
  // The app's teal (Theme.swift) with the warm papers of the intro video.
  colors: {
    deep: "#0F3B38", main: "#0D9488", soft: "#DDF3EF", accent: "#F28A4B", accentInk: "#B4430E", warm: "#F9DCC4",
    cream: "#FBF6EE", paper: "#F5F5F7", ink: "#16181F", bad: "#E5484D", blush: "#F7D9DE", good: "#16A34A", white: "#FFFFFF",
  },
  confetti: ["#0D9488", "#6FE7CC", "#F28A4B", "#FFD166", "#F49AA5", "#8E7BEF"],
  font: { 500: font(500), 600: font(600), 700: font(700), 800: font(800) },
  moreFonts: [],
  hero: { shape: "box", skins: { pro: ["#8E7BEF", "#6A55D9"], coral: ["#FF7F6B", "#E05A45"], blue: ["#5AA9F2", "#3585D3"] } },
  end: { name: "MacKitty", line: "", web: "mackitty.com", email: "", buttons: [] },
  sound: {
    loudness: -20,
    // The music of the first intro video (../public/audio). Its last 36 beats: the final hit is at 16.5 s.
    music: "../public/audio/music.mp3",
    firstBeat: 27.267,
    musicLevel: 0.62,
    samples: { meow: "../public/audio/sfx-meow.wav" },
  },
  maxMB: 12,
  poster: 16.3,
};
