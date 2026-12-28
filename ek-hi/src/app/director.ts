import { effect, signal } from "@preact/signals";
import { chain, type Leg } from "../content";
import { Stage } from "../engine/stage";
import { Home, today } from "../home/home";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { load, save } from "../lib/store";
import { U } from "../sky/mood";
import { Air } from "../story/air";
import { Film, LEGS, OPEN, START, WAVE, type Place, type Tag } from "../story/film";
import { Look } from "../story/look";
import { ahead, hitAt, LAST, OVER, SLAM, Start, type Spot } from "../story/start";
import { Way } from "../story/way";
import type { Errand } from "./errand";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { air as winds, heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { touch } from "./touch";
import { CODES, speak, voiceFor } from "./voice";

/* Brings everything together: the first small tile, what comes of it, the way, and the two tiles she comes home to. */
type First = { /** how far the first tile leans, radians */ push: number; /** where it stands on the page */ place: Spot; state: "make" | "wait" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the film */ straight: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; live(flat?: boolean): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean; who?: string }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, air: Air, film: Film;
export const way = signal<Way | null>(null);
export const home = signal<Home | null>(null);
/** how many times it has been said */
export const count = signal(0), flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** white, for a moment */
export const veil = signal<{ on: boolean; s: number }>({ on: false, s: .4 });
/** she waits for the other tiles */
export const late = signal(false);
/** where the words go, and what is counted at the top */
export const place = signal<Place>("below"), tagN = signal(""), tagU = signal("");
const N = new Intl.NumberFormat("en-US"), sign = (p: Place, t: Tag | null) => { if (place.value !== p) place.value = p; if (t) { const n = N.format(t.n); if (tagN.value !== n) tagN.value = n; } const u = t ? t.unit : ""; if (tagU.value !== u) tagU.value = u; };

const breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms)), until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });
const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };
let turning = 0;
/** goes white for a moment and comes back as something else. first: what has to be there by then, for a few seconds at most */
export async function change(between: () => void, out = .3, back = .6, first?: Promise<unknown>) { const me = ++turning; veil.value = { on: true, s: out }; await breath(out * 1000 + 30); if (first) await Promise.race([first, breath(5000)]); if (me !== turning) return; between(); await breath(60); if (me === turning) veil.value = { on: false, s: back }; }

let T = 0, s = 0, start0: Start, first = new Look(), there = false, rest = 0, by = 0, beat = 0, pushed = 0;
const raw = [0, 0], lean = [0, 0];
type Cue = [number, string, number, (number | number[])?];
/** the sounds of the start: when, which one, how loud, and how the phone trembles */
const CUES: Cue[] = [...chain.words.slice(1).map((_, i): Cue => [hitAt(i + 1), "hit", i + 1, [7, 8, 9, 11, 13, 16, 19, 23, 28, 34, 42, 55][i]]), [LAST + .25, "lean", 1, [8, 120, 10, 90, 14, 60, 20]], [SLAM, "slam", 1, [90, 30, 70, 40, 50, 60, 30]], [OVER + .15, "rain", 1, [6, 40, 6, 40, 6, 40, 6, 40, 6, 40, 6]], [OVER + WAVE[1] - .15, "title", 1, [14, 60, 10]]];
/** the sounds of the way */
const ON: Partial<Record<Leg, Cue[]>> = {
  title: [[.50, "tick", 1], [.905, "hit", 3, 10], [.955, "hit", 5, 14]], road: [[.02, "hit", 6, 16]],
  photos: [.62, 1.62, 2.62, 3.62, 4.62].map((q): Cue => [q / 5, "place", 1, [10, 50, 10]]), name: [[.12, "gust", .7], [.50, "light", 1, [8, 60, 8]], [.86, "gust", .8]],
  garba: [[.17, "flame", .8], [.30, "flame", .5], [.72, "place", 1, [10, 60, 10]]], last: [[.026, "gust", .5], [.425, "place", 1, [12, 50, 12]], [.625, "heart", .8, [30, 110, 20]], [.796, "light", 1]],
  held: [[.05, "gust", .6], [.45, "groan", 1, [10, 90, 14]], [.588, "hold", 1, [70, 40, 30]]],
};
const cue = (id: Leg, a: number, b: number) => { for (const [at, n, k, z] of ON[id] ?? []) if (a < at && b >= at) { play(n, k); if (z) shake(z); } };

