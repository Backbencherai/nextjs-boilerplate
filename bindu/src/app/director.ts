import { effect, signal } from "@preact/signals";
import type { Object3D } from "three";
import { glass, type Glass } from "../engine/lens";
import { tiny } from "../engine/light";
import { Stage } from "../engine/stage";
import { us } from "../content";
import { Home } from "../home/home";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Film } from "../story/film";
import type { Words } from "../story/opening";
import { shoot, type View } from "../story/view";
import { Table, art } from "../world/world";
import type { Errand } from "./errand";
import { them } from "./guest";
import * as music from "./music";
import { awake, lost, reopen, stoodAt, tooHeavy, watch, whenAway } from "./phone";
import { air, heard, hushAll, mute, play, sleep, unlock } from "./sound";
import { prepare } from "./paper";
import { calm, go, mode, mouse, page, quiet, shiver } from "./state";
import { touch } from "./touch";

/* Brings everything together: the dot on its sheet of paper, the film in which it looks for its place, and the board at home. */
type First = { state: "make" | "wait" | "gone" | "torn"; touched: boolean; /** she wants to go where a link leads, without the film */ straight: boolean; on: ((what: string, k: number) => void) | null; begun: Promise<void>; time: number; dot: { x: number; z: number; q: number[] }; live(): void; away(): void; tell(line: string, o?: { to?: string; now?: boolean; torn?: boolean }): void };
declare global { interface Window { __first: First } }

export let stage: Stage, table: Table, film: Film;
export const home = signal<Home | null>(null);
/** what is being said, and which of it is written on a dark page */
export const words = signal<(Words & { id: number }) | null>(null), dark = signal(false);
/** which place of the film (-1: the opening), and whether the dot waits to be flicked */
export const place = signal(-1), waiting = signal(false);
export const flat = signal(false);
/** a page covers the whole picture: nothing has to be drawn behind it */
export const covered = signal(false);
/** everything turns into light for a moment */
export const veil = signal<{ on: boolean; s: number }>({ on: false, s: .4 });
/** she waits for something that is not there yet */
export const late = signal(false);

const breath = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms)), until = (f: () => boolean) => new Promise<void>((r) => { const look = () => { if (f()) r(); else requestAnimationFrame(look); }; look(); });
export const shake = (p: number | number[]) => { if (shiver.value && !calm.value) buzz(p); };
let turning = 0;
/** the picture melts into the paper, and somewhere else comes out of it. first: what has to be there by then, for a few seconds at most */
export async function change(between: () => void, out = .35, back = .7, first?: Promise<unknown>) { const me = ++turning; veil.value = { on: true, s: out }; await breath(out * 1000 + 30); if (first) await Promise.race([first, breath(6000)]); if (me !== turning) return; between(); await breath(60); if (me === turning) veil.value = { on: false, s: back }; }

let T = 0, there = false, wantHome = false, flying = false, said = 0;
const raw = [0, 0], lean = [0, 0], g: Glass = glass();
/** how the phone trembles along */
const FEEL: Record<string, number | number[]> = { startle: 8, whole: [18, 60, 26], title: 14, flick: 10, full: 12, big: [6, 40, 12], click: [14, 30, 8], halt: 10, pocket: [10, 40, 16], needle: 6, storey: 16, floor: 9, plop: [12, 60, 6], leap: 12, hold: 6, warm: [8, 90, 10, 90, 14, 90, 20], block: 14, letter: 14, socket: 8, pick: 8, found: [20, 50, 40], stand: 12, wall: [4, 60, 4, 60, 5, 60, 6, 60, 7, 60, 8], dance: 10, home: 8 };
/** everything that can be heard, and a few things that happen together with it */
export function cue(name: string, k = 1, x = 0) {
  if (name === "night") { dark.value = k > .5; } else if (name === "song") { music.begin(.5); return; } else if (name === "rain") music.level(k > .5 ? .05 : .5, 3);
  if (name === "dance") music.level(.62, 1.5); play(name === "key" && music.playing.value ? "tock" : name, k, x); if (FEEL[name]) shake(FEEL[name]);
}

