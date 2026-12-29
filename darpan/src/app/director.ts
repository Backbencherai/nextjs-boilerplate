import { effect, signal } from "@preact/signals";
import { Scene } from "three";
import { PASS } from "../acts/endless";
import { FrameAct } from "../acts/frame";
import { row, type Leg } from "../content";
import { Stage } from "../engine/stage";
import { chosen, Home } from "../home/home";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Eye } from "../story/eye";
import { Film, LEGS, START } from "../story/film";
import { Look } from "../story/look";
import { FIRST, HERE, LAMPS, OPEN, Start, TURN, WAVE, WHOLE } from "../story/open";
import { Way } from "../story/way";
import type { Errand } from "./errand";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { air as winds, heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { paint as lacquered } from "../world/lacquer";
import { touch } from "./touch";

/* Brings everything together: the match in the dark, the hall that wakes up, the way through the mirrors, and the wall of
   niches she comes home to. */
type First = { state: "make" | "wait" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the film */ straight: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; /** her flame, in dots of the screen */ flame: { x: number; y: number; size: number; tall: number; lean: number; bow: number; burnt: number }; lit: number; live(): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, eye: Eye, film: Film, /** the photos on their chains */ frames: FrameAct;
export const way = signal<Way | null>(null);
export const home = signal<Home | null>(null);
export const flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** darkness over everything, for a moment */
export const veil = signal<{ on: boolean; s: number }>({ on: false, s: .4 });
/** she waits for something that is not there yet */
export const late = signal(false);
/** seconds since the start; where the words stand */
export const clock = signal(0), place = signal<"below" | "left">("below");

const breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms)), until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });
export const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };
let turning = 0;
/** it gets dark for a moment, and light again somewhere else. first: what has to be there by then, for a few seconds at most */
export async function change(between: () => void, out = .45, back = .9, first?: Promise<unknown>) { const me = ++turning; veil.value = { on: true, s: out }; await breath(out * 1000 + 30); if (first) await Promise.race([first, breath(5000)]); if (me !== turning) return; between(); await breath(60); if (me === turning) veil.value = { on: false, s: back }; }

let T = 0, s = 0, start0: Start, first = new Look(), there = false, rest = 0, by = 0;
const raw = [0, 0], lean = [0, 0];
type Cue = [number, string, number, (number | number[])?];
/** the sounds of the start: when, which one, how loud, and how the phone trembles */
const CUES: Cue[] = [[.2, "dark", 1], [FIRST, "first", 1, 8], [WAVE, "rise", 1, [4, 240, 5, 200, 6, 160, 7, 130, 8, 110, 9, 90, 10]], [LAMPS, "lamps", 1, [6, 300, 6, 300, 7, 300, 8]], [TURN, "turn", 1, [5, 60, 5, 60, 5, 60, 5, 60, 5]], [WHOLE - .55, "whole", 1, [22, 80, 14]], [HERE, "hall", .8]];
/** the sounds of the way */
const ON: Partial<Record<Leg, Cue[]>> = {
  names: [[.015, "swing", 1, 8], [.30, "swing", .8, 6], [.55, "glow", 1, [6, 60, 6, 60, 10]], [.78, "face", 1, [12, 70, 12]]],
  magic: [[.02, "in", .7], [.30, "swing", .8, 6], [.435, "beam", 1, [8, 60, 8]], [.635, "find", 1, [10, 80, 10, 80, 14]]],
  kaleido: [[.02, "in", .7], [.13, "beads", .8, 8], [.20, "star", .7], [.36, "star", 1, 10], [.52, "star", .8, 8], [.70, "face", 1, [12, 70, 12]]],
  garba: [[.02, "in", .7], [.05, "garba", 1, [8, 460, 6, 460, 8, 460, 6]], [.395, "catch", 1, 10], [.565, "catch", .9, 10], [.76, "find", 1, [12, 70, 12]]],
  break: [[.02, "in", .7], [.108, "crack", .78, [40, 30, 20, 30, 12, 40, 8]], [.135, "slow", 1], [.50, "heart", .8, [12, 180, 10]], [.685, "mend", 1, [5, 90, 5, 90, 6, 90, 7, 90, 9]], [.80, "whole", .8, [16, 80, 12]]],
  moon: [[.128, "puff", 1, 14], [.20, "moon", 1], [.70, "answer", .8, [8, 700, 8]]],
  endless: [[.015, "tunnel", 1, [6, 300, 5, 300, 4]], ...Array.from({ length: row.length }, (_, i): Cue => [PASS[0] + ((PASS[1] - PASS[0]) * (i + .62)) / row.length, "pass", i, 6]), [.945, "breath", .8]],
  morning: [[.09, "sun", 1, [5, 200, 6, 200, 7, 200, 9]], [.40, "rise", .5], [.67, "find", .8]],
};
const cue = (id: Leg, a: number, b: number) => { for (const [at, n, k, z] of ON[id] ?? []) if (a < at && b >= at) { play(n, k); if (z) shake(z); } };
/** for listening to it without looking */
export const cues: Record<string, Cue[]> = { start: CUES, ...ON };

