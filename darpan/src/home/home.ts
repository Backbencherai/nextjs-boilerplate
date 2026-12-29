import { signal } from "@preact/signals";
import { Vector3, type Texture } from "three";
import { WallAct } from "../acts/wall";
import { them } from "../app/guest";
import { calm, page } from "../app/state";
import { main } from "../content";
import { light as small } from "../engine/light";
import { sizeOf, tex } from "../engine/tex";
import { load as kept, save } from "../lib/store";
import { photos } from "../photos";
import type { Eye } from "../story/eye";
import { LEGS, type Film } from "../story/film";
import type { Answer } from "../story/finger";
import { between, Look } from "../story/look";
import { clamp, ease, mix, smooth } from "../story/track";
import { HALL } from "../world/hall";
import { measure, type Plan } from "../world/wall";
import { lightOf, whenIs, type Light, type When } from "./when";

/* The wall she comes home to, in the light of her own hour. Her flame lights the small lamps in the niches one after another. In
   the great arch hang our photos; now and then all the small mirrors turn away, and when they come back it is another one. */
/** she may stop the clock */
export const chosen = signal<When | null>(kept<When | null>("darpan-hour", null)); chosen.subscribe((v) => save("darpan-hour", v));
const FOV = 34, TAN = Math.tan((FOV * Math.PI) / 360), V = new Vector3(), KEYS = ["sky", "sun", "low", "white", "moonlit", "blue", "lamps", "flame", "ev", "pic", "air", "seen", "room", "glow", "sat", "r", "g", "b"] as const;
/** in this order she lights the lamps, one after so many seconds */ export const PATH = [0, 1, 2, 3, 7, 6, 5, 4], STEP = .30;
/** these never hang in the great arch */ const NOT = new Set(["048", "069", "057", "056", "044", "043", "hands"]);
export class Home {
  readonly told = signal<{ text: string; key: number } | null>(null); /** the names are there */ readonly up = signal(false); /** what the page needs above and below (px) */ free = [118, 10];
  /** where the niches are on the screen, and at the end the arch: middle across, foot of the plate, how large (px) */ readonly marks: number[][] = Array.from({ length: 9 }, () => [0, 0, 0]); act!: WallAct; plan!: Plan;
  private l = new Look(); private a = new Look(); private b = new Look(); private last = new Look(); private now: Light = lightOf("night"); private since = -99; private soft = false; private into = { i: -1, from: -9, back: -9 }; private list: string[] = []; private at_ = 0; private have = new Map<string, Texture>(); private turn = -99; private next = 9e9; private swapped = true; private lit = 0; /** how far a page lies in front of it */ private behind = 0;
  /** so many seconds until the first lamp burns */ get first() { return calm.value ? 0 : this.soft ? 2.5 : .55; }
  /** a lamp catches fire */ kindled: ((i: number) => void) | null = null; /** the mirrors turn */ turned: (() => void) | null = null;
  constructor(readonly eye: Eye, readonly film: Film) {}

