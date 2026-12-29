import { effect, signal } from "@preact/signals";
import { visits, type Leg } from "../content";
import { Stage } from "../engine/stage";
import { chosen, Home } from "../home/home";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Air } from "../story/air";
import { Film, LEGS, START, VISIT } from "../story/film";
import type { Side } from "../story/look";
import { Look } from "../story/look";
import { FACE, OPEN, RUN, Start, SUN, SWELL } from "../story/open";
import { Way } from "../story/way";
import { Pane } from "../world/pane";
import type { Errand } from "./errand";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { air as winds, heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { touch } from "./touch";

/* Brings everything together: the misted glass, the night behind it, the way of the drop, and the leaf she comes home to. */
type First = { /** something else than her name, written on the glass: points and the finger. null: her name after all */ write(points: [number, number, number][] | null, r?: number): void; state: "make" | "wait" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the film */ straight: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; live(flat?: boolean): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean; who?: string }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, air: Air, film: Film;
export const way = signal<Way | null>(null);
export const home = signal<Home | null>(null);
export const flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** mist over everything, for a moment */
export const veil = signal<{ on: boolean; s: number }>({ on: false, s: .4 });
/** she waits for something that is not there yet */
export const late = signal(false);
/** where the words go; seconds since the start */
export const place = signal<Side>("below"), clock = signal(0);

const breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms)), until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });
const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };
let turning = 0;
/** mist comes up for a moment and clears as something else. first: what has to be there by then, for a few seconds at most */
export async function change(between: () => void, out = .45, back = .9, first?: Promise<unknown>) { const me = ++turning; veil.value = { on: true, s: out }; await breath(out * 1000 + 30); if (first) await Promise.race([first, breath(5000)]); if (me !== turning) return; between(); await breath(60); if (me === turning) veil.value = { on: false, s: back }; }

let T = 0, s = 0, start0: Start, first = new Look(), there = false, begins = false, rest = 0, by = 0;
const raw = [0, 0], lean = [0, 0];
type Cue = [number, string, number, (number | number[])?];
/** the sounds of the start: when, which one, how loud, and how the phone trembles */
const CUES: Cue[] = [[.1, "night", 1], [3.9, "dew", 1], [10.4, "name", 1, [6, 60, 6, 60, 10]], [RUN, "run", 1, 8], [SWELL, "swell", 1, [4, 90, 6, 90, 8, 90, 12]], [SUN - .9, "sun", 1, [16, 80, 10]], [FACE + .4, "face", 1, [12, 70, 12]]];
/** the sounds of the way */
const ON: Partial<Record<Leg, Cue[]>> = {
  hang: [[.12, "air", .6], [.50, "air", .5]], point: [[.08, "swell", .5], [.52, "heart", .8, [30, 110, 20]], [.90, "let", 1, [18, 40, 8]]], fall: [[.02, "fall", 1], [.40, "in", 1, 12], [.60, "turn", 1, [8, 60, 8]]],
  web: [[.105, "web", 1, [26, 40, 14, 50, 8]]], lotus: [[.10, "roll", 1], [.60, "melt", 1, [14, 40, 22]], [.68, "face", .8]],
  crown: [[.15, "crown", 1, [34, 30, 14]], [.29, "stop", 1], [.62, "gold", 1, [8, 50, 12]], [.90, "splash", .8, 18]], still: [[.37, "calm", 1]], up: [[.05, "up", 1]], ring: [[.03, "bow", .7], [.33, "whole", 1, [10, 60, 10, 60, 16]], [.70, "face", 1, [30, 110, 20]]],
  rain: [[.04, "rainy", 1], [.27, "plink", 1, 8], [.54, "plink", 1, 8], [.75, "plink", 1, 8]], again: [[.10, "dew", .8], [.55, "name", .9], [.70, "sun", .7]],
};
const cue = (id: Leg, a: number, b: number) => { for (const [at, n, k, z] of ON[id] ?? []) if (a < at && b >= at) { play(n, k); if (z) shake(z); } };

