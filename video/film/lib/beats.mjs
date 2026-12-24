/** Finds the beats a minute and the first beat of a music file, and shows how loud each bar is (its parts and breaks). */
import { spawnSync } from "node:child_process";

export function beats(file) {
  const RATE = 22050;
  const HOP = 128;
  const raw = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-"], { maxBuffer: 1 << 29 }).stdout;
  if (!raw?.length) throw new Error(`${file} can't be read`);
  const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 4)));
  // How much louder it gets from one moment to the next: the hits.
  const m = Math.floor(x.length / HOP) - 4;
  const loud = Float32Array.from({ length: m }, (_, i) => { let s = 0; for (let k = 0; k < HOP * 4; k++) s += x[i * HOP + k] ** 2; return Math.log(1e-4 + Math.sqrt(s / (HOP * 4))); });
  const rise = Float32Array.from({ length: m }, (_, i) => (i > 2 ? Math.max(0, loud[i] - loud[i - 3]) : 0));
  const mean = rise.reduce((a, b) => a + b, 0) / m;
  const hits = rise.map((v) => v - mean);
  const second = RATE / HOP;
  // A window of 4 steps opens before its hit is in it (measured on music with known beats).
  const late = 0.011;
  const read = (i) => { const k = Math.floor(i); return k + 1 < m ? hits[k] * (1 - i + k) + hits[k + 1] * (i - k) : 0; };
  const comb = (bpm, from) => { const gap = (60 / bpm) * second; let [s, c] = [0, 0]; for (let i = from; i < m; i += gap) { s += read(i); c++; } return s / c; };
  const best = (list, f) => list.reduce((top, v) => { const s = f(v); return s > top[1] ? [v, s] : top; }, [0, -Infinity]);
  const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const phase = (bpm) => best(range(0, (60 / bpm) * second, 1), (p) => comb(bpm, p));
  // Between 80 and 160 a minute, first roughly, then to a hundredth.
  let [bpm] = best(range(80, 160, 0.25), (b) => phase(b)[1]);
  [bpm] = best(range(bpm - 0.3, bpm + 0.3, 0.02), (b) => phase(b)[1]);
  const whole = Math.round(bpm);
  if (Math.abs(bpm - whole) < 0.06) bpm = whole;
  const first = phase(bpm)[0] / second + late;
  const beat = 60 / bpm;
  console.log(`${bpm.toFixed(2)} beats a minute, a beat falls at ${(first % beat).toFixed(3)} s, ${(x.length / RATE).toFixed(1)} s long`);
  console.log("Set bpm and sound.firstBeat in config.js. If it feels half or twice as fast, halve or double bpm. Loudness by bar of four beats:");
  for (let b = 0, t = first % beat; t < x.length / RATE; b++, t += beat * 4) {
    let s = 0;
    const [i0, i1] = [Math.floor(t * RATE), Math.min(x.length, Math.floor((t + beat * 4) * RATE))];
    for (let i = i0; i < i1; i++) s += x[i] ** 2;
    const db = 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-9);
    console.log(`${(t - (first % beat)).toFixed(1).padStart(6)} s  ${"#".repeat(Math.max(0, Math.round(db + 50)))} ${db.toFixed(0)} dB`);
  }
}
