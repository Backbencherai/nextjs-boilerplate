import { effect, signal } from "@preact/signals";
import { evening as EVENING, first as FIRST, middle as MIDDLE, second as SECOND } from "../content";
import { Stage, type World } from "../engine/stage";
import { Film, LEGS, TOTAL, warm, type Id } from "../film/film";
import { HOME, HURRY, IN, ORBIT, type Heart } from "../film/heart";
import { peek, type Answer } from "../film/finger";
import { Set, type Name } from "../film/load";
import type { Night } from "../scenes/night";
import { cardAt } from "../scenes/laugh";
import { wallAt } from "../scenes/dance";
import type { Count } from "../scenes/count";
import type { Write } from "../scenes/write";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import type { Errand } from "./errand";
import { pulse } from "../home/pulse";
import type { Gallery } from "../home/gallery";
import type { Golden } from "../home/plate";
import { MAKE } from "../scenes/jewel";
import { smooth } from "../shape/kit";
import { FlatPlate } from "../flat/plate";
import { setHands } from "./touch";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { touch } from "./touch";

/* Brings everything together: the first page, the first beat, the way through the heart, the second beat, and what stays. */
type First = { drawn: boolean; held: boolean; fast: boolean; flat: boolean; grow(k: number): void; open(): void; paper(w: number, R: number, f: number, x: number, y: number, o: number): void; say(t: string): void; made(): void; /** how far it is wound */ h: number; /** how much it swells right now */ b: number; state: "make" | "wait" | "almost" | "yes" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the film */ straight: boolean; ready: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; live(flat?: boolean): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean; who?: string }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, heart: Heart;
export const film = signal<Film | null>(null);
/** the golden frame at home */
export const gallery = signal<Gallery | null>(null);
/** the gold plate for two names */
export const plate = signal<Golden | null>(null);
/** what is said during the two beats */
export const beatSay = signal<{ text: string; key: string; big?: boolean } | null>(null);
/** this device cannot draw all of this: then it is a book with pictures */
export const flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** time stands still, and she may go on */
export const frozen = signal(false);
export const hudOn = signal(false);
/** she has already played with what hangs in the air */
export const played = signal(false);
/** everything is built */
export const settled = signal(false);
/** the clock between the two beats, for everybody who wants to show it */
export let clock = 0;
export const setClock = (v: number) => { clock = v; };

const until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); }), breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms));
const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };

/** what the picture shows at home, set by the pages */
export type Show = (t: number, dt: number) => World | null;
let show: Show | null = null, over: (() => void) | null = null, veil = 1, to = 1, turning = 0;
/** end: puts back what the page has borrowed */
export const setShow = (f: Show | null, end?: () => void) => { over?.(); over = end ?? null; show = f; };
/** goes dark for a moment and comes back as something else */
export async function change(between: () => void, out = .3, back = .5) { if (flat.value) { between(); return; } const me = ++turning; to = 0; speed = 1 / out; if (covered.value) veil = 0; await until(() => veil <= .001 || me !== turning); if (me !== turning) return; between(); to = 1; speed = 1 / back; }
let speed = 3;

let T = 0, tick = 0, s = 0, tick0 = 0, spin0 = 0, hurry = -1, by = 0;
const spinOf = (t: number, sway: number) => (Math.sin(t * .27) * .23 + Math.sin(t * .11 + 1) * .08) * sway;