  async load(warm?: (s: import("three").Scene) => Promise<void>) {
    this.act = new WallAct(this.eye, this.film.hall); const seen = photos.filter((p) => !p.long && p.round && (them.here ? !p.said : !p.r && !NOT.has(p.id))).map((p) => p.id), tall = seen.length ? seen : photos.slice(0, 1).map((p) => p.id), first = tall.includes(main.day) ? main.day : tall[0] ?? main.day; this.list = [first, ...tall.filter((id) => id !== first && id !== main.arch)]; const day = Math.floor(Date.now() / 864e5), rest = this.list.splice(1); this.list.push(...rest.map((_, i) => rest[(i * 5 + day) % rest.length]).filter((id, i, l) => l.indexOf(id) === i)); for (const id of rest) if (!this.list.includes(id)) this.list.push(id);
    const frames = ["058", "061", "016"].filter((id) => photos.some((p) => p.id === id)); await this.act.wall.niches.load(frames.length === 3 ? frames : photos.filter((p) => p.round).slice(0, 3).map((p) => p.id)); this.fit(); await this.pic(first); await warm?.(this.act.scene);
  }
  /** the photo that hangs in the arch */
  get shown() { return this.list[this.at_] ?? main.day; }
  /** this photo, if it is here already */
  has(id: string) { return this.have.get(id) ?? null; }
  private async pic(id: string) { const t = this.have.get(id); if (t) return t; const n = await tex(`/photos/${id}.webp`, { mips: true, sharp: 4, wide: small ? 700 : undefined }); this.have.set(id, n); while (this.have.size > 3) { const [k, old] = [...this.have].find(([k]) => k !== id && k !== this.shown)!; old.dispose(); this.have.delete(k); } return n; }
  private hang(id: string) { const t = this.have.get(id); if (!t) return false; const m = this.film.hall.hall.mirror, { width, height } = sizeOf(t), wide = Math.max(1.97, 2.36 * (width / height)); m.photo(t, wide); m.u.uPic.value.set(0, 1.42, wide, 1); this.film.forget(); return true; }
  /** the wall is as large as the screen */
  private fit() { const s = this.eye.stage, p = measure(s.cssW, s.cssH, this.free[0], this.free[1]); if (p.key !== this.plan?.key) { this.plan = p; this.act.wall.build(p); } }
  /** what the page needs has changed */
  room(top: number, foot: number) { if (Math.abs(top - this.free[0]) > .5 || foot !== this.free[1]) { this.free = [top, foot]; } }
  async ready() { this.fit(); await this.pic(this.shown).catch(() => {}); }

  /** soft: she comes straight out of the film and stands in front of the arch already */
  enter(t: number, soft = false) {
    this.since = t; this.soft = soft && !calm.value; this.into = { i: -1, from: -9, back: -9 }; this.up.value = false; this.lit = 0; this.turn = -99; this.swapped = true; const n = this.act.wall.niches; n.on.fill(0);
    if (this.soft) { const f = this.film.at(LEGS.length - 1, 1, 0); this.at_ = Math.max(0, this.list.indexOf(main.day)); this.copy(this.last, f); this.now = { sky: f.sky, sun: f.sun, low: f.low, white: 0, moonlit: 0, blue: 0, lamps: 0, flame: .3, ev: f.ev, pic: 1, air: 1, seen: f.seen, room: .05, glow: .034, sat: f.sat, r: 0, g: 0, b: 0 }; }
    else { this.now = { ...lightOf(chosen.value ?? whenIs()) }; if (calm.value) n.on.fill(1); if (!this.hang(this.shown)) void this.pic(this.shown).then(() => this.hang(this.shown)); } this.film.hall.hall.mirror.u.uTurn.value.set(0, 1.42, 9, .9); this.next = t + 12;
  }
  private copy(to: Look, l: Look) { between(to, l, l, 0); to.act = l.act; }
  /** she was somewhere else and comes back: the lamps still burn */
  resume(t: number) { this.soft = false; this.since = t - 99; this.up.value = true; this.lit = 8; this.turn = -99; this.swapped = true; this.next = t + 9; this.hang(this.shown); this.film.hall.hall.mirror.u.uTurn.value.set(0, 1.42, 9, .9); }
  /** the photo that she looked at last hangs in the arch */
  async keep(id: string) { const i = this.list.indexOf(id); if (i < 0 || i === this.at_) return; try { await this.pic(id); } catch { return; } this.at_ = i; this.turn = -99; this.swapped = true; this.hang(id); }
  leave() { this.up.value = false; this.eye.carry.rate = 1.9; this.eye.carry.loose = 1; }
  /** she goes into niche i (8: the arch) */ dive(i: number) { this.into = { i, from: this.eye.time, back: -9 }; } out() { this.into.back = this.eye.time; }
  drag(_x: number, _y: number) {}
  tap(_x: number, _y: number, _t: number): Answer | null { return { play: [["ting", .5]], shake: 6 }; }
  say(text: string) { const key = Date.now(); this.told.value = { text, key }; setTimeout(() => { if (this.told.value?.key === key) this.told.value = null; }, 4200); }

