/** Kitty, drawn after the MacKitty logo: white fur, grey ears, a mint light on her back. And the junk she cleans. */
import { C, dice, mix, seen } from "./lib/engine.js";
import { box, disc } from "./lib/draw.js";

const TAU = Math.PI * 2;
const FUR = "#FBFAF7";
const GREY = "#D3D6DE";
const EAR = "#666B7C";
const MINT = "#6FE7CC";
const LINE = 9;

/** One part: its dark outline first, then its colour. `strokes` are thick round lines, `shapes` filled paths. */
function part2(c, { strokes = [], shapes = [], color = FUR, line = LINE }) {
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const pass of [0, 1]) {
    c.strokeStyle = c.fillStyle = pass ? color : C.ink;
    for (const [path, w] of strokes) {
      c.beginPath();
      path();
      c.lineWidth = pass ? w : w + line * 2;
      c.stroke();
    }
    for (const path of shapes) {
      c.beginPath();
      path();
      if (!pass) {
        c.lineWidth = line * 2;
        c.stroke();
      }
      c.fill();
    }
  }
}
function toes(c, x, y, a = Math.PI / 2, s = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.strokeStyle = C.ink;
  c.lineWidth = 5;
  for (const d of [-9, 9]) {
    c.beginPath();
    c.moveTo(8, d);
    c.lineTo(20, d);
    c.stroke();
  }
  c.restore();
}
/**
 * Her head, 0, 0 its middle, about 230 wide. mood: happy, lick, flat (unimpressed), wide (hunting), wow.
 * look: -1..1 twice; ears: how far they fold back.
 */