/** where the mouse is, or how the phone is held compared with a moment ago; and the same, softly */
const raw = [0, 0], lean = [0, 0]; let poked = -99, whirl = 0;
/** while she plays with it, time waits for her */
const patient = () => smooth(.6, 2.0, T - poked);
const line = (list: { at: number; for: number; text: string }[], t: number, big = false) => { const q = list.find((x) => t >= x.at && t < x.at + x.for), key = q ? `${big}${q.at}` : ""; if ((beatSay.value?.key ?? "") !== key) beatSay.value = q ? { text: q.text, key, big } : null; };
/** one picture. Returns what has to be drawn */
function scene(dt: number): World | null {
  const F = window.__first, h = heart, f = film.value!;
  if (mode.value === "first") {
    const hold = F.state === "wait" ? F.h : F.state === "make" || once ? 0 : Math.max(.3, 1 - (rest += dt) * 1.6); if (made < 99) return making(dt, hold);
    tick += dt * (.02 + 1.5 * F.h * F.h); h.wait(T, hold, F.b, tick); return h.j;
  }
  if (mode.value === "burst") {
    const s1 = s; s += dt * (hurry < 0 && s > 2 ? patient() : 1); h.yaw += whirl * dt; whirl *= Math.exp(-dt / .6); clock = Math.min(.012, s * .012); h.burst(s, T, tick0, spin0, hurry); peek(h.j.cam, lean, smooth(1.2, 2.6, s), h.j.light.u.uLens.value.x); line(FIRST, s); if (s1 < 3 && s >= 3) play("still"); if (s1 < 11 && s >= 11) play("still"); if (!frozen.value && s > 1.5) frozen.value = true;
    if (s > ORBIT || (hurry >= 0 && s > hurry + HURRY)) { beatSay.value = null; f.start(); by = hurry >= 0 ? 1 : 0; mode.value = "film"; music.level(.34, 5); } return h.j;
  }
  if (mode.value === "film") { by = Math.min(1, by + dt * (f.moved.value ? 1 : .22)); f.tick(dt, by < .99 ? 0 : 1); clock = f.clock; if (f.over) { rest2 += dt; if (rest2 > 1.25) second(); } else rest2 = 0; return f.view(T); }
  if (mode.value === "last") { const s1 = s; s += dt * (h.night && s > IN[1] - .3 && s < HOME[0] ? patient() : 1); const bpm = 72; tick += dt * .25; h.last(s, T, pulse(s, bpm) * .9, tick0 + s * .25, lean); line(h.night ? SAID : SECOND, s, true); for (const [at, name, k] of h.night ? NIGHTS : LASTS) if (s1 < at && s >= at) play(name, k); const L = 60 / bpm, i = Math.floor(s / L); if (i !== Math.floor(s1 / L) && i > 0 && s < 4.2) { play("beat", .55); shake([20, 90, 14]); } if (s >= h.ends && gallery.value) landed(true); return h.j; }
  return show?.(T, dt) ?? gallery.value?.play(T, dt, calm.value) ?? null;
}
/* the heart puts itself together: seconds since the first piece came flying, or -1 while the drawing is not finished, or 99 */
let made = -1, quick = 1, wound = 0, once = false;
const KNOCKS: [number, string, number][] = [[.05, "fly", .5], [2.95, "lid", .7], [4.2, "gather", .8], [4.92, "lock", .9], [5.0, "pour", .7], [5.3, "wave", .5], [6.62, "ding", .5]];
function making(dt: number, hold: number): World | null {
  const F = window.__first, h = heart; if (made < 0) { if (!F.drawn) return null; made = 0; F.open(); }
  const was = made; quick += ((F.held ? 2.7 : 1) - quick) * Math.min(1, dt * 6); made += dt * (made > MAKE.ready ? 1 : quick); if (made > MAKE.ready) wound += dt * 1.5 * F.h * F.h;
  for (const [at, name, k] of KNOCKS) if (was < at && made >= at) heard(() => play(name, k)); for (const at of h.j.lands) if (was < at && made >= at) heard(() => play("stick", .5)); if (was < MAKE.shut && made >= MAKE.shut) shake([22, 30, 12]); if (was < MAKE.taut && made >= MAKE.taut) shake(18);
  const v = h.make(made, T, hold, F.b, wound); if (!once) { const H = innerHeight, W = innerWidth; F.paper(v.w, v.R, H / 2 / Math.tan((v.fov * Math.PI) / 360), W * .5 * (1 + v.x), H * .5 * (1 - v.y), 1 - Math.min(1, Math.max(0, (made - .10) / .85))); if (was < 2.05 && made >= 2.05) F.say(""); if (was < 3.1 && made >= 3.1) F.say(MIDDLE); if (was < 4.9 && made >= 4.9) F.say(""); if (was < MAKE.ready && made >= MAKE.ready) F.made(); }
  if (made >= MAKE.end) { made = 99; tick = h.tick; } if (once && made > MAKE.ready + .5) { once = false; made = 99; tick = h.tick; rest = 1; begin(); } return h.j;
}
/** the same way without depth: one picture after another */
function pages() { hudOn.value = true; mode.value = "film"; music.level(.34, 4); }
let rest = 0, rest2 = 0, spun = 0; const LASTS: [number, string, number][] = [[1.4, "fly", .7], [4.0, "wires", 1], [8.4, "pour", 1]];
/** with an evening behind the last picture there is one more sentence, and she hears its lamps go on */
const SAID = [...SECOND.slice(0, 3), { ...SECOND[3], for: IN[0] - SECOND[3].at }, EVENING], NIGHTS: typeof LASTS = [...LASTS, [IN[0] + .3, "fly", .8], [IN[0] + 1.1, "mirrors", .8], [HOME[0] + .5, "sigh", .7], [HOME[1] - .1, "lid", .5]]; let tonight: Night | null = null;

