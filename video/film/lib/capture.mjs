/**
 * Takes the product's screens for the film, played for real in a browser (screens.mjs says how).
 * Each picture is kept by name in the work folder with the places on it the film taps or cuts out
 * (`marks`, in the screen's own pixels).
 */
import { createServer } from "node:http";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

import { mimes } from "./tools.mjs";

/** The glass of each device the film draws, in the page's pixels; `sharp` pictures pixels for each. */
export const DEVICES = { laptop: { width: 1440, height: 900, sharp: 2 }, tablet: { width: 1180, height: 820, sharp: 2 }, phone: { width: 390, height: 844, sharp: 3 } };
/** What the phone's status bar takes at the top. */
const BAR = 50;

class Session {
  constructor(page, dir, shots, device, phoneTop) {
    Object.assign(this, { page, dir, shots, device, phoneTop, time: "9:41", errors: [] });
    page.on("pageerror", (e) => this.errors.push(String(e)));
  }
  wait = (ms = 500) => this.page.waitForTimeout(ms);
  find(what) {
    return (typeof what === "string" ? this.page.locator(what) : what).first();
  }
  /** Keeps the screen as `name`. marks: { buy: page.getByRole("button", { name: "Buy" }), total: ".total" } */
  async shoot(name, marks = {}) {
    const { width, height } = DEVICES[this.device];
    const found = {};
    for (const [k, what] of Object.entries(marks)) {
      const b = await this.find(what).boundingBox({ timeout: 6000 });
      if (!b) throw new Error(`${name}: ${k} isn't on the screen`);
      found[k] = { x: b.x, y: b.y + (this.phoneTop ? BAR : 0), w: b.width, h: b.height };
    }
    const file = `${name}.jpg`;
    const picture = await this.page.screenshot({ type: "jpeg", quality: 94, animations: "disabled", caret: "hide" });
    writeFileSync(join(this.dir, file), this.phoneTop ? await this.phoneTop(picture, this.time) : picture);
    this.shots[name] = { file, w: width, h: height, marks: found };
  }
  /** Keeps the screen with what is tapped marked as `tap`, then taps it. */
  async tap(name, what, marks = {}) {
    await this.find(what).scrollIntoViewIfNeeded();
    await this.wait(200);
    await this.shoot(name, { tap: what, ...marks });
    await this.find(what).click({ timeout: 8000 });
    // Nothing stays lit under a pointer that isn't in the film.
    await this.page.mouse.move(1, 1);
    await this.wait();
  }
  /** Types a text in a few pictures: name-0 (nothing yet), name-1, … up to all but the last piece. */
  async type(name, what, pieces) {
    await this.find(what).click();
    for (const [i, piece] of pieces.entries()) {
      await this.shoot(`${name}-${i}`, { field: what });
      await this.page.keyboard.insertText(piece);
      await this.wait(120);
    }
  }
  /** Keeps one thing on the page by itself: a card, a printed sheet. */
  async cut(name, what) {
    const el = this.find(what);
    await el.scrollIntoViewIfNeeded();
    await this.wait(200);
    const b = await el.boundingBox();
    writeFileSync(join(this.dir, `${name}.jpg`), await el.screenshot({ type: "jpeg", quality: 94, animations: "disabled" }));
    this.shots[name] = { file: `${name}.jpg`, w: b.width, h: b.height, marks: {} };
  }
}