/** one picture: what has to be seen now */
function scene(dt: number): Look | null {
  const m = mode.value, A = air.stage.aspect;
  if (m === "first") { return start0.at(0, first, A); }
  if (m === "open") {
    // the morning has to be there before the night may end
    const was = s; s = Math.min(s + dt, begins ? OPEN : 9.9); if (late.value !== (s === was && !begins)) late.value = s === was && !begins; for (const [at, n, k, z] of CUES) if (was < at && s >= at) { play(n, k); if (z) shake(z); } if (was < 8 && s >= 8) music.level(.42, 5); if (clock.value !== s) clock.value = s;
    if (s < OPEN) { const l = start0.at(s, first, A); if (place.value !== film.side) place.value = film.side; return l; } way.value!.start(); by = 0; mode.value = "fly"; return film.at(0, 0, dt);
  }
  if (m === "fly") {
    const w = way.value!; by = Math.min(1, by + dt * (w.moved.value ? 1 : .30)); w.tick(dt, by < .99 ? 0 : 1); const l = film.at(w.i, w.p, dt); if (place.value !== film.side) place.value = film.side; if (w.over) { rest += dt; if (rest > 1.6) landed(true); } else rest = 0; return l;
  }
  return show ? show(T, dt) : home.value!.at(T, dt);
}
/** how the air sounds */
function weather(l: Look) { const k = page.value ? .4 : 1; winds({ wind: l.wind * k, birds: l.birds * k, night: l.night * k, rain: l.rain * k, pond: l.pond * k }); }
/** a page with a window draws its own picture into it */
export type Show = (t: number, dt: number) => Look | null;
let show: Show | null = null, shown: (() => void) | undefined;
let latest: Look | null = null, pane: Pane | null = null, over: ((t: number, dt: number) => boolean) | null = null;
/** the misted window. There is only one, and every room brings its own mist */
export const glass = () => (pane ??= new Pane(stage));
/** something that is drawn over home for a moment. It says itself when it is over */
export const setOver = (f: typeof over) => { over = f; };
export function setShow(f: Show | null, end?: () => void) { shown?.(); shown = end; over = null;
  // what she has just seen stays behind the glass
  if (f && latest && !flat.value) { air.draw(latest); glass().behind(stage.canvas); latest = null; } show = f; if (home.value) { if (f) home.value.leave(); else if (mode.value === "home") home.value.enter(T); } }

