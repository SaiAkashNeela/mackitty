/**
 * Makes the film: out/<name>.mp4 and its poster, out/<name>.jpg.
 *
 *   npm run film                        screens, frames, sound, both files
 *   npm run film -- --screens a,b       only these screens again (no names: all)
 *   npm run film -- --still 2,4.5       only these seconds, as pictures in work/stills
 *   npm run film -- --sheet 0,16,0.5    a contact sheet: from, to, every so many seconds
 *   npm run film -- --draft             a quick look at half the frames, without motion blur
 *   npm run film -- --keep              the whole film with the screens there are
 *   npm run film -- --resume            goes on with a run that was stopped (nothing changed since)
 *   npm run film -- --from 8 --to 12    draws these seconds again, then writes the files (several: --from 3,8 --to 4.5,12)
 *   npm run film -- --sound             only the sound and the files again, on the last frames
 *   npm run film -- --beats [file]      the beats a minute, first beat and loudness by bar of a music file
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";

import { FILM } from "../config.js";
import { capture } from "./capture.mjs";
import { makeSound } from "./sound.mjs";
import { drawFrames, openStage } from "./stage.mjs";
import { ROOT, WORK, ffmpeg, launch } from "./tools.mjs";

const { fps: FPS, length: LENGTH } = FILM;
const WORKERS = Number(process.env.FILM_WORKERS ?? Math.max(1, cpus().length));
const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const value = (flag) => {
  const v = has(flag) ? args[args.indexOf(`--${flag}`) + 1] : undefined;
  return v?.startsWith("--") ? undefined : v;
};
const shots = join(WORK, "shots");
const frames = join(WORK, "frames");
const out = join(ROOT, "out");
const nr = (f) => String(f).padStart(6, "0");

async function screens(names) {
  const browser = await launch();
  try {
    await capture(browser, await import("../screens.mjs"), shots, names);
  } finally {
    await browser.close();
  }
}
/** Pictures of single moments, in order, a few at a time. */
async function stills(times, dir, stamp) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const browser = await launch();
  try {
    const jobs = times.map((t, i) => [t, i]);
    await Promise.all(Array.from({ length: Math.min(WORKERS, times.length) }, async () => {
      const stage = await openStage(browser, shots);
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        await stage.at(job[0], stamp);
        writeFileSync(join(dir, stamp ? `${nr(job[1])}.jpg` : `${job[0].toFixed(2)}.jpg`), await stage.jpeg(90));
      }
    }));
  } finally {
    await browser.close();
  }
  console.log(dir);
}
async function sheet([from, to, step = 0.5]) {
  const times = Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => Math.min(from + i * step, LENGTH - 0.01));
  const dir = join(WORK, "sheet-frames");
  await stills(times, dir, true);
  const wide = FILM.width >= FILM.height;
  const [cols, rows, w] = wide ? [4, 6, 480] : [7, 3, 270];
  rmSync(join(WORK, "sheet"), { recursive: true, force: true });
  mkdirSync(join(WORK, "sheet"));
  ffmpeg("-framerate", "1", "-i", join(dir, "%06d.jpg"), "-vf", `scale=${w}:-2,tile=${cols}x${rows}:padding=4`, "-q:v", "3", join(WORK, "sheet", "%02d.jpg"));
  console.log(`${readdirSync(join(WORK, "sheet")).length} sheet(s) in ${join(WORK, "sheet")}`);
}
async function draw(from, to, { resume = false, draft = false } = {}) {
  mkdirSync(frames, { recursive: true });
  const step = draft ? 2 : 1;
  let all = Array.from({ length: Math.round((to - from) * FPS) }, (_, i) => Math.round(from * FPS) + i).filter((f) => f % step === 0);
  if (resume) all = all.filter((f) => !existsSync(join(frames, `${nr(f)}.jpg`)));
  const parts = Array.from({ length: Math.ceil(all.length / 30) }, (_, i) => all.slice(i * 30, i * 30 + 30));
  const started = Date.now();
  let n = 0;
  const done = () => {
    if (++n % 120 === 0) {
      const s = (Date.now() - started) / 1000;
      console.log(`${n} of ${all.length} frames, ${Math.round(s)} s, about ${Math.round((s / n) * (all.length - n))} s to go`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, parts.length) }, async () => {
    const browser = await launch();
    try {
      const stage = await openStage(browser, shots);
      for (let list = parts.shift(); list; list = parts.shift()) await drawFrames(stage, list, frames, done, { blur: !draft });
    } finally {
      await browser.close();
    }
  }));
}
function encode({ draft = false } = {}) {
  mkdirSync(out, { recursive: true });
  const missing = Array.from({ length: Math.round(LENGTH * FPS) }, (_, f) => f).filter((f) => (!draft || f % 2 === 0) && !existsSync(join(frames, `${nr(f)}.jpg`)));
  if (missing.length) throw new Error(`${missing.length} frames are missing (the first at ${(missing[0] / FPS).toFixed(2)} s): run with --resume`);
  const sound = makeSound(WORK);
  const file = join(out, `${FILM.name}${draft ? "-draft" : ""}.mp4`);
  const colour = "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p";
  const tags = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
  if (draft) {
    // Every other frame: read them in order under names without gaps.
    const list = join(WORK, "draft.txt");
    writeFileSync(list, Array.from({ length: Math.round((LENGTH * FPS) / 2) }, (_, i) => `file '${join(frames, `${nr(i * 2)}.jpg`)}'\nduration ${2 / FPS}`).join("\n"));
    ffmpeg("-f", "concat", "-safe", "0", "-i", list, "-i", sound, "-t", String(LENGTH), "-vf", `scale=iw/2:-2,${colour}`, "-r", String(FPS / 2), "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", ...tags, "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", file);
  } else {
    // Two passes: the bits go where things move, and the file stays under its limit.
    const rate = Math.min(9000, Math.floor((FILM.maxMB * 8000 * 0.965) / LENGTH - 165));
    const film = ["-framerate", String(FPS), "-i", join(frames, "%06d.jpg"), "-i", sound, "-t", String(LENGTH), "-map", "0:v", "-vf", colour, "-c:v", "libx264", "-preset", "slower", "-b:v", `${rate}k`, "-maxrate", `${Math.max(6000, rate * 2)}k`, "-bufsize", "12M", "-g", String(FPS * 4), ...tags, "-passlogfile", join(WORK, "two-pass")];
    ffmpeg(...film, "-pass", "1", "-f", "null", process.platform === "win32" ? "NUL" : "/dev/null");
    ffmpeg(...film, "-pass", "2", "-map", "1:a", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", file);
    ffmpeg("-i", join(frames, `${nr(Math.round(FILM.poster * FPS))}.jpg`), "-vf", "scale=1280:-2", "-q:v", "4", join(out, `${FILM.name}.jpg`));
  }
  console.log(`${file}: ${(readFileSync(file).length / 1e6).toFixed(1)} MB`);
}

const known = ["screens", "still", "sheet", "draft", "keep", "resume", "from", "to", "sound", "beats"];
const odd = args.find((a) => a.startsWith("--") && !known.includes(a.slice(2)));
if (odd) throw new Error(`${odd}? There are: ${known.map((k) => `--${k}`).join(" ")}`);
if (has("beats")) {
  const file = value("beats") ?? FILM.sound.music;
  if (!file) throw new Error("Which music file? --beats assets/music.mp3");
  const { beats } = await import("./beats.mjs");
  beats(join(ROOT, file));
} else if (has("screens")) await screens((value("screens") ?? "").split(",").filter(Boolean));
else {
  if (!existsSync(join(shots, "shots.json"))) await screens([]);
  if (has("still")) await stills(value("still").split(",").map(Number), join(WORK, "stills"), false);
  else if (has("sheet")) await sheet((value("sheet") ?? `0,${LENGTH},0.5`).split(",").map(Number));
  else if (has("sound")) encode();
  else if (has("draft")) {
    // A draft has frames of its own, so that it never mixes with the real ones.
    const real = join(WORK, "frames-real");
    if (existsSync(frames)) renameSync(frames, real);
    try {
      await draw(0, LENGTH, { draft: true });
      encode({ draft: true });
    } finally {
      rmSync(frames, { recursive: true, force: true });
      if (existsSync(real)) renameSync(real, frames);
    }
  } else {
    const some = has("from") || has("to");
    if (!has("keep") && !has("resume") && !some) {
      rmSync(shots, { recursive: true, force: true });
      await screens([]);
    }
    if (!has("resume") && !some) rmSync(frames, { recursive: true, force: true });
    const [from, to] = [(value("from") ?? "0").split(",").map(Number), (value("to") ?? String(LENGTH)).split(",").map(Number)];
    if (from.length !== to.length || from.some((f, i) => !(f < to[i]))) throw new Error("--from and --to need the same number of times, each from before its to");
    for (const [i, f] of from.entries()) await draw(f, to[i], { resume: has("resume") });
    encode();
  }
}