/** one picture: what has to be seen now */
function scene(dt: number): View | null {
  const m = mode.value; if (m === "first") return null;
  if (m === "film") { film.tick(dt); if (place.value !== film.i) place.value = film.i; if (waiting.value !== film.waiting) waiting.value = film.waiting; if (film.over) landed(true); return film.crew.now; }
  return show ? show(T, dt) : home.value!.at(T, dt);
}
/** what stood on the page stands there again (after the camera has taken a picture of something else) */
export let repaint = () => {};
/** takes a picture of something else on the same table, w by h dots. set: puts it there, undo: takes it away again */
export function snap(set: () => View, undo: () => void, w: number, h: number) { const lens = glass(), sees = table.sees; let n = 0; return stage.still(() => { if (n++) { table.sees = sees; undo(); repaint(); return; } const v = set(); table.sees = 6; stage.time.value = T; shoot(stage, table, lens, v); stage.draw(table, lens); }, w, h, "image/jpeg", .96); }
/** a page with a window of its own draws what it likes there. It may use the same table */
export type Show = (t: number, dt: number) => View | null;
let show: Show | null = null, shown: (() => void) | undefined;
export function setShow(f: Show | null, end?: () => void) { shown?.(); shown = end; show = f; if (home.value) home.value.show(!f); }

function begin() { words.value = null; dark.value = false; mode.value = "film"; film.begin(); music.level(.0, .2); }
/** the film is over, or she wants to go straight home */
export function landed(soft = false) {
  if (mode.value === "home" || flying) return; flying = true; const h = home.value!;
  const arrive = () => { flying = false; late.value = false; awake(false); save("bindu-been", 1); film.leave(); words.value = null; dark.value = false; mode.value = "home"; h.enter(T, soft); music.begin(.42); const j = job; job = null; if (j?.run) setTimeout(j.run, soft ? 1800 : 900); };
  void change(arrive, soft ? .6 : .4, 1, h.ready);
}
export function skip() { if (mode.value !== "film" || flying) return; if (!there) { wantHome = true; late.value = true; return; } hushAll(); landed(); }
/** once more from the beginning */
export function again() { void change(() => { page.value = null; home.value?.leave(); film.first(); begin(); }, .5, .8); }
/** to one of the places of the film */
export function visit(k: number) { if (mode.value !== "film" || flying || !film.places[k]?.loaded) return; hushAll(); void change(() => { words.value = null; dark.value = false; film.visit(k); }, .28, .5); }
export function flick() { if (mode.value === "film") film.flick(); }