/** one picture: what has to be seen now */
function scene(dt: number): Look | null {
  const F = window.__first, m = mode.value, A = air.stage.aspect;
  if (m === "first") { start0.at(0, first.clean(), A, F.push, F.place); return first; }
  if (m === "open") {
    // under the white it waits for the 22,000
    const was = s; if (s < OVER || film.far > 0) { s = was < OVER && film.far === 0 ? Math.min(OVER, s + dt) : s + dt; if (late.value) late.value = false; } else if (!late.value) late.value = true;
    for (const [at, n, k, z] of CUES) if (was < at && s >= at) { play(n, k); if (z) shake(z); } if (was < OVER + .3 && s >= OVER + .3) music.level(.55, 3);
    if (s < OVER || film.far === 0) { start0.at(Math.min(s, OVER), first.clean(), A, pushed, F.place); return first; }
    if (was <= OVER || start0.chain.tiles.some((q) => q.visible)) start0.show(false); const q = s - OVER; if (q < OPEN) return film.open(q, first, A, dt); way.value!.start(); by = 0; mode.value = "fly"; sign("below", null); return film.at(0, 0, dt);
  }
  if (m === "fly") {
    const w = way.value!; by = Math.min(1, by + dt * (w.moved.value ? 1 : .16)); w.tick(dt, by < .99 ? 0 : 1); const l = film.at(w.i, w.p, dt), id = LEGS[w.i].id; sign(film.place, film.tag);
    // they dance while the lamps light up
    if (id === "garba" && w.p > .10 && w.p < .88) { beat -= dt; if (beat <= 0) { beat += .29; play("dance", .85 * Math.min(1, (w.p - .10) * 9, (.88 - w.p) * 9)); } } else beat = 0;
    if (w.over) { rest += dt; if (rest > 2.6) landed(true); } else rest = 0; return l;
  }
  const h = home.value!; if (show) return show(T, dt); const l = h.at(T, dt); if (h.count !== count.value) count.value = h.count; return l;
}
/** how the air sounds */
function weather(l: Look) { const m = mode.value, dark = (l.a === "night" ? 1 - (l.a === l.b ? 0 : l.t) : 0) + (l.b === "night" && l.a !== l.b ? l.t : 0), covers = page.value ? .35 : 1; winds({ wind: (.14 + .34 * Math.min(1, l.air)) * covers, night: dark * covers * (m === "home" ? .6 : .3), rattle: m === "fly" || show || (m === "open" && s > OVER) ? film.rattle : 0 }); }
/** a page with a window draws its own picture into it */
export type Show = (t: number, dt: number) => Look;
let show: Show | null = null, shown: (() => void) | undefined;
export function setShow(f: Show | null, end?: () => void) { shown?.(); shown = end; show = f; if (home.value) { if (f) home.value.leave(); else if (mode.value === "home") home.value.enter(T); } }
let paleAt = 0, white = -1; const root = document.documentElement, over = document.getElementById("wh")!.style;
/** the colour of the salt far away, for the haze behind the words. And white over everything, when there is nothing but light */
function tint(l: Look) { const w = Math.round(Math.max(0, Math.min(1, l.white)) * 250) / 250; if (w !== white) { white = w; over.opacity = String(w); } if (T - paleAt < .12 && T > paleAt) return; paleAt = T; const c = U.uLow.value, k = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255); root.style.setProperty("--low", `${k(c.r)} ${k(c.g)} ${k(c.b)}`); root.classList.toggle("pale", c.r * .3 + c.g * .6 + c.b * .1 > .56); }

