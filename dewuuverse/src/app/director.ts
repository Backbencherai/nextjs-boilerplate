import { effect, signal } from "@preact/signals";
import type { Data3DTexture } from "three";
import { plot, type Scene } from "../content";
import { clouds3d } from "../engine/noise3d";
import { Stage, type World } from "../engine/stage";
import { Film, hang, warm, type Moving } from "../film/film";
import { Home } from "../places/home";
import { Landing } from "../roof/landing";
import { Roof } from "../roof/roof";
import { Birth } from "../space/birth";
import { Corridor } from "../space/corridor";
import { Dawn } from "../space/dawn";
import { Galaxies } from "../space/galaxies";
import { Hole } from "../space/hole";
import { System } from "../space/system";
import { buzz } from "../lib/haptic";
import { save } from "../lib/store";
import * as music from "./music";
import { awake, lost, remembers, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { heard, hushAll, mute, play, unlock, sleep } from "./sound";
import type { Errand } from "./errand";
import { calm, mode, nav, page, quiet, type Nav } from "./state";
import { follow } from "./ways";
import { touch } from "./touch";
import { sky } from "../places/Flat";

/* Brings everything together: the first page, the universe that is getting ready behind it, the film, and the worlds at the end of it. */
type First = { n: number; loaded: number; ready: boolean; state: "wait" | "fall" | "black" | "over" | "torn"; /** she wants to go where a link leads, without the film */ straight: boolean; begun: Promise<void>; black: Promise<void>; load(p: number, all?: boolean): void; tell(a: string, b: string, o?: { to?: string; now?: boolean; torn?: boolean }): void; on: ((h: number, k: number) => void) | null; touched: boolean; skip(): void; away(): void; /** how far its ring stands above the middle, in halves of the height */ mid?(): number };
declare global { interface Window { __first: First } }

/** something one can stand in: a world of its own instead of the view over all of them */
export interface Place extends World { tick(t: number, dt: number): void; ready?: Promise<unknown>; warm?(): Promise<unknown>; enter?(): void; leave?(): void; /** another page of the same place */ turn?(n: Nav): void }

export const film = signal<Film | null>(null);
export const home = signal<Home | null>(null);
/** this device cannot draw a universe: then it is a book with pictures */
export const flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** the film has been seen (or skipped), everything may be used */
export const settled = signal(false);
export let stage: Stage, noise: Data3DTexture, sys: System, roof: Roof, landing: Landing;
const breath = () => new Promise<void>((r) => setTimeout(r, 24));

let here: Place | null = null, veil = 1, to = 1, speed = 3, turning = 0;
export const standing = signal<Place | null>(null);
/** goes dark for a moment and comes back somewhere else */
export async function change(place: Place | null, o: { out?: number; in?: number; between?: () => void | Promise<unknown> } = {}) {
  const me = ++turning; to = 0; speed = 1 / Math.max(.05, o.out ?? .45); if (covered.value || document.hidden) veil = 0; await until(() => veil <= .001 || me !== turning); if (me !== turning) return false;
  await o.between?.(); if (me !== turning) return false; if (here !== place) { here?.leave?.(); here = place; standing.value = place; place?.enter?.(); } to = 1; speed = 1 / Math.max(.05, o.in ?? .6); return true;
}
const until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });

