/** Draws any moment of the film: window.film.load(shots), then window.film.at(seconds). */
import { FILM } from "../config.js";
import { SCENES } from "../scenes.js";
import { begin, camera, fastest, loadShots, places, shadows, tidy } from "./engine.js";
import { painter, wipe } from "./draw.js";

const root = document.documentElement.style;
root.setProperty("--w", `${FILM.width}px`);
root.setProperty("--h", `${FILM.height}px`);
for (const [k, v] of Object.entries(FILM.colors)) root.setProperty(`--${k}`, v);
root.setProperty("--accent-ink", FILM.colors.accentInk ?? FILM.colors.accent);
for (const id of ["back", "front", "top"]) Object.assign(document.getElementById(id), { width: FILM.width, height: FILM.height });
/** The font of the film is always called "Film"; other alphabets join it for their own characters. */
async function fonts() {
  for (const [weight, file] of Object.entries(FILM.font)) document.fonts.add(await new FontFace("Film", `url(/${file})`, { weight }).load());
  for (const { file, range, weight = "400 700" } of FILM.moreFonts ?? []) document.fonts.add(await new FontFace("Film", `url(/${file})`, { weight, unicodeRange: range }).load());
}
const layers = ["back", "front", "top"].map(painter);
let scenes = [];
let last = null;

/** Everything at `t`. A scene is built once and shown only in its own time. */
function draw(t) {
  places.clear();
  begin();
  layers.forEach(wipe);
  camera();
  for (const s of scenes) {
    const on = t >= s.from && t < s.to;
    if (s.on !== on) for (const n of s.nodes) n.style.display = on ? "" : "none";
    s.on = on;
    if (!on) continue;
    s.draw(t, { back: layers[0], front: layers[1], top: layers[2] });
    shadows(layers[0]);
  }
  tidy();
  last = t;
}
window.film = {
  length: FILM.length,
  async load(shots) {
    loadShots(shots);
    await fonts();
    for (const make of SCENES) {
      const nodes = ["world", "type"].map((id) => {
        const n = document.createElement("div");
        n.style.cssText = "position:absolute;left:0;top:0;width:var(--w);height:var(--h);transform-style:preserve-3d";
        document.getElementById(id).append(n);
        return n;
      });
      const s = make(...nodes);
      scenes.push({ ...s, nodes, on: null });
      nodes.forEach((n) => (n.style.display = "none"));
      if (s.ready) await s.ready;
    }
    await Promise.all([...document.images].map((i) => i.decode()));
    draw(0);
  },
  at(t, stamp = false) {
    draw(t);
    const s = document.getElementById("stamp");
    s.style.display = stamp ? "block" : "none";
    s.textContent = t.toFixed(2);
  },
  /** How many pixels the fastest thing moves between two frames around `t`. */
  speed(t, step) {
    draw(t);
    const before = new Map(places);
    draw(t + step);
    return fastest(before, places);
  },
  get last() {
    return last;
  },
};