/** the first beat */
function begin() { rest = 0; s = 0; hurry = -1; tick0 = tick; spin0 = spinOf(T, .1 + .9 * .7); frozen.value = false; played.value = false; poked = -99; whirl = 0; heart.yaw = 0; beatSay.value = null; hudOn.value = true; mode.value = "burst"; play("dhak"); shake([260, 40, 60, 60, 40, 90, 24, 130, 12]); music.level(.09, 1); }
/** the second one */
function second() { heart.night = calm.value ? null : tonight; s = 0; rest2 = 0; poked = -99; tick0 = heart.j.now.tick; clock = .3; beatSay.value = null; mode.value = "last"; hudOn.value = false; play("dhuk"); shake([180, 50, 120]); music.level(.85, .8); }
/** the film is over, or she wants to go straight to what is behind it */
export function landed(softly = false) { if (mode.value === "home") return; made = 99; once = false; gallery.value?.enter(softly); awake(false); save("dd-been", 1); beatSay.value = null; hudOn.value = false; mode.value = "home"; music.level(.5, 2.5); const j = job; job = null; if (j?.run) setTimeout(j.run, 500); }
export function skip() { if (mode.value === "home" || (mode.value === "first" && !once)) return; hushAll(); void change(() => landed(), .35, 1.1); }
/** once more from the beginning */
export function again() { void change(() => { page.value = null; tick = 0; if (flat.value) { pages(); return; } T = 40 + Math.random() * 60; film.value!.start(); mute(quiet.value); if (calm.value) { begin(); return; } made = 0; quick = 1; wound = 0; once = true; beatSay.value = null; hudOn.value = true; mode.value = "first"; }, .5, .4); }
/** a finger has touched the picture (0 to 1 from the upper left corner): whatever is there answers */
export function poke(x: number, y: number) {
  if (flat.value || lost.value) return; const X = x * 2 - 1, Y = 1 - y * 2, m = mode.value; let r: Answer | null = null;
  if (m === "film") r = film.value!.tap(X, Y); else if (m === "burst" && s > 1.2 && hurry < 0) { r = heart.touch(X, Y); if (r) played.value = true; } else if (m === "last" && heart.night && s > IN[0] + 1.6 && s < HOME[0] + 1) { heart.night.tap(X, Y, T, stage.aspect); r = { play: [["pluck", 1], ["mirrors", .35]] }; }
  if (!r) return; poked = T; for (const [n, k, w] of r.play ?? []) play(n, k, w); shake(9);
}
const TURN = 3.1;
/** she turns the heart that hangs in the air. d in widths of the phone */
export function turn(d: number) { if (s < 1.2 || hurry >= 0 || s > ORBIT - 2.1) return; poked = T; whirl = 0; heart.yaw -= d * TURN; played.value = true; }
export function letGo(v: number) { if (hurry < 0 && s < ORBIT - 2.1) whirl = Math.max(-6, Math.min(6, -v * TURN * .7)); }
/** at home the photo has a heart too */
const kiss = () => { if (page.value || flat.value) return; gallery.value?.beat(); play("beat", .85); play("pluck", .7, .05); shake([20, 90, 14]); };
/** she does not want to wait until the picture has gone around */
export function onward() { if (mode.value === "burst" && s > 1.3 && hurry < 0) hurry = s; }
/** on a page that shows something of its own, the picture is only as bright as this */
export const dim = signal(1);