/** what still has to be done when she arrives */
let job: Errand | null = null;
export async function start(canvas: HTMLCanvasElement, errand: Errand | null = null) {
  job = errand; music.master(load("bindu-loud", 70) / 70); const F = window.__first, host = document.getElementById("yt"); if (host) music.prepare(host); whenAway((gone) => { sleep(gone); music.away(gone); }); mute(quiet.value); quiet.subscribe((q) => { mute(q); if (mode.value !== "first") { if (q) music.stop(); else music.resume(); } });
  // the finger that touches the dot also allows the sound
  let tapped = false; F.on = (what, k) => { if (what === "touch") { unlock(); if (!tapped) { tapped = true; if (!quiet.value) music.prime(); } } else heard(() => play(what, k)); }; if (F.touched) F.on("touch", 1);
  let ok = !tooHeavy() && !(import.meta.env.DEV && location.search.includes("flat")); if (ok) try { stage = new Stage(canvas); } catch { ok = false; } if (!ok) { flat.value = true; if (import.meta.env.DEV) Object.assign(window, { __bd: { go, page, mode, flat, calm, quiet, music } }); void prepare(); F.live(); if (!errand?.now && !F.straight) await F.begun; F.away(); mode.value = "home"; music.begin(.4); const j = job; job = null; j?.run?.(); return; }
  effect(() => awake(mode.value === "film")); const stood = stoodAt(), t0 = performance.now(), told = (n: string) => { if (import.meta.env.DEV) console.log(n, Math.round(performance.now() - t0), "ms"); };
  const room = () => stage.resize(innerWidth, innerHeight); room(); addEventListener("resize", room); watch(canvas, () => { const m = mode.value; reopen(m === "first" ? stood?.pos ?? null : m === "film" ? Math.max(0, film.i) : -1); }); if (stood) F.tell("", { now: true });

  table = new Table(await art()); if (tiny) table.sees = 0; const quick = import.meta.env.DEV && location.search.includes("quick"); if (quick) stage.lock(.15);
  film = new Film(table, stage, (w) => (words.value = w ? { ...w, id: ++said } : null), cue, () => ({ me: us.from, you: us.pet, sign: us.sign }), { far: tiny ? .4 : .58, near: tiny ? .7 : 1 });
  await Promise.all([document.fonts.load("40px Mansalva"), document.fonts.load("400 40px 'Young Serif'"), document.fonts.load("800 40px Baloo", "देव")]).catch(() => {});
  film.first(); if (them.early) { await them.early(); film.first(); } const paint = (v: View) => { stage.time.value = T; shoot(stage, table, g, v, lean); stage.draw(table, g); }; repaint = () => { const v = scene(0); if (v) paint(v); }; T = F.time; paint(film.crew.now); if (!quick) await warm(...all()); told("the world after");
  let last = performance.now(), halt = false, saved = 0; const frame = (now: number) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (halt || document.hidden || lost.value) return; if (mode.value === "first") { T = F.time; return; } if (mode.value === "home" && covered.value) return;
    // behind a page it hardly moves: a few pictures a second are enough there
    const dim = mode.value === "home" && page.value !== null && !show; if (dim && (saved += ms) < 60) return; const dt = Math.min(.06, Math.max(0, (dim ? saved : ms) / 1000)); saved = 0;
    T += dt; for (const k of [0, 1]) lean[k] += ((calm.value ? 0 : raw[k]) - lean[k]) * (1 - Math.exp(-dt * 3.2)); const v = scene(dt); if (!dim) stage.pace(ms, !there); if (!v) return; paint(v); air({ roll: film.p.air < .05 && !film.p.held ? film.p.speed : 0, x: 0 });
  }; requestAnimationFrame(frame); touch(canvas); F.live();
  if (import.meta.env.DEV) Object.assign(window, { __bd: { stage, table, film, home, mode, page, music, calm, quiet, covered, words, dark, go, skip, landed, again, visit, flick, raw, lean, g, get T() { return T; }, set T(v: number) { T = v; }, get there() { return there; }, begin, stop: () => (halt = true), run: () => (halt = false), step(n = 1, dt = 1 / 30) { let v: View | null = null; for (let i = 0; i < n; i++) { T += dt; v = scene(dt); } if (v) paint(v); return v; } } });

  // everything else gets ready in the order in which it is needed
  const pause = async () => { await breath(mode.value === "film" ? 120 : 30); };
  void (async () => { await film.load(pause, quick ? undefined : () => warm(...all())); told("the film after"); const h = new Home(table, stage, film.p); await h.load(pause); home.value = h; await pause(); there = true; void prepare(); stage.fresh(); told("everything after"); if (wantHome) { wantHome = false; landed(); } })().catch((e) => { console.error(e); });
  // the way she holds the phone is the middle, wherever that is: in a chair, or lying in bed
  const aim = (x: number, y: number) => { raw[0] = Math.max(-1, Math.min(1, x)); raw[1] = Math.max(-1, Math.min(1, y)); }; let g0 = NaN, b0 = 0; const lie = (a: number) => (a > 180 ? a - 360 : a < -180 ? a + 360 : a);
  if (mouse) addEventListener("pointermove", (e) => aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true }); else addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null) return; if (Number.isNaN(g0)) { g0 = e.gamma; b0 = e.beta; } const x = lie(e.gamma - g0), y = lie(e.beta - b0); g0 += x * .006; b0 += y * .006; aim(x / 24, y / 24); });
  if (stood) { await until(() => there); F.away(); if (stood.pos < 0) landed(); else { mode.value = "film"; film.visit(stood.pos); } return; }
  await F.begun; if (F.straight || calm.value) { late.value = !there; mode.value = "film"; film.first(); await until(() => there); F.away(); landed(); return; } table.dot.turn.fromArray(F.dot.q as [number, number, number, number]); begin(); F.away();
}
/** the chip gets to know everything before it has to draw it */
export async function warm(...l: Object3D[]) { try { for (const s of l) await (stage.gl as unknown as { compileAsync(s: unknown, c: unknown): Promise<unknown> }).compileAsync(s, table.cam); } catch { /* then it happens while it is drawn */ } }
const all = () => [table.scene, table.sun.casters, table.sun.feet];