function begin(push = 0) { rest = 0; pushed = push; s = ahead(push); start0.show(true); film.hide(); mode.value = "open"; music.level(.10, 1); }
/** the film is over, or she wants to go straight home. soft: she stands there already */
export function landed(soft = false) {
  if (mode.value === "home" || flying) return; const arrive = () => { flying = false; start0.show(false); late.value = false; awake(false); save("eh-been", 1); if (!soft) film.hide(); else film.last?.show(false); mode.value = "home"; home.value!.enter(T, soft); music.level(.5, 2.5); const j = job; job = null; if (j?.run) setTimeout(j.run, soft ? 1600 : 700); };
  if (soft) return arrive(); flying = true; void change(arrive, 1.0, 1.4, home.value!.sky());
}
let flying = false;
export function skip() { if (mode.value === "home" || mode.value === "first" || flying) return; if (!there) { wantHome = true; late.value = true; return; } hushAll(); landed(); }
let wantHome = false;
/** once more from the beginning */
export function again() { void change(() => { page.value = null; home.value?.leave(); way.value!.start(); begin(); if (calm.value) s = OVER; }, .5, .8); }
/** a finger has touched the picture (0 to 1 from the upper left corner): whatever is there answers */
export function poke(x: number, y: number) {
  if (lost.value) return; const X = x * 2 - 1, Y = 1 - y * 2, m = mode.value, r = m === "fly" ? way.value!.tap(X, Y) : m === "home" ? home.value!.tap(X, Y, T) : null; if (!r) return;
  for (const [n, k, w] of r.play ?? []) play(n, k ?? 1, w ?? 0); shake(r.shake ?? 9); if (r.told?.say !== undefined && !quiet.value) { const q = LANGUAGES[r.told.say]; speak(q.text, voiceFor(CODES[q.lang]), { rate: .9 }); } if (r.to) go({ id: r.to } as Parameters<typeof go>[0]);
}
/** what still has to be ready before the film may go on */
let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; music.master(load("eh-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that starts everything also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.03, .1); music.start(); } } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  let ok = !tooHeavy() && !(import.meta.env.DEV && location.search.includes("flat")); if (ok) try { stage = new Stage(canvas); } catch { ok = false; } if (!ok) { flat.value = true; if (import.meta.env.DEV) Object.assign(window, { __eh: { go, page, mode, flat, calm, quiet, music } }); count.value = today(); F.tell("", { now: true }); F.live(true); F.away(); mode.value = "home"; const j = job; job = null; j?.run?.(); return; }
  effect(() => awake(mode.value === "open" || mode.value === "fly"));
  stage.resize(innerWidth, innerHeight); const stood = stoodAt(), t0 = performance.now(); addEventListener("resize", () => { stage.resize(innerWidth, innerHeight); }); const m = () => mode.value;
  watch(canvas, () => reopen(m() === "first" ? stood?.pos ?? null : m() === "open" ? 0 : m() === "fly" ? way.value!.pos : -1)); if (stood) F.tell("", { now: true });

  // the letters have to be there before they are pressed into the tiles
  await Promise.all(["40px Rozha"].map((f) => document.fonts.load(f, "Hi \u090f\u0915"))).catch(() => {}); air = new Air(stage); air.lean = lean; await air.first(); start0 = new Start(chain.words, air); start0.show(true); film = new Film(air); const w = new Way(film); w.cue = cue; w.fell = () => { play("last"); shake([12, 300, 60, 40, 30]); }; way.value = w;
  const quick = import.meta.env.DEV && location.search.includes("quick"), paint = (l: Look) => { air.time = T; air.draw(l); }; start0.at(0, first.clean(), stage.aspect, 0, F.place); if (quick) stage.lock(.1); paint(first); if (!quick) void warm();
  let last = performance.now(), halt = false; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; const dt = Math.min(.06, Math.max(0, ms / 1000)); if (mode.value === "home" && covered.value) return;
    T += dt * (calm.value && mode.value === "home" ? .5 : 1); for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.2)); const l = scene(dt); if (!l) return; stage.pace(ms, !there); paint(l); weather(l); tint(l);
  }; requestAnimationFrame(frame); touch(document.getElementById("ui")!, canvas); F.live(); if (import.meta.env.DEV) { console.log("the first tile after", Math.round(performance.now() - t0), "ms"); Object.assign(window, { __eh: { stage, air, way: w, film, home, mode, page, music, calm, quiet, covered, go, poke, skip, landed, again, raw, lean, start0, get s() { return s; }, set s(v: number) { s = v; }, get T() { return T; }, get there() { return there; }, begin, stop: () => (halt = true), run: () => (halt = false), step(n = 1, dt = 1 / 30) { let l: Look | null = null; for (let i = 0; i < n; i++) { T += dt; l = scene(dt); } if (l) { paint(l); tint(l); } }, at(leg: number, p: number) { start0.show(false); mode.value = "fly"; w.jump(START[leg] + LEGS[leg].len * p); } } }); }

  // everything else gets ready in the order in which it is needed
  const pause = async () => { await warm(); await breath(mode.value === "open" ? 90 : 30); };
  void (async () => {
    if (quick) { await film.some(() => breath(5)); home.value = new Home(air, film.pair!); there = true; return; }
    await film.begin(pause); if (import.meta.env.DEV) console.log("the title after", Math.round(performance.now() - t0), "ms");
    await film.load(pause); await air.hour("dawn"); home.value = new Home(air, film.pair!); await pause(); there = true; stage.fresh(); if (import.meta.env.DEV) console.log("the whole way after", Math.round(performance.now() - t0), "ms"); if (wantHome) { wantHome = false; landed(); }
  })().catch((e) => { console.error(e); });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (stood) { await until(() => there); F.away(); if (stood.pos < 0) landed(); else { start0.show(false); mode.value = "fly"; w.jump(stood.pos); by = 1; } return; }
  await F.begun; if (F.straight || calm.value) { F.away(); late.value = !there; await until(() => there); landed(); return; } F.away(); begin(F.push);
}
/** the chip gets to know everything before it has to draw it */
async function warm() { try { await (stage.gl as unknown as { compileAsync(s: unknown, c: unknown): Promise<unknown> }).compileAsync(air.scene, air.cam); } catch { /* then it happens while it is drawn */ } }