/* sounds of the way */
const CUES: Partial<Record<Id, [number, string, number?][]>> = {
  into: [[.44, "lid"], [.60, "iris"], [.80, "fly"]], vein: [[.02, "vein"], [.84, "fly", .6]], count: [[.725, "ding"], [.80, "iris"], [.92, "fly"]], laugh: [[.82, "iris"], [.92, "fly"]], lung: [[.06, "breathe"], [.50, "sigh"], [.86, "fly", .6]],
  dance: [[.24, "mirrors"], [.42, "wave"], [.53, "wave"], [.64, "wave"], [.75, "wave"], [.86, "iris"], [.93, "fly"]], write: [[.655, "fold"], [.85, "iris"], [.93, "fly"]], aorta: [[.02, "vein"], [.84, "fly", .6]], back: [[.10, "gather"], [.80, "lock"]],
};
let heardAt = 0;
function cue(id: Id, a: number, b: number) {
  for (const [at, name, k] of CUES[id] ?? []) if (a < at && b >= at) { play(name, k ?? 1); if (name === "iris" || name === "lock") shake(name === "lock" ? [40, 30, 20] : 10); }
  const now = performance.now(), i = LEGS.findIndex((l) => l.id === id), act = film.value!.acts[i];
  if (id === "count") { const n = (act as Count).now.count; if (n > 0 && n < 22000 && now - heardAt > 70) { heardAt = now; play("digit", .8); } if (Math.floor(b * 34) !== Math.floor(a * 34) && b > .06 && b < .9) play("pluck"); }
  else if (id === "laugh") { if (Math.round(cardAt(a)) !== Math.round(cardAt(b))) { play("flip"); shake(7); } }
  else if (id === "write") { if (b > .11 && b < .64 && now - heardAt > 95 && (act as Write).now.pen) { heardAt = now; play("pen", .6 + Math.random() * .6); } }
  else if (id === "dance") { if (Math.floor(wallAt(a)) !== Math.floor(wallAt(b))) shake(8); if (b > .03 && b < .42 && now - heardAt > 480) { heardAt = now; play("stick", .7); } }
}