/** what a link wanted, once the worlds are there */
let job: Errand | null = null; const work = (ms: number) => { const j = job; job = null; if (j?.run) setTimeout(j.run, ms); };
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand;
  const first = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that starts everything also allows the sound
  let tapped = false, fell = 0; const tap = (h: number, k: number) => { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.04, .1); music.start(); } } heard(() => { if (first.state === "wait" && h < .98) play("hold", 1 - h); else if (first.state === "fall") play("fall", 1 - k); else if (fell && performance.now() - fell < 6000) play("bang", .5); }); };
  first.on = tap; if (first.touched) tap(1, 0); void first.begun.then(() => { fell = performance.now(); play("fall", 1); });
  if (tooHeavy()) flat.value = true; else try { const g = canvas.getContext("webgl2", { antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" }); if (!g) throw 0; stage = new Stage(canvas); } catch { flat.value = true; }
  if (flat.value) { sky(); document.documentElement.classList.add("flat"); if (import.meta.env.DEV) Object.assign(window, { __dv: { mode, nav, music, calm, quiet, flat } }); first.load(1, true); await first.black; if (!tapped && first.touched) tap(1, 1); mode.value = "film"; music.level(.5, 3); awake(true); first.away(); if (first.straight) landed(); return; }
  stage.resize(innerWidth, innerHeight); const back = stoodAt();
  // the phone took the picture away for a moment: it is still the same universe, and it goes on where it was
  if (back) { first.tell("That was a lot of stars for one phone.", back.part < 0 ? "Hold once more and we are back." : "Hold once more and we go on from there."); first.n = Math.max(1, first.n - 1); try { localStorage.setItem("dv-visits", String(first.n)); } catch { /* storage is off */ } const no = document.getElementById("no"); if (no && /^Universe No/.test(no.textContent ?? "")) no.textContent = `Universe No. ${first.n.toLocaleString("en-US")}`; }

  const f = new Film(stage, make, hang(plot.hall), (c) => { if (c.sound) play(c.sound, c.k ?? 1); if (c.buzz && !calm.value) buzz(c.buzz); if (c.song !== undefined) music.level(c.song, c.over ?? 2); }); film.value = f;
  addEventListener("resize", () => { stage.resize(innerWidth, innerHeight); if (mode.value === "first" || covered.value) return; if (mode.value === "film") { f.tick(0); f.draw(); } else { (here ?? home.value!)?.tick(stage.time.value, 0); stage.draw(here ?? home.value!, veil); } });
  effect(() => awake(mode.value === "film" && !f.paused.value)); watch(canvas, () => { if (mode.value === "film") reopen(f.i, Math.max(0, f.t - 1.5)); else if (remembers) reopen(-1, 0); });
  let last = performance.now(); const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (mode.value === "first") return stage.idle(ms); if (document.hidden || lost.value) return; const dt = Math.min(.1, ms / 1000);
    if (mode.value === "film") { if (f.paused.value) return; stage.time.value += dt; f.tick(dt); stage.pace(ms); f.draw(); return; }
    veil += Math.max(-dt * speed, Math.min(dt * speed, to - veil)); if (covered.value) return; stage.time.value += dt * (calm.value ? .4 : 1); const w = here ?? home.value; if (!w) return; w.tick(stage.time.value, dt); stage.pace(ms); stage.draw(w, veil * veil * (3 - 2 * veil));
  }; requestAnimationFrame(frame);
  if (import.meta.env.DEV) Object.assign(window, { __dv: { stage, f, home, nav, mode, music, calm, quiet, page, settled, covered, change, skip, turning: () => veil < .999 || to < 1, get sys() { return sys; }, get here() { return here ?? home.value; } } });

  follow(); touch(canvas);
  // everything gets ready in the order in which it is needed
  void (async () => {
    await breath(); await Promise.all(["600 46px Figtree", "600 46px Unbounded"].map((f) => document.fonts.load(f, "\u0101\u1ecb\u044f").catch(() => null))); /* the ring is written in 117 languages */ noise = clouds3d(stage.gl); first.load(.12); const all = ([["dawn", .3], ["galaxies", .42], ["hole", .5], ["hall", .62], ["birth", .84], ["landing", .97], ["away", 1]] as [Scene, number][]).filter(([id]) => plot.roof || id !== "landing"); let waited = false;
    for (const [id, p] of all) { try { await f.prepare(id); } catch (e) { console.error(e); } await breath(); if (id === "hall") setTimeout(() => { waited = true; first.load(1); }, back ? 0 : 9000); first.load(waited ? 1 : p, id === "away"); }
    settled.value = true;
  })();
  await first.black; if (!tapped && first.touched) tap(1, 1); if (!tapped) addEventListener("pointerup", () => tap(1, 1), { once: true });
  if (first.straight || (back && back.part < 0)) { await until(() => f.ok.has("away")); first.away(); toHome(false); return; }
  if (back) { await until(() => f.ok.has(f.parts[back.part].id)); f.go(back.part, back.t); } else f.start();
  mode.value = "film"; f.tick(0); f.draw(); first.away(); f.over.subscribe((o) => { if (o && mode.value === "film") toHome(true); });
}
const make: Record<Scene, () => Moving> = {
  dawn: () => new Dawn(stage, noise), galaxies: () => new Galaxies(stage, noise), hole: () => new Hole(stage, noise), hall: () => new Corridor(stage, noise, hang(plot.hall)),
  birth: () => new Birth(stage, (sys ??= new System(stage, noise))), landing: () => (landing = new Landing(stage, noise, (roof = new Roof(stage, noise)))), away: () => (home.value = new Home(stage, (sys ??= new System(stage, noise)))),
};
/** the same, without a third dimension */
export function landed() { if (mode.value === "home") return; awake(false); settled.value = true; save("dv-been", 1); mode.value = "home"; work(60); }
/** the film is over, or she wants to go straight to the worlds */
export function toHome(arrived: boolean) {
  const h = home.value; music.level(.5, 2); save("dv-been", 1); if (!arrived && h) { hushAll(); h.sys.clock = Math.random() * 60; h.put("earth", "near"); h.thin = false; veil = 0; to = 1; speed = 1.2; h.go(null, "above", calm.value ? .01 : 3.4); } if (h) h.thin = false; mode.value = "home"; work(arrived ? 1500 : 1100);
}
export async function skip() { const f = film.value; if (!f) return; if (f.ok.has("away")) return toHome(false); f.waiting.value = true; await until(() => f.ok.has("away")); f.waiting.value = false; toHome(false); }
export { warm };
