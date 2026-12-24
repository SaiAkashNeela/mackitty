/**
 * Looks over the finished film: format, length, size, loudness, flashing, empty or still moments.
 *   npm run check             out/<name>.mp4
 *   npm run check -- file.mp4
 * It can't judge taste, spelling or what is on the screens: look at the sheets it makes.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

import { FILM } from "../config.js";
import { ROOT, WORK, ffmpeg, loudness } from "./tools.mjs";

const file = process.argv[2] ?? join(ROOT, "out", `${FILM.name}.mp4`);
let bad = 0;
const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "LOOK"}  ${text}`); };
const probe = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8" }).stdout || "{}");
if (!probe.streams) throw new Error(`${file} can't be read`);
const video = probe.streams.find((s) => s.codec_type === "video");
const audio = probe.streams.find((s) => s.codec_type === "audio");
say(video.width === FILM.width && video.height === FILM.height && video.pix_fmt === "yuv420p" && video.codec_name === "h264", `${video.width}x${video.height} ${video.codec_name} ${video.pix_fmt}, ${video.r_frame_rate} frames a second`);
say(Math.abs(probe.format.duration - FILM.length) < 0.5, `${Number(probe.format.duration).toFixed(2)} s long (config.js says ${FILM.length})`);
const mb = statSync(file).size / 1e6;
say(mb <= FILM.maxMB, `${mb.toFixed(1)} MB (limit ${FILM.maxMB})`);
if (audio) {
  const { loud, peak } = loudness(file);
  say(Math.abs(loud - FILM.sound.loudness) < 1.5 && peak < -1, `${loud} LUFS (wished ${FILM.sound.loudness}), peak ${peak} dBTP`);
} else say(false, "no sound");

// Brightness of the whole picture and of each ninth of it, 30 times a second.
const N = 9;
const grey = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "fps=30,scale=3:3:flags=area,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 28 }).stdout;
const count = Math.floor(grey.length / N);
/** Each time the light swings by a tenth or more, up or down. Two swings make a flash. */
const swings = (read) => {
  const found = [];
  // `turn` is the last darkest or brightest point; a swing counts once the light has moved 25 of 255 from it.
  let [turn, way] = [read(0), 0];
  for (let i = 1; i < count; i++) {
    const v = read(i);
    if (way >= 0 && v > turn) turn = way === 1 ? v : turn;
    if (way <= 0 && v < turn) turn = way === -1 ? v : turn;
    if (way !== 1 && v - turn >= 25) { found.push(i / 30); way = 1; turn = v; }
    else if (way !== -1 && turn - v >= 25) { found.push(i / 30); way = -1; turn = v; }
  }
  return found;
};
const busiest = (list) => list.reduce((top, t) => { const n = list.filter((x) => x >= t && x < t + 1).length; return n > top[0] ? [n, t] : top; }, [0, 0]);
const whole = busiest(swings((i) => { let s = 0; for (let k = 0; k < N; k++) s += grey[i * N + k]; return s / N; }));
say(whole[0] <= 6, `the whole picture changes brightness at most ${whole[0]} times in a second (${whole[1].toFixed(1)} s); more than 6 is flashing that can harm people`);
const corner = Array.from({ length: N }, (_, k) => busiest(swings((i) => grey[i * N + k]))).reduce((a, b) => (b[0] > a[0] ? b : a));
say(corner[0] <= 8, `one part of the picture at most ${corner[0]} times (${corner[1].toFixed(1)} s)`);

const still = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", "freezedetect=n=0.0005:d=1.2", "-an", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const frozen = [...still.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t < FILM.length - 6);
say(!frozen.length, frozen.length ? `nothing moves for over a second from ${frozen.map((t) => `${t.toFixed(1)} s`).join(", ")}` : "something always moves");

const dir = join(WORK, "review");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const [cols, rows, w] = FILM.width >= FILM.height ? [4, 6, 480] : [7, 3, 270];
ffmpeg("-i", file, "-vf", `fps=2,scale=${w}:-2:out_color_matrix=bt601,tile=${cols}x${rows}:padding=4`, "-q:v", "3", join(dir, "%02d.jpg"));
console.log(`\n${bad ? `${bad} to look at.` : "Nothing wrong found."} Every half second of the film, ${cols * rows} to a sheet, is in ${dir} (${readdirSync(dir).length} sheets): read each one.`);
process.exitCode = bad ? 1 : 0;