function head(c, { mood = "happy", look = [0, 0], blink = 0, ears = 0 }) {
  for (const w of [-1, 1]) {
    const tip = [w * mix(92, 122, ears), mix(-138, -96, ears)];
    part2(c, { shapes: [() => { c.moveTo(w * 102, -22); c.quadraticCurveTo(w * 104, -90, ...tip); c.quadraticCurveTo(w * 50, -112, w * 18, -72); c.closePath(); }] });
    c.beginPath();
    c.moveTo(w * 88, -44);
    c.quadraticCurveTo(w * 92, -84, w * mix(86, 110, ears), mix(-112, -84, ears));
    c.quadraticCurveTo(w * 56, -92, w * 38, -70);
    c.closePath();
    c.fillStyle = EAR;
    c.fill();
  }
  const skull = () => { c.moveTo(-112, 6); c.bezierCurveTo(-112, -58, -64, -84, 0, -84); c.bezierCurveTo(64, -84, 112, -58, 112, 6); c.bezierCurveTo(112, 62, 62, 88, 0, 88); c.bezierCurveTo(-62, 88, -112, 62, -112, 6); };
  part2(c, { shapes: [skull] });
  // The mint light of the logo, along her left side.
  c.save();
  c.beginPath();
  skull();
  c.clip();
  c.lineWidth = 18;
  c.strokeStyle = MINT;
  c.beginPath();
  c.arc(18, 4, 132, Math.PI * 0.82, Math.PI * 1.25);
  c.stroke();
  c.restore();
  for (const w of [-1, 1]) disc(c, w * 74, 34, 17, "rgba(255,150,140,.35)");
  c.strokeStyle = C.ink;
  c.lineCap = "round";
  const [lx, ly] = look;
  for (const w of [-1, 1]) {
    const x = w * 46;
    if (mood === "happy" || mood === "lick" || blink) {
      c.lineWidth = 9;
      c.beginPath();
      c.arc(x, 12, 21, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
      continue;
    }
    const big = mood === "wow" ? 1.15 : 1;
    c.save();
    c.beginPath();
    c.ellipse(x, 0, 25 * big, 28 * big, 0, 0, TAU);
    c.fillStyle = MINT;
    c.fill();
    c.lineWidth = 7;
    c.stroke();
    c.clip();
    c.beginPath();
    c.ellipse(x + lx * 9, ly * 9, mood === "flat" ? 8 : 16, 23, 0, 0, TAU);
    c.fillStyle = C.ink;
    c.fill();
    disc(c, x + lx * 9 + 6, ly * 9 - 9, 6, "#fff");
    if (mood === "flat") {
      // Half shut: not impressed.
      c.fillStyle = FUR;
      c.fillRect(x - 40, -44, 80, 40);
      c.beginPath();
      c.moveTo(x - 40, -5);
      c.lineTo(x + 40, -5);
      c.lineWidth = 9;
      c.stroke();
    }
    c.restore();
  }
  // Nose, mouth, whiskers.
  if (mood === "lick") {
    box(c, -13, 42, 28, 34, 14, C.ink);
    box(c, -9, 40, 20, 32, 10, "#FF8A80");
  }
  c.beginPath();
  c.moveTo(-12, 24);
  c.quadraticCurveTo(0, 20, 12, 24);
  c.quadraticCurveTo(6, 37, 0, 37);
  c.quadraticCurveTo(-6, 37, -12, 24);
  c.fillStyle = C.ink;
  c.fill();
  c.lineWidth = 6;
  if (mood === "wow") {
    c.beginPath();
    c.ellipse(0, 57, 12, 14, 0, 0, TAU);
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(-22, 46);
    c.quadraticCurveTo(-8, mood === "flat" ? 46 : 58, 0, 40);
    c.quadraticCurveTo(8, mood === "flat" ? 46 : 58, 22, 46);
    c.stroke();
  }
  c.lineWidth = 4.5;
  for (const w of [-1, 1]) for (const [y0, y1] of [[28, 16], [40, 42]]) {
    c.beginPath();
    c.moveTo(w * 82, y0);
    c.quadraticCurveTo(w * 116, (y0 + y1) / 2 - 5, w * 150, y1);
    c.stroke();
  }
}
/** An arm from one point to another with a paw at the end. */
export function arm(c, from, to, { w = 46, bend = 30, claws = 0 } = {}) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const [nx, ny] = [(to[1] - from[1]) / d, -(to[0] - from[0]) / d];
  const mid = [(from[0] + to[0]) / 2 + nx * bend, (from[1] + to[1]) / 2 + ny * bend];
  const a = Math.atan2(to[1] - mid[1], to[0] - mid[0]);
  if (claws) for (const k of [-1, 0, 1]) {
    const b = a + k * 0.55;
    c.beginPath();
    c.moveTo(to[0] + Math.cos(b - 0.2) * w * 0.55, to[1] + Math.sin(b - 0.2) * w * 0.55);
    c.lineTo(to[0] + Math.cos(b) * w * (0.75 + 0.35 * claws), to[1] + Math.sin(b) * w * (0.75 + 0.35 * claws));
    c.lineTo(to[0] + Math.cos(b + 0.2) * w * 0.55, to[1] + Math.sin(b + 0.2) * w * 0.55);
    c.fillStyle = C.ink;
    c.fill();
  }
  part2(c, { strokes: [[() => { c.moveTo(...from); c.quadraticCurveTo(...mid, ...to); }, w]], shapes: [() => c.arc(to[0], to[1], w * 0.62, 0, TAU)] });
  toes(c, to[0], to[1], a, w / 46);
}
const tail = (c, x, y, t, { up = 1, w = 34 } = {}) => {
  const s = Math.sin(t * 5) * 26;
  part2(c, { strokes: [[() => { c.moveTo(x, y); c.bezierCurveTo(x - 90, y + 10, x - 120 + s * 0.4, y - 70 * up, x - 92 + s, y - 150 * up); }, w]], color: FUR });
};
/**
 * Kitty. pose "sit": x, y the floor between her paws, 330 high. "run": x, y the floor below her, q the stride.
 * "peek": x, y the middle of her head only. reach: [x, y] of a paw, in her own pixels. flip: looks left.
 */
