import { effect, signal } from "@preact/signals";
import { heroes, opening, type Leg } from "../content";
import { Stage } from "../engine/stage";
import { Home } from "../home/home";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { U } from "../sky/mood";
import { Air, still, type Now } from "../story/air";
import { Flight, LEGS, START } from "../story/flight";
import { AT, number, Opening } from "../story/opening";
import { Way } from "../story/way";
import type { Errand } from "./errand";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { air as winds, heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { touch } from "./touch";

/* Brings everything together: the first balloon, the beginning, the flight, and the palace she comes home to. */
type First = { /** how much breath is in the balloon */ h: number; /** how big it is, and how much higher it hangs so that it never touches the words */ place: { k: number; up: number }; /** how hard somebody blows right now */ b: number; state: "make" | "wait" | "full" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the flight */ straight: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; live(flat?: boolean): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean; who?: string }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, air: Air;
export const way = signal<Way | null>(null);
export const home = signal<Home | null>(null);
/** what is said in the beginning, how many balloons there are, and the sign of the house */
export const said = signal<{ text: string; key: string } | null>(null), count = signal(1), sign = signal(false), flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** white, for a moment */
export const veil = signal<{ on: boolean; s: number }>({ on: false, s: .4 });
/** she waits for the other balloons */
export const late = signal(false);

const breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms)), until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });
const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };
let turning = 0;
/** goes white for a moment and comes back as something else. first: what has to be there by then, for a few seconds at most */
export async function change(between: () => void, out = .3, back = .6, first?: Promise<unknown>) { const me = ++turning; veil.value = { on: true, s: out }; await breath(out * 1000 + 30); if (first) await Promise.race([first, breath(5000)]); if (me !== turning) return; between(); await breath(60); if (me === turning) veil.value = { on: false, s: back }; }

let T = 0, s = 0, start0: Opening, fly: Flight, there = false, rest = 0, by = 0, beat = 0;
const raw = [0, 0], lean = [0, 0];
const SAID = Object.values(opening);
/** the sounds of the beginning: when, which one, how loud, and how the phone trembles */
const CUES: [number, string, number, (number | number[])?][] = [[.02, "yes", 1, [24, 60, 16]], [.5, "leave", .8], [AT.stream - .15, "stream", 1], [AT.cut - .42, "pass", 1, 26], [AT.chalk, "chalk", .8], [AT.build, "build", 1], [AT.bunch, "gather", 1], [AT.tie, "rope", .8], [AT.tight - .2, "tight", 1, [10, 40, 14, 30, 18]], [AT.tear - .55, "crack", .9], [AT.tear, "tear", 1, [60, 30, 90, 30, 50, 40, 30]], [AT.lift + .2, "lift", 1], [AT.white - 1.4, "cloud", .9], [AT.blue + .1, "blue", 1], [AT.title + .1, "sign", 1, [14, 60, 10]]];
/** the sounds of the way */
const ON: Partial<Record<Leg, [number, string, number, (number | number[])?][]>> = {
  door: [[.30, "gust", .5], [.62, "bell", .22]], 
  lift: [[.10, "gust", .6], [.55, "blue", .45]], swing: [[.03, "gust", .7], [.19, "creak", .5], [.32, "creak", .4], [.40, "write", 1], [.50, "write", .8], [.60, "write", .8], [.63, "creak", .5], [.82, "gust", .7]],
  storm: [[.165, "thunder", .8, [40, 40, 90]], [.215, "thunder", .7, 60], [.27, "thunder", .9, [50, 30, 70]], [.30, "pops", .7, [10, 40, 10, 60, 10]], [.355, "thunder", .6, 40], [.45, "hush", .8], [.72, "thunder", .35], [.875, "again", 1, [8, 60, 8, 60, 8, 60, 8]], [.985, "yes", .7]],
  night: [[.02, "gust", .5], [.385, "flame", .8], [.483, "flame", .8], [.581, "flame", .8], [.679, "flame", .8], [.777, "flame", .8], [.92, "birds", .8]], heart: [[.03, "whirl", 1, [10, 50, 14]], [.27, "yes", .8, [20, 90, 14]], [.60, "door", 1, 14], [.70, "blue", .7], [.885, "always", 1, [20, 90, 14]]],
};
/** every photo rustles, and plays its own note */
const past = (): [number, string, number, (number | number[])?][] => heroes.flatMap((_, i) => [[(i + .72) / (heroes.length + .62), "paper", .55], [(i + .80) / (heroes.length + .62), "note", i]] as [number, string, number][]);
const cue = (id: Leg, a: number, b: number) => { for (const [at, n, k, z] of id === "photos" ? past() : ON[id] ?? []) if (a < at && b >= at) { play(n, k); if (z) shake(z); } };