  /** the whole wall */
  private wide(l: Look) { const p = this.plan, h = p.high - p.low, z = h / 2 / TAN, y = (p.high + p.low) / 2; l.act = this.act; l.shot.fov = FOV; l.shot.near = .2; l.eye(0, y, z).on(0, y, 0).sharp(); l.soft = .22; l.deep = z - .34; l.sway = .30; l.corners = .20; l.glow = .085; l.sat = 1.08; l.con = 1.05; l.size = .82; l.hall = .55; return l; }
  /** right in front of one thing: niche i, or the arch */
  private close(l: Look, i: number, fov = FOV) { const A = this.eye.aspect, T = Math.tan((fov * Math.PI) / 360); this.wide(l); l.shot.fov = fov; const c = this.plan.cells[i], h = c ? Math.max(1.10 * c.s, (.80 * c.s) / A) : Math.min(1.55, 1.55 / A), x = c?.x ?? 0, y = c ? c.foot + .47 * c.s : 1.46, z = h / 2 / T; l.shot.near = .03; l.eye(x, y + .02 * h, z).on(x, y, 0).sharp(); l.deep = Math.max(.12, z - .30); l.sway = .10; l.corners = .34; return l; }
  /** the flame waits in the corner, so that it covers nobody's face */ private aside(l: Look) { l.restX = .84; l.restY = -.92; l.follow = .1; this.eye.carry.rate = 7; }
  at(t: number, dt: number): Look {
    this.fit(); const q = t - this.since, l = this.l, eye = this.eye, w = this.act.wall, still = calm.value, H = this.film.hall.hall; this.wide(l.clean());
    // the light goes over into the light of this hour
    const want = lightOf(chosen.value ?? whenIs()), slow = this.soft && q < 2.4 ? 0 : 1 - Math.exp(-dt * (this.soft && q < 6 ? 1.1 : 1.6)); for (const k of KEYS) this.now[k] += (want[k] - this.now[k]) * slow; const g = this.now;
    // from the film: into the photo, and out again on the other side
    let come = 1, wave = 99; const PUSH = 1.05; if (this.soft && q < 3.6) { if (q < PUSH) { const k = ease.both(clamp(q / PUSH)); this.close(this.b.clean(), 8, 50); this.b.act = this.last.act; for (const key of ["ev", "sat", "con", "glow", "corners", "sky", "sun", "low", "drift", "seen", "birds"] as const) this.b[key] = this.last[key]; between(l, this.last, this.b, k); l.act = this.last.act; l.drift = this.last.drift + t * .035; this.lamps(t, -1, still); this.aside(l); return l; } come = ease.both(clamp((q - PUSH) / 2.3)); wave = 1.55 + 7 * clamp((q - PUSH - .25) / 2.2) ** 1.5; this.close(this.a.clean(), 8, 50); this.copy(this.b, l); between(l, this.a, this.b, come); l.act = this.act; }
    else if (!this.soft && q < 3.2 && !still) { wave = .2 + 8 * clamp(q / 2.6) ** 1.6; const k = ease.out(clamp(q / 2.8)); l.shot.at.z *= mix(.86, 1, k); l.sharp(); l.deep = l.shot.at.z - .34; } w.wave(wave, .7, .34);
    this.lamps(t, q - this.first, still);
    l.sky = g.sky; l.sun = g.sun; l.low = this.plan.stacked ? g.low : Math.min(.30, g.low); l.white = g.white; l.moonlit = g.moonlit; l.blue = g.blue; l.light = g.flame; l.ev = g.ev; l.seen = g.seen; l.sat = g.sat; this.act.room[3] = g.room; w.glow = g.glow; const o = this.act.open; o[0] = g.r; o[1] = g.g; o[2] = g.b; l.drift = t * .02 + eye.lean[0] * .5; this.act.sun.u.uAir.value = .75 * g.air; if (!this.soft && q < 1.2 && !still) l.ev *= smooth(0, 1.1, q); const m = H.mirror.u; m.uPic.value.w = g.pic;
    // another photo: every mirror turns away, then all of them come back
    if (t > this.next && this.turn < -9 && page.value === null && !still && this.list.length > 1) { const id = this.list[(this.at_ + 1) % this.list.length]; if (this.have.has(id)) { this.turn = t; this.swapped = false; this.turned?.(); } else { this.next = t + 1; void this.pic(id); } }
    if (this.turn > -9) { const e = t - this.turn, away = 1.5, back = 1.9; if (e < away) m.uTurn.value.set(.1, 1.30, mix(3.4, -.75, ease.both(clamp(e / away))), .9); else { if (!this.swapped) { this.swapped = true; this.at_ = (this.at_ + 1) % this.list.length; this.hang(this.shown); m.uPic.value.w = g.pic; } m.uTurn.value.set(-.1, 1.55, mix(-.75, 3.4, ease.both(clamp((e - away) / back))), .9); if (e > away + back) { this.turn = -99; this.next = t + 11; m.uTurn.value.z = 9; } } }
    // into a niche and out again
    const io = this.into; if (io.i >= 0) { const out = io.back > 0, k = out ? 1 - ease.both(clamp((t - io.back) / (still ? .01 : .75))) : ease.both(clamp((t - io.from) / (still ? .01 : .62))); if (out && k <= 0) io.i = -1; else { this.close(this.a.clean(), io.i); for (const key of ["ev", "sat", "seen", "sky", "sun", "low", "white", "moonlit", "blue", "drift", "light"] as const) this.a[key] = l[key]; this.a.ev *= .80; this.a.light *= .60; if (io.i === 8) this.aside(this.a); else { this.a.restX = l.restX; this.a.restY = l.restY; } this.copy(this.b, l); between(l, this.b, this.a, k); l.act = this.act; } }
    // a page is open: behind it the niche is still there, only dark and far out of focus
    this.behind += ((page.value ? 1 : 0) - this.behind) * (still ? 1 : 1 - Math.exp(-dt * 6)); const b = this.behind; if (b > .004) { l.ev *= 1 - .52 * b; l.focus *= 1 - .72 * b; l.soft = mix(l.soft, 2.4, b); l.burn *= 1 - b; l.light *= 1 - .35 * b; l.glow = mix(l.glow, .12, b); }
    return l;
  }
  /** her flame goes from niche to niche. q: seconds since it began */
  private lamps(t: number, q: number, still: boolean) {
    const n = this.act.wall.niches, c = this.eye.carry, p = this.plan, s = this.eye.stage, end = PATH.length * STEP, put = (x: number, y: number) => { this.l.restX = (x * p.scale) / (s.cssW / 2); this.l.restY = 1 - (2 * (p.high - y) * p.scale) / s.cssH; };
    if (still) { this.lit = 8; n.on.fill(this.now.lamps); } else for (let i = 0; i < 8; i++) { const e = q - (i + .6) * STEP, j = PATH[i]; if (e > 0 && this.lit === i) { this.lit = i + 1; this.kindled?.(i); } n.on[j] = e <= 0 ? 0 : mix(1, this.now.lamps, smooth(1, 4, e)) * ease.out(clamp(e / .5)) * (1 + .7 * Math.sin(Math.PI * clamp(e / .6))); }
    // where it waits: beside the arch, where it covers nothing
    if (!still && q > 0 && q < end) { const k = q / STEP, i = Math.min(7, Math.floor(k)), f = p.cells[PATH[i]], [x, y] = n.flame(PATH[i]); void f; put(x, y + .06); c.rate = 9; this.l.follow = 0; c.loose = .42; } else { c.loose = 1; put(p.stacked ? Math.min(1.20, p.half - .20) : BESIDE_REST, p.stacked ? .52 : .60); c.rate = q >= end && q < end + 2 ? 3 : 1.9; if (q >= end && !this.up.value) this.up.value = true; if (q < 0) this.l.follow = 1; }
    void t;
  }
  /** where everything is on the screen now */
  see() { const p = this.plan, s = this.eye.stage, cam = this.eye.cam; if (!p) return; const put = (m: number[], x: number, y: number, size: number) => { V.set(x, y, 0).project(cam); m[0] = (V.x * .5 + .5) * s.cssW; m[1] = (.5 - V.y * .5) * s.cssH; m[2] = size * p.scale; }; p.cells.forEach((c, i) => put(this.marks[i], c.x, c.foot - .138 * c.s, c.s)); put(this.marks[8], 0, .234, HALL.a * 2); }
}
const BESIDE_REST = 1.325;