/** one picture: what has to be seen now */
function scene(dt: number): Look | null {
  const m = mode.value;
  if (m === "first") { const l = start0.at(0, first), f = window.__first.flame, c = eye.carry; c.x = f.x; c.y = f.y; c.lean = f.lean; c.bow = f.bow; c.tall = f.tall; l.burn = window.__first.lit ? 1 : 0; l.follow = 1; return l; }
  if (m === "open") {
    const was = s; s = Math.min(s + dt, OPEN); for (const [at, n, k, z] of CUES) if (was < at && s >= at) { play(n, k); if (z) shake(z); } if (was < 9 && s >= 9) music.level(.42, 5); if (clock.value !== s) clock.value = s; if (place.value !== "below") place.value = "below";
    if (s < OPEN) return start0.at(s, first); way.value!.start(); by = 0; mode.value = "fly"; return film.at(0, 0, dt);
  }
  if (m === "fly") { const w = way.value!; by = Math.min(1, by + dt * (w.moved.value ? 1 : .30)); w.tick(dt, by < .99 ? 0 : 1); const l = film.at(w.i, w.p, dt); if (place.value !== film.side) place.value = film.side; if (w.over) { rest += dt; if (rest > 1.6) landed(true); } else rest = 0; return l; }
  /* nobody holds the hand mirror here */ if (film.hand) film.hand.group.visible = false;
  return show ? show(T, dt) : home.value!.at(T, dt);
}
/** what stood on the page stands there again (after the camera has taken a picture of something else) */
export let repaint = () => {};
/** how the air sounds */
function weather(l: Look) { const k = page.value ? .4 : 1; winds({ hall: l.hall * k, wind: Math.min(1, Math.abs(l.wind)) * k, birds: l.birds * k, night: l.night * k, water: l.water * k, flame: l.burn * l.flutter * k, speed: eye.carry.speed }); }
/** a page with a window draws its own picture into it */
export type Show = (t: number, dt: number) => Look | null;
let show: Show | null = null, shown: (() => void) | undefined;
export function setShow(f: Show | null, end?: () => void) { shown?.(); shown = end; show = f; if (home.value) { if (f) home.value.leave(); else if (mode.value === "home") home.value.resume(T); } }