/** one picture: what has to be seen now */
function scene(dt: number): Now | null {
  const F = window.__first, m = mode.value;
  if (m === "first") return start0.wait(F.h, F.b, T, F.place);
  if (m === "open") {
    // the first balloon waits for the others
    const was = s; if (s < .45 || there) { s += dt; if (late.value) late.value = false; } else if (!late.value) late.value = true;
    for (const [at, n, k, z] of CUES) if (was < at && s >= at) { play(n, k); if (z) shake(z); }
    const q = SAID.find((x) => s >= x.at && s < x.at + x.for), key = q ? String(q.at) : ""; if ((said.value?.key ?? "") !== key) said.value = q ? { text: q.text, key } : null;
    const c = number(s); if (c !== count.value) count.value = c; if (s >= AT.title && !sign.value) sign.value = true; if (was < AT.blue && s >= AT.blue) music.level(.55, 2.5);
    if (s >= AT.end) { start0.leave(); way.value!.start(); by = 0; mode.value = "fly"; return fly.at(0, 0, T, dt); } return start0.play(s, T, dt);
  }
  if (m === "fly") {
    const w = way.value!; by = Math.min(1, by + dt * (w.moved.value ? 1 : .16)); w.tick(dt, by < .99 ? 0 : 1); const n = fly.at(w.i, w.p, T, dt); if (fly.count !== count.value) count.value = fly.count; const on = w.i === 0 && w.p < .17; if (sign.value !== on) sign.value = on;
    // far below they still dance
    if (LEGS[w.i].id === "night" && w.p > .03 && w.p < .36) { beat -= dt; if (beat <= 0) { beat += .29; play("dance", .9 * Math.min(1, (w.p - .03) * 14, (.36 - w.p) * 12)); } } else beat = 0;
    if (w.over) { rest += dt; if (rest > 3.4) landed(); } else rest = 0; return n;
  }
  const h = home.value!; if (show) return show(T, dt); const n = h.at(T, dt); if (h.count !== count.value) count.value = h.count; return n;
}
/** how the air sounds: the wind, the rain, birds in the morning, crickets at night */
function weather(n: Now) {
  const m = mode.value, up = m === "first" ? 0 : m === "open" ? Math.max(0, Math.min(1, (s - AT.lift) / 2)) : 1, birds = (n.a === "first" || n.a === "dawn" ? 1 - up : 0) + (n.b === "sunrise" ? .5 * (n.a === "sunrise" ? 1 : n.t) : 0), dark = (n.a === "night" ? 1 - (n.a === n.b ? 0 : n.t) : 0) + (n.b === "night" && n.a !== n.b ? n.t : 0), covers = page.value ? .35 : 1;
  winds({ wind: (.12 + .30 * up * (.6 + .5 * n.wind)) * covers, rain: n.rain * covers, birds: birds * covers, night: dark * .7 * covers });
}
/** a page with a window draws its own picture into it */
export type Show = (t: number, dt: number) => Now;
let show: Show | null = null, shown: (() => void) | undefined;
export function setShow(s: Show | null, end?: () => void) { shown?.(); shown = end; show = s; }
let paleAt = 0; const root = document.documentElement;
/** the colour of the air below, for the mist behind the words */
function tint() { if (T - paleAt < .12 && T > paleAt) return; paleAt = T; const c = U.uLow.value, k = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255); root.style.setProperty("--low", `${k(c.r)} ${k(c.g)} ${k(c.b)}`); root.classList.toggle("pale", c.r * .3 + c.g * .6 + c.b * .1 > .74); }