/** Puts a status bar over a phone's screen, in the colour the screen has at its top. */
async function statusBars(browser) {
  const { width, height, sharp } = DEVICES.phone;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: sharp });
  await page.setContent(`<style>*{margin:0}body{width:${width}px;height:${height}px;overflow:hidden}img{position:absolute;left:0;top:${BAR}px;width:${width}px}
    #bar{position:absolute;inset:0 0 auto;height:${BAR + 1}px;font:600 16px -apple-system,"Segoe UI",Roboto,sans-serif}#bar b{position:absolute;left:36px;top:18px;font-weight:600}
    #bar i{position:absolute;left:50%;top:11px;width:116px;height:32px;margin-left:-58px;border-radius:20px;background:#000}#bar svg{position:absolute;right:30px;top:20px}</style>
    <img id="p"><div id="bar"><b></b><i></i><svg width="58" height="14" fill="currentColor"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="5.500" width="3" height="7.500" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/><rect x="30" y="1" width="22" height="11.500" rx="3.500" fill="none" stroke="currentColor"/><rect x="32" y="3" width="16" height="7.500" rx="2"/><rect x="53.500" y="4.500" width="2" height="4.500" rx="1"/></svg></div>`);
  return async (picture, time) => {
    await page.evaluate(async ([src, clock]) => {
      const img = document.getElementById("p");
      img.src = src;
      await img.decode();
      const c = new OffscreenCanvas(8, 8).getContext("2d");
      c.drawImage(img, 20, 6, 8, 8, 0, 0, 8, 8);
      const [r, g, b] = c.getImageData(4, 4, 1, 1).data;
      const bar = document.getElementById("bar");
      bar.style.background = `rgb(${r},${g},${b})`;
      bar.style.color = r * 0.3 + g * 0.6 + b * 0.1 > 140 ? "#111" : "#fff";
      bar.querySelector("b").textContent = clock;
    }, [`data:image/jpeg;base64,${picture.toString("base64")}`, time]);
    return page.screenshot({ type: "jpeg", quality: 94 });
  };
}

/** Serves a folder of static files, for a built site or pages drawn for the film. */
async function serve(folder) {
  const root = resolve(folder);
  const server = createServer((req, res) => {
    let file = normalize(join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    if (!file.startsWith(root)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) file = join(root, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": mimes[extname(file).slice(1)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

export async function capture(browser, { APP = {}, PLAYS = {}, IMAGES = {} }, dir, only = []) {
  mkdirSync(dir, { recursive: true });
  const index = join(dir, "shots.json");
  const shots = existsSync(index) ? JSON.parse(readFileSync(index, "utf8")) : {};
  // Pictures that exist already (screenshots somebody gave, photos).
  for (const [name, { path, w, h, marks = {} }] of Object.entries(IMAGES)) {
    const file = `${name}${extname(path)}`;
    copyFileSync(path, join(dir, file));
    shots[name] = { file, w, h, marks };
  }
  writeFileSync(index, JSON.stringify(shots, null, 1));
  const plays = Object.entries(PLAYS).filter(([name]) => !only.length || only.includes(name));
  if (!plays.length) return shots;
  const local = APP.serve ? await serve(APP.serve) : null;
  const base = local?.url ?? APP.url;
  const bars = await statusBars(browser);
  try {
    for (const [name, p] of plays) {
      const { width, height, sharp } = DEVICES[p.device];
      const phone = p.device === "phone" && p.statusBar !== false;
      const context = await browser.newContext({
        viewport: { width, height: phone ? height - BAR : height }, deviceScaleFactor: p.sharp ?? sharp, hasTouch: p.device !== "laptop", isMobile: p.device === "phone",
        locale: APP.locale ?? "en-US", ...(APP.timezone ? { timezoneId: APP.timezone } : {}), reducedMotion: "reduce", colorScheme: APP.colorScheme ?? "light", ...(APP.storageState ? { storageState: APP.storageState } : {}),
      });
      if (APP.now) await context.clock.install({ time: new Date(APP.now) });
      const page = await context.newPage();
      const s = new Session(page, dir, shots, p.device, phone ? bars : null);
      if (APP.time) s.time = APP.time;
      try {
        if (APP.before) await APP.before(s, base);
        await page.goto(new URL(p.path ?? "/", base).href);
        await s.wait(p.settle ?? 1200);
        await p.play(s);
      } catch (e) {
        await page.screenshot({ path: join(dir, `failed-${name}.png`) }).catch(() => undefined);
        throw new Error(`"${name}" (see ${join(dir, `failed-${name}.png`)}): ${e.message}`);
      } finally {
        writeFileSync(index, JSON.stringify(shots, null, 1));
        await context.close();
      }
      if (s.errors.length) console.warn(`${name}: the page reported an error, look at its pictures: ${s.errors[0]}`);
      console.log(`${name}: done`);
    }
  } finally {
    local?.close();
  }
  return shots;
}
