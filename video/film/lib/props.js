/** Bigger painted props, ready to use or to learn from. Draw your own in the same way: flat shapes, round corners, one highlight, `seen()` for the motion blur. */
import { C, W, H, mix, seen, shade, tint } from "./engine.js";
import { box, disc } from "./draw.js";

const TAU = Math.PI * 2;
/** A steaming cup on its saucer. x and y are where it stands. */
export function cup(c, { x, y, s = 1, sx = 1, sy = 1, rot = 0, t = 0, steam = 1, lift = 0, name = "cup", sway = 0 }) {
  seen(name, x, y, 300 * s, (rot * 180) / Math.PI);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s * sx, s * sy);
  // The steam curls up from the tea.
  if (steam > 0) {
    c.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      for (let i = 0; i <= 16; i++) {
        const q = i / 16;
        const px = (k - 1) * 52 + Math.sin(q * 5 + t * 3.1 + k * 1.7) * (8 + 20 * q) + sway * q * 60;
        const py = -lift - 262 - q * (150 + 26 * Math.sin(t * 1.7 + k));
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.lineWidth = 15;
      const g = c.createLinearGradient(0, -262 - lift, 0, -430 - lift);
      g.addColorStop(0, tint(C.accent, 0));
      g.addColorStop(0.3, tint(C.accent, 0.5 * steam));
      g.addColorStop(1, tint(C.accent, 0));
      c.strokeStyle = g;
      c.stroke();
    }
  }
  c.beginPath();
  c.ellipse(0, -12, 196, 30, 0, 0, TAU);
  c.fillStyle = "#fff";
  c.fill();
  c.beginPath();
  c.ellipse(0, -20, 196, 30, 0, 0, TAU);
  c.fillStyle = "#E4EEEC";
  c.fill();
  c.beginPath();
  c.ellipse(0, -22, 110, 14, 0, 0, TAU);
  c.fillStyle = "#BACDC9";
  c.fill();
  c.translate(0, -lift);
  // Handle, then the cup.
  c.beginPath();
  c.arc(134, -138, 50, -1.25, 1.75);
  c.lineWidth = 25;
  c.strokeStyle = C.main;
  c.stroke();
  const wall = () => {
    c.beginPath();
    c.moveTo(-136, -226);
    c.bezierCurveTo(-134, -90, -92, -26, -60, -24);
    c.lineTo(60, -24);
    c.bezierCurveTo(92, -26, 134, -90, 136, -226);
    c.closePath();
  };
  wall();
  c.fillStyle = shade(C.main, 0.12);
  c.fill();
  c.save();
  wall();
  c.clip();
  c.fillStyle = C.main;
  c.beginPath();
  c.ellipse(96, -90, 90, 190, 0.15, 0, TAU);
  c.fill();
  c.fillStyle = C.accent;
  c.fillRect(-150, -170, 300, 24);
  c.fillStyle = "rgba(255,255,255,.28)";
  c.beginPath();
  c.ellipse(-96, -120, 13, 62, 0.16, 0, TAU);
  c.fill();
  c.restore();
  c.beginPath();
  c.ellipse(0, -226, 136, 30, 0, 0, TAU);
  c.fillStyle = C.soft;
  c.fill();
  c.beginPath();
  c.ellipse(0, -222, 122, 23, 0, 0, TAU);
  c.fillStyle = "#B5682A";
  c.fill();
  c.beginPath();
  c.ellipse(-26, -226, 62, 8, 0, 0, TAU);
  c.fillStyle = "rgba(255,226,190,.55)";
  c.fill();
  c.restore();
}
/** A door with a round window; `peep` lets somebody look out, `open` opens it, `swing` moves its sign. */
export function door(c, { x, floor, color, sign, swing = 0, open = 0, peep = 0, look = 0, light = 0, name }) {
  const [w, h] = [380, 560];
  if (x < -500 || x > W + 500) return;
  seen(name, x, floor, 300);
  c.save();
  c.translate(x, floor);
  box(c, -w / 2 - 26, -h - 26, w + 52, h + 26, [24, 24, 0, 0], shade(C.main, 0.5));
  box(c, -w / 2, -h, w, h, [10, 10, 0, 0], open > 0 ? "#FFE9C9" : shade(C.deep, -0.3));
  if (open > 0) {
    c.save();
    c.globalAlpha = light;
    const g = c.createLinearGradient(0, -h, 0, 190);
    g.addColorStop(0, "rgba(255,227,180,.85)");
    g.addColorStop(1, "rgba(255,227,180,0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-w / 2, 0);
    c.lineTo(w / 2, 0);
    c.lineTo(w / 2 + 170, 190);
    c.lineTo(-w / 2 - 170, 190);
    c.fill();
    c.restore();
  }
  c.save();
  c.translate(-w / 2, 0);
  c.transform(1 - 0.86 * open, 0.12 * open, 0, 1, 0, 0);
  box(c, 0, -h, w, h, [10, 10, 0, 0], color);
  c.fillStyle = "rgba(0,0,0,.1)";
  c.fillRect(0, -h * 0.34, w, h * 0.34);
  // The round window, and somebody watching the hero go by.
  disc(c, w / 2, -h * 0.68, 84, "#fff");
  disc(c, w / 2, -h * 0.68, 70, C.deep);
  if (peep > 0) {
    c.save();
    c.beginPath();
    c.arc(w / 2, -h * 0.68, 70, 0, TAU);
    c.clip();
    for (const e of [-26, 26]) {
      disc(c, w / 2 + e, -h * 0.68 + 90 * (1 - peep), 23, "#fff");
      disc(c, w / 2 + e + look * 11, -h * 0.68 + 90 * (1 - peep) + 2, 11, C.ink);
    }
    c.restore();
  }
  disc(c, w - 44, -h * 0.42, 17, "#F2C14E");
  c.restore();
  // The sign hangs from two short chains and swings when something fast goes by.
  c.translate(0, -h - 128);
  c.rotate(swing);
  c.font = "700 50px Film";
  const sw = Math.max(280, c.measureText(sign).width + 90);
  c.strokeStyle = "rgba(255,255,255,.6)";
  c.lineWidth = 6;
  for (const e of [-sw / 2 + 50, sw / 2 - 50]) {
    c.beginPath();
    c.moveTo(e, -70);
    c.lineTo(e, 0);
    c.stroke();
  }
  box(c, -sw / 2, 0, sw, 92, 22, "#fff");
  c.fillStyle = C.ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(sign, 0, 49);
  c.restore();
}
/** A big stopwatch face. `hand` in turns. */
export function stopwatch(c, { x, y, r, hand = 0, sweep = 0, rot = 0, s = 1, color = C.accent }) {
  seen("watch", x, y, r * 2 * s, (rot * 180) / Math.PI);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  box(c, -34, -r - 92, 68, 80, 14, C.ink);
  box(c, -62, -r - 122, 124, 50, 18, C.main);
  c.save();
  c.rotate(0.72);
  box(c, -24, -r - 64, 48, 56, 12, C.ink);
  c.restore();
  disc(c, 0, 0, r + 26, "#fff");
  disc(c, 0, 0, r + 8, C.ink);
  disc(c, 0, 0, r - 16, "#fff");
  if (sweep > 0) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r - 16, -Math.PI / 2, -Math.PI / 2 + TAU * sweep);
    c.closePath();
    c.fillStyle = "#FBD9B4";
    c.fill();
  }
  c.lineCap = "round";
  c.strokeStyle = C.ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const long = i % 5 === 0;
    c.lineWidth = long ? 10 : 4;
    c.globalAlpha = long ? 1 : 0.35;
    c.beginPath();
    c.moveTo(Math.cos(a) * (r - 36), Math.sin(a) * (r - 36));
    c.lineTo(Math.cos(a) * (r - (long ? 72 : 52)), Math.sin(a) * (r - (long ? 72 : 52)));
    c.stroke();
  }
  c.globalAlpha = 1;
  c.rotate(hand * TAU);
  c.strokeStyle = color;
  c.lineWidth = 18;
  c.beginPath();
  c.moveTo(0, 52);
  c.lineTo(0, -r + 96);
  c.stroke();
  disc(c, 0, 0, 27, C.ink);
  disc(c, 0, 0, 11, "#fff");
  c.restore();
}
/** A hand in a yellow cleaning glove, reaching in from the right; x, y is its grip. */
export function glove(c, { x, y, rot = 0, grip = 0, s = 1 }) {
  seen("glove", x, y, 300 * s);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const finger = (a, len, wide) => {
    c.save();
    c.rotate(a);
    box(c, -len, -wide / 2, len + 40, wide, wide / 2, "#F2C14E");
    c.strokeStyle = "#D29F27";
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(-len, -wide / 2, len + 40, wide, wide / 2);
    c.stroke();
    c.restore();
  };
  box(c, 150, -62, 1300, 124, 30, "#fff");
  box(c, 170, -52, 1300, 104, 20, shade(C.main, 0.12));
  finger(mix(0.62, 0.34, grip), 130, 50);
  finger(mix(0.3, 0.16, grip), 156, 50);
  finger(mix(-0.02, -0.02, grip), 156, 50);
  c.beginPath();
  c.ellipse(82, 6, 112, 80, 0, 0, TAU);
  c.fillStyle = "#F2C14E";
  c.fill();
  finger(mix(-0.85, -0.42, grip), 112, 54);
  box(c, 164, -78, 62, 156, 22, "#FFD873");
  c.restore();
}
export function flag(c, x, y, s, t, color = C.bad) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  box(c, -9, -300, 18, 300, 9, "#fff");
  c.beginPath();
  c.moveTo(8, -292);
  for (let i = 0; i <= 20; i++) c.lineTo(8 + i * 11, -292 + Math.sin(t * 9 - i * 0.42) * i * 0.95);
  for (let i = 20; i >= 0; i--) c.lineTo(8 + i * 11, -160 + Math.sin(t * 9 - i * 0.42) * i * 0.95);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.restore();
}
/** A sheet of paper with lines and a coloured band: a PDF, an invoice, a report. */
export function paper(c, { x, y, s = 1, rot = 0, band = "PDF", color = C.bad }) {
  seen(`paper${band}`, x, y, 250 * s, (rot * 180) / Math.PI);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  box(c, -96, -116, 200, 250, 20, "rgba(0,0,0,.22)");
  box(c, -100, -125, 200, 250, [20, 60, 20, 20], "#fff");
  for (let i = 0; i < 4; i++) box(c, -68, -72 + i * 26, i % 2 ? 90 : 124, 10, 5, "#D3DAD9");
  box(c, -100, 42, 200, 64, 0, color);
  c.fillStyle = "#fff";
  c.font = "700 46px Film";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(band, 0, 76);
  c.restore();
}
