/** Opens the film's stage in a browser and takes its frames. */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

import { FILM } from "../config.js";
import { ROOT, mimes } from "./tools.mjs";

const FPS = FILM.fps;

export async function openStage(browser, shots) {
  const page = await browser.newPage({ viewport: { width: FILM.width, height: FILM.height } });
  let failed = null;
  page.on("pageerror", (e) => (failed ??= e));
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.route("http://film.invalid/**", (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    const file = path === "/" ? join(ROOT, "lib/stage.html") : path.startsWith("/shots/") ? join(shots, path.slice(7)) : join(ROOT, path);
    if (!existsSync(file)) return route.fulfill({ status: 404, body: path });
    return route.fulfill({ body: readFileSync(file), contentType: mimes[extname(file).slice(1)] ?? "text/plain" });
  });
  await page.goto("http://film.invalid/");
  await page.waitForFunction(() => "film" in window, null, { timeout: 8000 }).catch(() => {
    throw failed ?? new Error("The stage didn't start: a file it imports is missing or has an error");
  });
  const index = join(shots, "shots.json");
  await page.evaluate((s) => window.film.load(s), existsSync(index) ? JSON.parse(readFileSync(index, "utf8")) : {});
  const cdp = await page.context().newCDPSession(page);
  return {
    at: (t, stamp = false) => page.evaluate(([x, s]) => window.film.at(x, s), [t, stamp]),
    speed: (t) => page.evaluate(([x, step]) => window.film.speed(x, step), [t, 1 / FPS]),
    jpeg: async (quality = 96) => Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality, optimizeForSpeed: true })).data, "base64"),
  };
}

/** How many moments go into one frame: what moves fast is blurred along its way, as a camera does. */
const samples = (pixels) => (pixels < 14 ? 1 : pixels < 40 ? 4 : pixels < 110 ? 8 : 16);

/** Draws the frames `list` into `out`, one jpg each. */
export async function drawFrames(stage, list, out, done, { blur = true } = {}) {
  const mixers = new Map();
  const mixer = (n) => {
    let m = mixers.get(n);
    if (!m) {
      const dir = join(out, `mix-${n}-${list[0]}`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const p = spawn("ffmpeg", ["-v", "error", "-y", "-threads", "1", "-f", "image2pipe", "-c:v", "mjpeg", "-i", "-", "-vf", `format=gbrp,tmix=frames=${n},select=eq(mod(n\\,${n})\\,${n - 1}),scale=out_range=pc,format=yuvj444p`, "-fps_mode", "passthrough", "-q:v", "2", join(dir, "%06d.jpg")], { stdio: ["pipe", "ignore", "inherit"] });
      mixers.set(n, (m = { p, frames: [], dir }));
    }
    return m;
  };
  for (const f of list) {
    const t = f / FPS;
    const n = blur ? samples(await stage.speed(t)) : 1;
    if (n === 1) {
      await stage.at(t);
      // Whole or not there at all: a stopped run can go on with --resume.
      const file = join(out, `${String(f).padStart(6, "0")}.jpg`);
      writeFileSync(`${file}.part`, await stage.jpeg());
      renameSync(`${file}.part`, file);
    } else {
      const m = mixer(n);
      m.frames.push(f);
      for (let i = 0; i < n; i++) {
        // The shutter is open for three quarters of the frame.
        await stage.at(t + ((i / n) * 0.75) / FPS);
        if (!m.p.stdin.write(await stage.jpeg(93))) await new Promise((r) => m.p.stdin.once("drain", r));
      }
    }
    done();
  }
  for (const m of mixers.values()) {
    const closed = new Promise((r) => m.p.once("close", r));
    m.p.stdin.end();
    if (await closed) throw new Error("ffmpeg could not mix the blurred frames");
    m.frames.forEach((f, i) => renameSync(join(m.dir, `${String(i + 1).padStart(6, "0")}.jpg`), join(out, `${String(f).padStart(6, "0")}.jpg`)));
    rmSync(m.dir, { recursive: true, force: true });
  }
}