export function kitty(c, { pose = "sit", x, y, s = 1, sx = 1, sy = 1, rot = 0, t = 0, q = 0, reach = null, claws = 0, flip = false, name = "kitty", tilt = 0, ...face }) {
  seen(name, x, y, 320 * s, (rot * 180) / Math.PI);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sx * (flip ? -1 : 1), s * sy);
  if (pose === "peek") {
    c.rotate(tilt);
    head(c, face);
  } else if (pose === "run") {
    const hop = Math.abs(Math.sin(q * Math.PI)) * 16;
    c.translate(0, -118 - hop);
    c.rotate(0.07 * Math.sin(q * TAU));
    const foot = (bx, o) => { const a = q * TAU + o; return [bx + Math.cos(a) * 74, 88 + hop - Math.max(0, Math.sin(a)) * 42]; };
    const leg = (bx, o, color) => { const [fx, fy] = foot(bx, o); part2(c, { strokes: [[() => { c.moveTo(bx, 24); c.quadraticCurveTo((bx + fx) / 2 - 12, 62, fx, fy); }, 34]], shapes: [() => c.ellipse(fx + 8, fy + 2, 26, 18, 0, 0, TAU)], color }); };
    part2(c, { strokes: [[() => { c.moveTo(-112, -10); c.bezierCurveTo(-180, -20, -190, -90 + 20 * Math.sin(q * TAU), -250, -96 + 30 * Math.sin(q * TAU + 1)); }, 34]] });
    leg(86, 0.6, GREY);
    leg(-78, 3.6, GREY);
    const belly = () => { c.moveTo(-126, 0); c.bezierCurveTo(-126, -66, -40, -70, 30, -66); c.bezierCurveTo(110, -62, 140, -20, 128, 18); c.bezierCurveTo(110, 66, -126, 74, -126, 0); };
    part2(c, { shapes: [belly] });
    c.save();
    c.beginPath();
    belly();
    c.clip();
    c.beginPath();
    c.moveTo(-126, 2);
    c.bezierCurveTo(-120, -62, -40, -62, 30, -60);
    c.lineWidth = 14;
    c.strokeStyle = MINT;
    c.stroke();
    c.restore();
    leg(74, 0, FUR);
    leg(-92, 3, FUR);
    if (reach) arm(c, [104, 14], reach, { claws });
    c.translate(134, -78);
    c.rotate(tilt - 0.05);
    c.scale(0.92, 0.92);
    head(c, face);
  } else {
    tail(c, -70, -40, t);
    const body = () => { c.moveTo(-58, -196); c.bezierCurveTo(-92, -140, -112, -60, -96, -18); c.quadraticCurveTo(-88, 2, -40, 2); c.lineTo(40, 2); c.quadraticCurveTo(88, 2, 96, -18); c.bezierCurveTo(112, -60, 92, -140, 58, -196); c.closePath(); };
    part2(c, { shapes: [body] });
    c.save();
    c.beginPath();
    body();
    c.clip();
    c.beginPath();
    c.ellipse(26, -170, 92, 40, 0, 0, TAU);
    c.fillStyle = GREY;
    c.fill();
    c.beginPath();
    c.moveTo(-60, -200);
    c.bezierCurveTo(-94, -140, -114, -60, -98, -14);
    c.lineWidth = 22;
    c.strokeStyle = MINT;
    c.stroke();
    c.restore();
    const legs = reach ? [-30] : [-30, 30];
    for (const lx of legs) part2(c, { strokes: [[() => { c.moveTo(lx, -92); c.lineTo(lx, -16); }, 40]], shapes: [() => c.ellipse(lx, -10, 28, 17, 0, 0, TAU)] });
    // No line where the legs come out of the chest.
    for (const lx of legs) box(c, lx - 20, -122, 40, 44, 18, FUR);
    for (const lx of legs) toes(c, lx, -24, Math.PI / 2);
    c.save();
    c.translate(0, -262);
    c.rotate(tilt);
    head(c, face);
    c.restore();
    if (reach) arm(c, [52, -128], reach, { claws });
  }
  c.restore();
}