function begin() { rest = 0; s = 0; clock.value = 0; mode.value = "open"; film.again(); music.level(.10, 1); }
/** the film is over, or she wants to go straight home. soft: she stands there already */
export function landed(soft = false) {
  if (mode.value === "home" || flying) return; const arrive = () => { flying = false; late.value = false; awake(false); save("darpan-been", 1); mode.value = "home"; home.value!.enter(T, soft); music.level(.5, 2.5); const j = job; job = null; if (j?.run) setTimeout(j.run, soft ? 1600 : 700); };
  if (soft) return arrive(); flying = true; void change(arrive, .5, 1.2, home.value!.ready());
}
let flying = false;
export function skip() { if (mode.value === "home" || mode.value === "first" || flying) return; if (!there) { wantHome = true; late.value = true; return; } hushAll(); landed(); }
let wantHome = false;
/** once more from the beginning */
export function again() { void change(() => { page.value = null; home.value?.leave(); way.value!.start(); begin(); if (calm.value) s = OPEN - .01; }, .6, 1.0); }
/** a finger has touched the picture (0 to 1 from the upper left corner): whatever is there answers */
export function poke(x: number, y: number) {
  if (lost.value) return; const X = x * 2 - 1, Y = 1 - y * 2, m = mode.value, r = m === "fly" ? way.value!.tap(X, Y) : m === "home" ? home.value!.tap(X, Y, T) : m === "open" ? { play: [["ting", .5]] as [string, number][], shake: 6 } : null; if (!r) return; for (const [n, k, w] of (r.play ?? []) as [string, number?, number?][]) play(n, k ?? 1, w ?? 0); shake(r.shake ?? 8); if ("to" in r && r.to) go({ id: r.to } as Parameters<typeof go>[0]);
}
/** what still has to be done when she arrives */
let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; music.master(load("darpan-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that strikes the match also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.03, .1); music.start(); } } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  let ok = !tooHeavy() && !(import.meta.env.DEV && location.search.includes("flat")); if (ok) try { stage = new Stage(canvas); } catch { ok = false; } if (!ok) { flat.value = true; if (import.meta.env.DEV) Object.assign(window, { __dp: { go, page, mode, flat, calm, quiet, music } }); F.tell("", { now: true }); F.live(); F.away(); mode.value = "home"; const j = job; job = null; j?.run?.(); return; }
  effect(() => awake(mode.value === "open" || mode.value === "fly")); const m = () => mode.value, stood = stoodAt(), t0 = performance.now(), said = (n: string) => { if (import.meta.env.DEV) console.log(n, Math.round(performance.now() - t0), "ms"); };
  stage.resize(innerWidth, innerHeight); watch(canvas, () => reopen(m() === "first" ? stood?.pos ?? null : m() === "open" ? 0 : m() === "fly" ? way.value!.pos : -1)); if (stood) F.tell("", { now: true });

  eye = new Eye(stage); eye.lean = lean; const room = () => { stage.resize(innerWidth, innerHeight); eye.carry.screen(innerWidth, innerHeight); }; room(); eye.carry.x = innerWidth / 2; eye.carry.y = innerHeight * .475; addEventListener("resize", room); film = new Film(eye); await film.first(); start0 = new Start(film); const w = new Way(film); w.cue = cue; way.value = w;
  const quick = import.meta.env.DEV && location.search.includes("quick"), paint = (l: Look, dt = 0) => { eye.time = T; eye.draw(l, dt); }; repaint = () => { const l = scene(0); if (l) paint(l); }; if (quick) stage.lock(.1); paint(start0.at(0, first)); if (!quick) await warm(film.hall.scene); said("the hall after");
  let last = performance.now(), halt = false, saved = 0; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; if (mode.value === "home" && covered.value) return;
    // behind a page it hardly moves: a few pictures a second are enough there
    const dim = mode.value === "home" && page.value !== null && !show; if (dim && (saved += ms) < 44) return; const dt = Math.min(.06, Math.max(0, (dim ? saved : ms) / 1000)); saved = 0;
    T += dt * (calm.value && mode.value === "home" ? .5 : 1); for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.2)); const l = scene(dt); if (!dim) stage.pace(ms, !there); if (!l) return; if (mode.value !== "first") eye.carry.tick(dt, l.restX, l.restY, l.follow, mouse); paint(l, dt); weather(l);
  }; requestAnimationFrame(frame); touch(canvas); F.live();
  if (import.meta.env.DEV) Object.assign(window, { __dp: { hue: lacquered, stage, eye, way: w, film, home, hour: chosen, mode, page, music, calm, quiet, covered, go, poke, skip, landed, again, raw, lean, start0, LEGS, START, get s() { return s; }, set s(v: number) { s = v; }, get T() { return T; }, set T(v: number) { T = v; }, get there() { return there; }, begin, stop: () => (halt = true), run: () => (halt = false), step(n = 1, dt = 1 / 30) { let l: Look | null = null; for (let i = 0; i < n; i++) { T += dt; l = scene(dt); if (l && mode.value !== "first") eye.carry.tick(dt, l.restX, l.restY, l.follow, false); } if (l) paint(l, dt); return l; }, at(leg: number, p: number) { mode.value = "fly"; w.jump(START[leg] + LEGS[leg].len * p); } } });

  // everything else gets ready in the order in which it is needed
  const pause = async () => { await breath(mode.value === "open" ? 90 : 30); };
  void (async () => { await film.load(pause, quick ? undefined : warm); home.value = new Home(eye, film); await home.value.load(quick ? undefined : warm); await pause(); frames = new FrameAct(eye, film.hall); there = true; stage.fresh(); said("the whole way after"); if (!quick) { const s = new Scene(); s.add(frames.frame.hook); await warm(s); s.remove(frames.frame.hook); } if (wantHome) { wantHome = false; landed(); } })().catch((e) => { console.error(e); });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (stood) { await until(() => there); F.away(); if (stood.pos < 0) landed(); else { mode.value = "fly"; w.jump(stood.pos); by = 1; } return; }
  await F.begun; if (F.straight || calm.value) { F.away(); late.value = !there; await until(() => there); landed(); return; } F.away(); begin();
}
/** the chip gets to know everything before it has to draw it */
export async function warm(scene: import("three").Scene) { try { await (stage.gl as unknown as { compileAsync(s: unknown, c: unknown): Promise<unknown> }).compileAsync(scene, eye.cam); } catch { /* then it happens while it is drawn */ } }