function begin() { rest = 0; s = 0; clock.value = 0; mode.value = "open"; film.walk = 0; music.level(.10, 1); }
/** the film is over, or she wants to go straight home. soft: she stands there already */
export function landed(soft = false) {
  if (mode.value === "home" || flying) return; const arrive = () => { flying = false; late.value = false; awake(false); save("dew-been", 1); mode.value = "home"; home.value!.enter(T, soft); music.level(.5, 2.5); const j = job; job = null; if (j?.run) setTimeout(j.run, soft ? 1600 : 700); };
  if (soft) return arrive(); flying = true; void change(arrive, .8, 1.3, home.value!.ready());
}
let flying = false;
export function skip() { if (mode.value === "home" || mode.value === "first" || flying) return; if (!there) { wantHome = true; late.value = true; return; } hushAll(); landed(); }
let wantHome = false;
/** once more from the beginning */
export function again() { void change(() => { page.value = null; home.value?.leave(); way.value!.start(); begin(); if (calm.value) s = OPEN - .01; }, .6, 1.0); }
/** a finger has touched the picture (0 to 1 from the upper left corner): whatever is there answers */
export function poke(x: number, y: number) {
  if (lost.value) return; const X = x * 2 - 1, Y = 1 - y * 2, m = mode.value, r = m === "fly" ? way.value!.tap(X, Y) : m === "home" ? home.value!.tap(X, Y, T) : null; if (!r) return; for (const [n, k, w] of r.play ?? []) play(n, k ?? 1, w ?? 0); shake(r.shake ?? 8); if (r.to) go({ id: r.to } as Parameters<typeof go>[0]);
}
/** what still has to be done when she arrives */
let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; visits.forEach((_, i) => ON.web!.push([VISIT[0] + ((VISIT[1] - VISIT[0]) * i) / visits.length + .012, "look", i, 6])); music.master(load("dew-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that wipes the glass also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.03, .1); music.start(); } } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  let ok = !tooHeavy() && !(import.meta.env.DEV && location.search.includes("flat")); if (ok) try { stage = new Stage(canvas); } catch { ok = false; } if (!ok) { flat.value = true; if (import.meta.env.DEV) Object.assign(window, { __dw: { go, page, mode, flat, calm, quiet, music } }); F.tell("", { now: true }); F.live(true); F.away(); mode.value = "home"; const j = job; job = null; j?.run?.(); return; }
  effect(() => awake(mode.value === "open" || mode.value === "fly")); const m = () => mode.value, stood = stoodAt(), t0 = performance.now(), said = (n: string) => { if (import.meta.env.DEV) console.log(n, Math.round(performance.now() - t0), "ms"); };
  stage.resize(innerWidth, innerHeight); addEventListener("resize", () => stage.resize(innerWidth, innerHeight)); watch(canvas, () => reopen(m() === "first" ? stood?.pos ?? null : m() === "open" ? 0 : m() === "fly" ? way.value!.pos : -1)); if (stood) F.tell("", { now: true });

  air = new Air(stage); air.lean = lean; film = new Film(air); await film.first(); start0 = new Start(film); const w = new Way(film); w.cue = cue; way.value = w;
  const quick = import.meta.env.DEV && location.search.includes("quick"), paint = (l: Look) => { air.time = l.clock || T; air.draw(l); }; if (quick) stage.lock(.1); paint(start0.at(0, first, stage.aspect)); if (!quick) void warm(); said("the night after");
  let last = performance.now(), halt = false; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; const dt = Math.min(.06, Math.max(0, ms / 1000)); if (mode.value === "home" && covered.value) return;
    T += dt * (calm.value && mode.value === "home" ? .5 : 1); for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.2)); const l = scene(dt); stage.pace(ms, !there); air.time = T; if (!l) return; paint(l); latest = mode.value === "home" && !show ? l : null; if (over && !over(T, dt)) over = null; weather(l);
  }; requestAnimationFrame(frame); touch(canvas); F.live(); if (import.meta.env.DEV) { Object.assign(window, { __dw: { stage, air, way: w, film, home, hour: chosen, mode, page, music, calm, quiet, covered, go, poke, skip, landed, again, raw, lean, start0, glass, LEGS, START, get s() { return s; }, set s(v: number) { s = v; }, get T() { return T; }, set T(v: number) { T = v; }, get there() { return there; }, begin, stop: () => (halt = true), run: () => (halt = false), step(n = 1, dt = 1 / 30) { let l: Look | null = null; for (let i = 0; i < n; i++) { T += dt; l = scene(dt); air.time = T; } if (l) { paint(l); latest = mode.value === "home" && !show ? l : null; } return l; }, at(leg: number, p: number) { mode.value = "fly"; w.jump(START[leg] + LEGS[leg].len * p); } } }); }

  // everything else gets ready in the order in which it is needed
  const pause = async () => { await warm(); await breath(mode.value === "open" ? 90 : 30); };
  void (async () => { await film.second(); begins = true; said("the morning after"); await film.load(pause); home.value = new Home(air, film); await home.value.load(); await pause(); there = true; stage.fresh(); said("the whole way after"); if (wantHome) { wantHome = false; landed(); } })().catch((e) => { console.error(e); });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (stood) { await until(() => there); F.away(); if (stood.pos < 0) landed(); else { mode.value = "fly"; w.jump(stood.pos); by = 1; } return; }
  await F.begun; if (F.straight || calm.value) { F.away(); late.value = !there; await until(() => there); landed(); return; } F.away(); begin();
}
/** the chip gets to know everything before it has to draw it */
async function warm() { try { await (stage.gl as unknown as { compileAsync(s: unknown, c: unknown): Promise<unknown> }).compileAsync(air.scene, air.cam); } catch { /* then it happens while it is drawn */ } }