let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; music.master(load("dd-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.start(); } });
  // the finger that starts everything also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) { music.level(.03, .1); music.start(); } } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  if (tooHeavy() || (import.meta.env.DEV && /[?&]flat\b/.test(location.search))) flat.value = true; else try { const g = canvas.getContext("webgl2", { antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" }); if (!g) throw 0; stage = new Stage(canvas); } catch { flat.value = true; }
  effect(() => awake(mode.value !== "first" && mode.value !== "home"));
  if (flat.value) { document.documentElement.classList.add("flat"); plate.value = new FlatPlate(); if (import.meta.env.DEV) Object.assign(window, { __dd: { mode, page, music, flat, plate, calm, quiet, landed, go, again } }); const p = stoodAt(); if (p) F.tell("", { now: true }); F.live(true); await F.begun; F.away(); if (p ? p.pos < 0 : F.straight) landed(); else pages(); return; }
  F.grow(.45); stage.resize(innerWidth, innerHeight); const place = stoodAt(), f = new Film(stage), set = new Set(stage), t0 = performance.now(); f.cue = cue; f.lean = lean; film.value = f;
  addEventListener("resize", () => { stage.resize(innerWidth, innerHeight); });
  const m = () => mode.value; watch(canvas, () => reopen(m() === "first" ? place?.pos ?? null : m() === "burst" ? 0 : m() === "film" ? f.pos : m() === "last" ? TOTAL - .3 : -1)); if (place) F.tell("", { now: true });
  if (import.meta.env.DEV) Object.assign(window, { __dd: { stage, film: f, mode, page, music, calm, quiet, covered, settled, flat, raw, lean, poke, turn, letGo, change, skip, landed, gallery, plate, go, onward, set, get heart() { return heart; }, clock: () => [T, s, tick], step(dt: number) { T += dt; stage.time.value = T; const w = scene(dt); if (w) stage.draw(w, 1); }, sim(n: number, dt = .04) { for (let i = 0; i < n; i++) { T += dt; stage.time.value = T; scene(dt); } }, stop: () => (halt = true), run: () => (halt = false), begin, second, at(m: string, v: number) { if (m === "film") { beatSay.value = null; mode.value = "film"; f.jump(v); by = 0; } if (m === "burst") { begin(); s = v; } if (m === "last") { second(); s = v; } } } });

  heart = await set.all(); F.grow(.8); f.acts[0] = heart.into; f.acts[LEGS.length - 1] = heart.back; heart.wait(0, 0, 0, 0); await warm(stage, heart.j); heart.wait(0, 0, 0, 0); heart.portrait.group.visible = true; stage.draw(heart.j); if (F.fast || place || F.straight || calm.value) made = 99;
  let last = performance.now(), halt = false; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; const dt = Math.min(.08, Math.max(0, ms / 1000));
    veil += Math.max(-dt * speed, Math.min(dt * speed, to - veil)); if (mode.value === "home" && covered.value) return; T += dt * (calm.value && mode.value === "home" ? .5 : 1); stage.time.value = T; for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.4)); const w = scene(dt); if (!w) return; stage.pace(ms); stage.draw(w, veil * veil * (3 - 2 * veil)); f.tidy();
  }; requestAnimationFrame(frame); touch(document.getElementById("ui")!, canvas); await breath(60); F.live(); if (made > 0) { F.open(); F.made(); } if (import.meta.env.DEV) console.log("alive after", Math.round(performance.now() - t0), "ms");

  // everything else gets ready in the order in which it is needed
  void (async () => {
    const g = await set.gallery(); g.turned = () => { if (mode.value === "home") { play("wave", .5); shake(6); } }; gallery.value = g; plate.value = await set.plate();
    const only = import.meta.env.DEV ? new URLSearchParams(location.search).get("legs")?.split(",").map(Number) : null;
    for (const [i, l] of LEGS.entries()) { if (f.acts[i] || (only && !only.includes(i))) continue; try { const a = await set.acts[l.id as Name](); a.play(0, 0); await breath(); await warm(stage, a); f.acts[i] = a; } catch (e) { console.error(l.id, e); } await breath(60); }
    try { const n = await set.night(); if (n) { await breath(); await warm(stage, heart.j); tonight = n; } } catch (e) { console.error("night", e); }
    settled.value = true; if (import.meta.env.DEV) console.log("all built after", Math.round(performance.now() - t0), "ms");
  })();
  setHands({ drag: (dx, dy) => gallery.value?.drag(dx, dy), drop: (vx, _, far) => { gallery.value?.drop(vx); if (!far) kiss(); }, wheel: (d) => { const g = gallery.value; if (g && Math.abs(d) > .02 && T - spun > .55) { spun = T; g.step(Math.sign(d)); } } });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); gallery.value?.tilt(raw[0], raw[1]); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (place) { await until(() => settled.value); F.away(); F.state = "gone"; if (place.pos < 0) landed(); else { heart.tick = 1; hudOn.value = true; f.jump(place.pos); by = 1; mode.value = "film"; } return; }
  await F.begun; if (F.straight) await until(() => !!gallery.value); F.away(); if (F.straight) landed(); else begin();
}
export { TOTAL };