function begin() { rest = 0; s = 0; count.value = 1; said.value = null; sign.value = false; mode.value = "open"; music.level(.10, 1); }
/** the flight is over, or she wants to go straight home */
export function landed() { if (mode.value === "home" || flying) return; flying = true; void change(() => { flying = false; start0.leave(); said.value = null; sign.value = false; late.value = false; awake(false); save("hm-been", 1); mode.value = "home"; home.value!.enter(T); music.level(.5, 2.5); const j = job; job = null; if (j?.run) setTimeout(j.run, 700); }, 1.0, 1.4, home.value!.sky()); }
let flying = false;
export function skip() { if (mode.value === "home" || mode.value === "first" || flying) return; if (!there) { wantHome = true; late.value = true; return; } hushAll(); landed(); }
let wantHome = false;
/** once more from the beginning */
export function again() { void change(() => { page.value = null; home.value?.leave(); way.value!.jump(0); begin(); s = calm.value ? AT.white : 0; }, .5, .8); }
/** a finger has touched the picture (0 to 1 from the upper left corner): whatever is there answers */
export function poke(x: number, y: number) {
  if (lost.value) return; const X = x * 2 - 1, Y = 1 - y * 2, m = mode.value, r = m === "fly" ? way.value!.tap(X, Y) : m === "home" ? home.value!.tap(X, Y, T) : null; if (!r) return;
  for (const [n, k, w] of r.play ?? []) play(n, k ?? 1, w ?? 0); shake(r.shake ?? 9); if (r.to) go({ id: r.to } as Parameters<typeof go>[0]);
}
/** what still has to be ready before the balloons may come */
let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; music.master(load("hm-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that starts everything also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.03, .1); music.start(); } } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  let ok = !tooHeavy(); if (ok) try { stage = new Stage(canvas); } catch { ok = false; } if (!ok) { flat.value = true; F.tell("", { now: true }); F.live(true); F.away(); mode.value = "home"; const j = job; job = null; j?.run?.(); return; }
  effect(() => awake(mode.value === "open" || mode.value === "fly"));
  stage.resize(innerWidth, innerHeight); const place = stoodAt(), t0 = performance.now(); addEventListener("resize", () => { stage.resize(innerWidth, innerHeight); }); const m = () => mode.value;
  watch(canvas, () => reopen(m() === "first" ? place?.pos ?? null : m() === "open" ? 0 : m() === "fly" ? way.value!.pos : -1)); if (place) F.tell("", { now: true });

  air = new Air(stage); air.lean = lean; await air.first(); start0 = new Opening(air); fly = new Flight(air); const w = new Way(fly); w.cue = cue; way.value = w;
  const paint = (n: Now, dt: number) => { air.time = T; air.apply(n, dt); air.draw(); }; paint(start0.wait(F.h, 0, T), .016); void warm();
  let last = performance.now(), halt = false; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; const dt = Math.min(.06, Math.max(0, ms / 1000)); if (mode.value === "home" && covered.value) return;
    T += dt * (calm.value && mode.value === "home" ? .5 : 1); for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.2)); const n = scene(dt); if (!n) return; air.time = T; air.apply(n, dt); stage.pace(ms); air.draw(); weather(n); tint();
  }; requestAnimationFrame(frame); touch(document.getElementById("ui")!, canvas); F.live(); if (import.meta.env.DEV) { console.log("the first balloon after", Math.round(performance.now() - t0), "ms"); Object.assign(window, { __hm: { stage, air, way: w, fly, home, mode, page, music, calm, quiet, covered, go, poke, skip, landed, again, raw, lean, get s() { return s; }, set s(v: number) { s = v; }, get T() { return T; }, get there() { return there; }, begin, stop: () => (halt = true), run: () => (halt = false), step(n = 1, dt = 1 / 30) { let q: Now | null = null; for (let i = 0; i < n; i++) { T += dt; q = scene(dt); if (q) { air.time = T; air.apply(q, dt); } } tint(); air.draw(); }, at(leg: number, p: number) { start0.leave(); said.value = null; mode.value = "fly"; w.jump(START[leg] + LEGS[leg].len * p); } } }); }

  // everything else gets ready in the order in which it is needed
  void (async () => {
    await air.start(); await warm(); home.value = new Home(air, fly); there = true; if (import.meta.env.DEV) console.log("all balloons after", Math.round(performance.now() - t0), "ms"); if (wantHome) { wantHome = false; landed(); }
    await fly.load(async () => { await warm(); await breath(mode.value === "open" ? 90 : 40); }); if (import.meta.env.DEV) console.log("the whole way after", Math.round(performance.now() - t0), "ms");
  })().catch((e) => { console.error(e); });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (place) { await until(() => there); F.away(); if (place.pos < 0) landed(); else { await until(() => fly.far > LEGS.findIndex((_, i) => place.pos < START[i] + LEGS[i].len)); start0.leave(); mode.value = "fly"; w.jump(place.pos); by = 1; } return; }
  await F.begun; if (F.straight || calm.value) { F.away(); await until(() => there); landed(); return; } F.away(); begin();
}
/** the chip gets to know everything before it has to draw it */
async function warm() { try { await (stage.gl as unknown as { compileAsync(s: unknown, c: unknown): Promise<unknown> }).compileAsync(air.scene, air.cam); } catch { /* then it happens while it is drawn */ } }
export { still };