/** A ball of junk: fuzzy, dusty, two eyes. */
export function junk(c, { x, y, r = 80, color = "#8B7E99", t = 0, seed = 1, rot = 0, mood = "smug", s = 1, name }) {
  if (s <= 0.01) return;
  seen(name ?? `junk${seed}`, x, y, r * 2 * s, (rot * 180) / Math.PI);
  const rnd = dice(seed);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.beginPath();
  const n = 15;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const b = ((i - 0.5) / n) * TAU;
    const out = r * (1.12 + 0.12 * Math.sin(t * 9 + i * 2.1) * rnd());
    i ? c.quadraticCurveTo(Math.cos(b) * out * 1.16, Math.sin(b) * out * 1.16, Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(r, 0);
  }
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 14;
  c.strokeStyle = C.ink;
  c.stroke();
  c.fillStyle = color;
  c.fill();
  c.beginPath();
  c.ellipse(-r * 0.4, -r * 0.5, r * 0.3, r * 0.15, -0.6, 0, TAU);
  c.fillStyle = "rgba(255,255,255,.25)";
  c.fill();
  const shock = mood === "shock";
  for (const w of [-1, 1]) {
    disc(c, w * r * 0.32, -r * 0.08, r * (shock ? 0.27 : 0.23), "#fff");
    disc(c, w * r * 0.32 + (shock ? 0 : r * 0.05), -r * 0.08 + (shock ? 0 : r * 0.04), r * (shock ? 0.09 : 0.12), C.ink);
  }
  c.strokeStyle = C.ink;
  c.lineWidth = r * 0.09;
  c.lineCap = "round";
  c.beginPath();
  if (shock) c.ellipse(0, r * 0.42, r * 0.13, r * 0.17, 0, 0, TAU);
  else c.arc(0, r * 0.2, r * 0.24, 0.25, Math.PI - 0.25);
  c.stroke();
  c.restore();
}

/** A stuffed Mac with a face; x, y is where it stands. full 0-1 fills its storage bar. */
export function mac(c, { x, y, s = 1, sx = 1, sy = 1, rot = 0, full = 1, mood = "sick", t = 0, swell = 0 }) {
  seen("mac", x, y, 600 * s, (rot * 180) / Math.PI);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sx, s * sy);
  const bulge = 46 * swell;
  const lid = (d) => { c.moveTo(-270 + d, -30); c.quadraticCurveTo(-270 - bulge + d, -200, -262 + d, -384 + d); c.quadraticCurveTo(0, -396 - bulge + d, 262 - d, -384 + d); c.quadraticCurveTo(270 + bulge - d, -200, 270 - d, -30); c.closePath(); };
  c.lineJoin = "round";
  c.beginPath();
  lid(0);
  c.lineWidth = 16;
  c.strokeStyle = C.ink;
  c.stroke();
  c.fillStyle = "#23262F";
  c.fill();
  c.beginPath();
  lid(18);
  c.fillStyle = mood === "sick" ? "#FFE3D3" : "#DDF3EF";
  c.fill();
  // Cheeks out, eyes tight.
  c.strokeStyle = C.ink;
  c.lineCap = "round";
  c.lineWidth = 12;
  for (const w of [-1, 1]) {
    disc(c, w * 158, -168, 44 + 10 * swell, "rgba(255,120,100,.5)");
    c.beginPath();
    c.moveTo(w * 124, -262);
    c.lineTo(w * 78, -236);
    c.lineTo(w * 124, -210);
    c.stroke();
  }
  c.beginPath();
  for (let i = 0; i <= 8; i++) c.lineTo(-56 + i * 14, -164 + (i % 2 ? -10 : 10) + 3 * Math.sin(t * 30 + i));
  c.stroke();
  box(c, -190, -108, 380, 42, 21, "#fff");
  box(c, -190, -108, Math.max(42, 380 * full), 42, 21, C.bad);
  c.lineWidth = 8;
  c.beginPath();
  c.roundRect(-190, -108, 380, 42, 21);
  c.stroke();
  c.beginPath();
  c.moveTo(-330, -34);
  c.lineTo(330, -34);
  c.quadraticCurveTo(326, 0, 296, 0);
  c.lineTo(-296, 0);
  c.quadraticCurveTo(-326, 0, -330, -34);
  c.closePath();
  c.lineWidth = 16;
  c.stroke();
  c.fillStyle = "#C9CDD6";
  c.fill();
  box(c, -60, -34, 120, 12, 6, "#A7ADBA");
  c.restore();
}
