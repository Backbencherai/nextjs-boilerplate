import { signal } from "@preact/signals";
import { type Texture, Vector3 } from "three";
import { R, ROOMS } from "../app/rooms";
import { calm, page } from "../app/state";
import { tex } from "../engine/tex";
import { random } from "../lib/random";
import { load as kept, save } from "../lib/store";
import { drops as fits, round } from "../photos";
import type { Air } from "../story/air";
import type { Film } from "../story/film";
import type { Answer } from "../story/finger";
import { between, Look } from "../story/look";
import { clamp, ease, mix, smooth } from "../story/track";
import { Dew, ground, type Life } from "../world/dew";
import { ball, Drop, hanging } from "../world/drop";
import type { Hour } from "../world/garden";

/* The leaf she comes home to. It hangs in the garden at her own hour. Eight large drops lie on it, each with something in it,
   and at its tip a drop grows that falls every full minute: at the same moment on every phone in the world. */
export type When = "night" | "dawn" | "rise" | "day" | "gold" | "lights";
export const WHENS: [When, string][] = [["dawn", "First light"], ["rise", "Morning"], ["day", "Noon"], ["gold", "Golden hour"], ["lights", "Evening"], ["night", "Night"]];
/** she may stop the clock */
export const chosen = signal<When | null>(kept<When | null>("dew-hour", null)); chosen.subscribe((v) => save("dew-hour", v));
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
export const whenIs = (h = clock()): When => (h < 4.7 || h >= 21.7 ? "night" : h < 6.4 ? "dawn" : h < 10.2 ? "rise" : h < 16.2 ? "day" : h < 18.8 ? "gold" : "lights");
/** seconds until the next full minute, and how far this one is */
export const minute = () => { const q = (Date.now() % 60000) / 1000; return { left: 60 - q, q }; };

const V = new Vector3(), W = new Vector3();
/** these look better as whole pictures */
const SHY = new Set(["038", "039", "046", "049", "044", "043", "048", "056", "057", "hands"]);
/** a drop that has just been born: it grows, overshoots a little and settles */
const born = (t: number) => (t <= 0 ? 0 : t > 2.4 ? 1 : 1 - Math.exp(-t * 4.6) * Math.cos(t * 9.5));
export class Home {
  readonly told = signal<{ text: string; key: number } | null>(null); /** how much of the screen is taken: above, below, left, right (px) */ free = [128, 12, 0, 0]; /** where the drops are on the screen: middle and radius in px. The last one hangs at the tip */ readonly marks: number[][] = [...ROOMS, 0].map(() => [0, 0, 0]);
  private l = new Look(); private a = new Look(); private b = new Look(); private last = new Look(); private drops: Drop[] = []; private tip!: Drop; private dew!: Dew; private under!: Dew; private photos: Texture[] = []; private since = -99; private soft = false; private hit = ROOMS.map(() => -9); private tipHit = -9; private poked = -9; private over = -1; private turn = 0; private fell = -1;
  private into = { i: -1, from: -9, back: -9 }; private hour: Hour = "leaf-rise"; private was: Hour = "leaf-rise"; private changed = -99; private news = 0;
  constructor(readonly air: Air, readonly film: Film) {}

  async load() {
    const { garden, scene } = this.air, { leaf } = this.film, list = fits().filter((id) => !SHY.has(id)).slice(0, 12);
    this.under = new Dew(garden, leaf); this.dew = new Dew(garden, leaf); this.scatter(); const life = (x: number, y: number, r: number): Life => ({ x0: x, y0: y, r0: r, t0: 0, x1: x, y1: y, r1: r, t1: 2, word: false }); this.under.fill(ROOMS.map((r) => life(r.at[0], r.at[1], R * .97)), () => [-1, 1]); this.under.u.uNight.value = this.dew.u.uNight.value = 1; this.under.u.uShine.value.set(0, -2, 0); this.dew.u.uShine.value.set(0, -2, 0);
    const [arts, photos] = await Promise.all([Promise.all(ROOMS.map((r) => (r.art ? tex(`/art/in-${r.art}.webp`, { mips: true }) : null))), Promise.all(list.map((id) => tex(`/photos/${id}.webp`, { mips: true, wide: 420 })))]); this.photos = photos; this.ids = list;
    this.drops = ROOMS.map((r, i) => { const d = new Drop(garden), t = arts[i]; d.shape(ball(0, 1, 1.03)); d.u.uBulge.value = .12; if (t) d.pic(t, [.5, .5, .5]); else { d.pic(photos[0], round(list[0])); d.pic(photos[1 % photos.length], round(list[1 % list.length]), true); } void r; return d; });
    this.tip = new Drop(garden); this.held(); for (const m of [this.under.shade, this.dew.shade, this.dew.mesh, this.tip.mesh, ...this.drops.map((d) => d.mesh)]) { m.visible = false; scene.add(m); } this.under.shade.renderOrder = 111;
  }
  private ids: string[] = []; private holds = -1;
  /** every minute another photo hangs at the tip. Which one only depends on the clock, so it is the same on every phone */
  private held(m = Math.floor(Date.now() / 60000)) { const n = this.photos.length; if (!n || m === this.holds) return; this.holds = m; const i = (m * 5) % n; this.tip.pic(this.photos[i], round(this.ids[i])); }
  /** the light of this hour, before she sees it */
  async ready() { await this.air.garden.hour(this.want()).catch(() => {}); }
  private want(): Hour { return `leaf-${chosen.value ?? whenIs()}` as Hour; }
  /** dew between the large ones: the biggest first, the rest in the gaps, and next to a name only the finest */
  private scatter() {
    const rnd = random(23), free = ground(this.film.leaf.rim), out: Life[] = [], CELL = .034, grid = new Map<number, number[][]>(), key = (x: number, y: number) => Math.floor((x + 1) / CELL) * 512 + Math.floor((y + 1) / CELL);
    for (let i = 0; i < 9000 && out.length < 2100; i++) {
      const k = i / 9000, r = .0135 * Math.pow(1 - k, 2.4) * (.75 + rnd() * .5) + .0011, x = (rnd() - .5) * .94, y = rnd() * 1.05 - .06; if (free(x, y) < r * .8 + .004) continue;
      if (ROOMS.some(({ at }) => { const dx = x - at[0], dy = y - at[1], d = Math.hypot(dx, dy); return d < R * 1.03 + r * 1.6 || (r > .0026 && d < R * 1.12 + r) || (r > .0019 && dy > 0 && dy < R + .056 + r && Math.abs(dx) < .108 + r); })) continue;
      let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const q of grid.get(key(x + a * CELL, y + b * CELL)) ?? []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < ((q[2] + r) * 1.06) ** 2) { ok = false; break; } if (!ok) continue;
      const g = key(x, y); (grid.get(g) ?? grid.set(g, []).get(g)!).push([x, y, r]); out.push({ x0: x, y0: y, r0: r, t0: 0, x1: x, y1: y, r1: r, t1: 2, word: false });
    } this.dew.fill(out, () => [-1, 1]);
  }

  /** soft: she comes straight out of the film and stands in front of the leaf already */
  enter(t: number, soft = false) { this.since = t; this.soft = soft && !calm.value; this.into.i = -1; this.fell = Math.floor(Date.now() / 60000); this.hour = this.want(); this.was = this.soft ? "leaf-rise" : this.hour; this.changed = this.soft ? t + .6 : -99; if (this.soft) { const f = this.film, l = f.at(10, 1, 0); this.last.shot.at.copy(l.shot.at); this.last.shot.to.copy(l.shot.to); Object.assign(this.last.shot, { fov: l.shot.fov, shiftX: l.shot.shiftX, shiftY: l.shot.shiftY }); for (const k of ["ev", "sat", "con", "glow", "corners", "focus", "soft", "open", "turnX", "turnY", "disc", "bright", "dim", "sun", "key", "sway", "wind", "birds", "night", "rain", "pond"] as const) this.last[k] = l[k]; } }
  leave() { this.mine(false); }
  private mine(v: boolean) { for (const m of [this.under.shade, this.dew.shade, this.dew.mesh, this.tip.mesh, ...this.drops.map((d) => d.mesh)]) m.visible = v; }
  /** she goes into a drop, and later comes out of it again */
  dive(i: number) { const t = this.air.time; this.into = { i, from: t, back: -9 }; this.hit[i] = t; }
  out() { this.into.back = this.air.time; }
  say(text: string) { this.told.value = { text, key: ++this.news }; const me = this.news; setTimeout(() => { if (this.told.value?.key === me) this.told.value = null; }, 4600); }

  tapTip() { this.tipHit = this.air.time; }
  drag(x: number, y: number) { const i = this.near(x * this.air.stage.cssW, y * this.air.stage.cssH, 1); if (i !== this.over && i >= 0) { if (i < ROOMS.length) this.hit[i] = this.air.time; else this.tipHit = this.air.time; this.touched?.(i); } this.over = i; }
  /** a finger runs over a drop */ touched: ((i: number) => void) | null = null;
  private near(px: number, py: number, by = 1.1) { return this.marks.findIndex(([x, y, r]) => r > 3 && Math.hypot(px - x, py - y) < r * by); }
  tap(x: number, y: number, t: number): Answer | null { const { cssW, cssH } = this.air.stage, i = this.near((x + 1) * .5 * cssW, (1 - y) * .5 * cssH, 1.25); if (i === ROOMS.length) { this.tipHit = t; return { play: [["plink", .9]], shake: 10 }; } if (i >= 0) return null; this.poked = t; this.hit.forEach((_, j) => (this.hit[j] = t + .02 * j)); return { play: [["harp", Math.floor((1 - y) * 6)]], shake: 5 }; }

  /** how this hour looks */
  private light(l: Look, h: Hour) {
    l.a = l.b = h; l.con = 1.22; l.sat = 1.12; l.soft = .5; l.wind = .2;
    if (h === "leaf-night") { l.ev = 1.42; l.dim = .62; l.disc = .115; l.bright = 3.2; l.sat = .96; l.night = 1; l.wind = .12; } else if (h === "leaf-dawn") { l.ev = 1.18; l.disc = .062; l.birds = .3; l.night = .25; } else if (h === "leaf-rise") { l.ev = .92; l.birds = .8; }
    else if (h === "leaf-day") { l.ev = .86; l.birds = .5; } else if (h === "leaf-gold") { l.ev = .90; l.birds = .4; l.sat = 1.10; } else { l.ev = 1.16; l.con = 1.14; l.sat = 1.14; l.night = .7; }
  }
  /** the leaf fills what the words leave free */
  private frame(l: Look) {
    const { cssW: w, cssH: h } = this.air.stage, [top, bottom, left, right] = this.free, W_ = w - left - right, H_ = h - top - bottom, short = h < 470 && w > h, end = short ? .74 : 1.33, U = Math.min(W_ / .955, H_ / (end + .09)), s = l.shot, d = h / (2 * U * Math.tan((s.fov * Math.PI) / 360)), mid = (end - .09) / 2, room = H_ - U * (end + .09), y = top + H_ / 2 - (short ? 0 : room * .12); s.shiftX = ((left + W_ / 2) / w) * 2 - 1; s.shiftY = 1 - (y / h) * 2; s.at.set(0, .5 - mid, d); s.to.set(0, .5 - mid, 0); l.sharp(-.04); l.sway = .07; this.unit = U;
  }
  unit = 400;

  at(t: number, _dt: number): Look {
    const l = this.l.clean(), f = this.film, q = t - this.since, late = this.soft ? 1.5 : .25; f.show("leaf"); this.mine(true);
    // the light changes while she looks, as slowly as light does
    const want = this.want(); if (want !== this.hour && this.air.garden.has(want) && t - this.changed > 2.4) { this.was = this.hour; this.hour = want; this.changed = t; } else if (want !== this.hour) void this.air.garden.hour(want); const turn = ease.both(clamp((t - this.changed) / 2.2));
    this.light(this.b.clean(), this.hour); this.frame(this.b); if (turn < 1) { this.light(this.a.clean(), this.was); this.frame(this.a); between(l, this.a, this.b, turn); l.a = this.was; l.b = this.hour; l.t = turn; } else { this.light(l, this.hour); this.frame(l); }
    if (this.soft && q < 3) { this.frame(this.a); const k = ease.both(clamp(q / 2.4)); this.a.shot.at.copy(this.b.shot.at); between(l, this.last, this.b, k); l.a = this.was; l.b = this.hour; l.t = turn; if (q < 2.4) { // her name lets go and runs down
      f.dew.mesh.visible = f.dew.shade.visible = true; f.dew.u.uNight.value = 1; f.dew.u.uRun.value = q * 1.25; f.dew.u.uSize.value = 1 - smooth(1.3, 2.3, q); } else f.dew.u.uSize.value = 1; }
    const push = t - this.poked, blow = push < 4 ? Math.sin(push * 5) * Math.exp(-push * 1.3) : 0; f.hang(t, 1 + 2 * Math.abs(blow), .012 * blow); f.leaf.own.uMist.value = .42 * smooth(0, 1.2, q - late + .6); this.dew.u.uSize.value = smooth(-.2, 1.1, q - late); this.dew.u.uTouch.value.forEach((v) => (v.z = -9));
    // the eight
    const { uLeaf } = f.leaf.u, n = new Vector3(0, 0, 1).transformDirection(uLeaf.value); this.drops.forEach((d, i) => { const at = ROOMS[i].at, g = born(q - late - .10 * i), s = R * g, u = d.u, h = t - this.hit[i]; f.leaf.on(at[0], at[1], u.uAt.value).addScaledVector(n, s * .52); u.uSize.value = Math.max(.0004, s); const w = h >= 0 && h < 2.4 ? .17 * Math.exp(-h * 2.6) : 0, y = q - late - .10 * i, z = y > 0 && y < 2 ? .10 * Math.exp(-y * 2.4) : 0; u.uShake.value.set(w + z + .006, h < 2.4 ? h * 19 : t * 2.1 + i * 1.7, 0, 0); u.uPic.value.x = smooth(.12, .8, y); u.uPic.value.y = ROOMS[i].art ? .90 : 1.02; d.mesh.visible = g > .01; });
    this.under.u.uSize.value = born(q - late - .25); this.under.shade.visible = q > late;
    // our photos take turns in the first one
    if (this.photos.length > 1) { const every = 4.6, k = q / every, m = Math.floor(k), z = smooth(.80, 1, k - m), d = this.drops[0]; if (m !== this.turn) { this.turn = m; const a = ((m % this.photos.length) + this.photos.length) % this.photos.length, b = (a + 1) % this.photos.length; d.pic(this.photos[a], round(this.ids[a])); d.pic(this.photos[b], round(this.ids[b]), true); } d.u.uPic.value.z = z; }
    this.minute(t, q - late);
    if (this.into.i >= 0) this.go(l, t); return l;
  }
  /** the drop at the tip: a whole minute to grow, and then it lets go */
  private minute(t: number, q: number) {
    const { left, q: gone } = minute(), now = Math.floor(Date.now() / 60000), d = this.tip, u = d.u, fall = gone < .62 && q > 1; if (now !== this.fell) { this.fell = now; if (q > 1 && !page.value) this.falls?.(); } if (!fall) this.held(now);
    // the one that falls is large. Right after it there is only a small one, and that takes its time
    const big = .046 + .072 * Math.pow(gone / 60, .62), heavy = smooth(4, 0, left), size = fall ? .118 : (gone < 2.4 && q > 1 ? .046 * smooth(.5, 2.4, gone) : big) * smooth(0, 1.4, q), long = 1 + .12 * heavy; u.uSize.value = Math.max(.0005, size); d.shape(hanging(fall ? 0 : 1 - .62 * heavy ** 1.5, 1.75 * long, long)); this.film.leaf.on(0, .985, u.uAt.value); u.uAt.value.y -= size * (fall ? 1.42 : 1.3) * long + (fall ? 5.2 * gone * gone : 0); u.uAt.value.z += .004;
    const h = t - this.tipHit; u.uShake.value.set((h < 3 ? .15 * Math.exp(-h * 2.2) : 0) + (gone > .6 && gone < 3 ? .06 * Math.exp(-(gone - .6) * 2) : 0) + .004, h < 3 ? h * 17 : t * 4, 0, 0); u.uPic.value.x = smooth(.050, .072, size); u.uPic.value.y = 1.04; d.mesh.visible = size > .002;
  }
  /** the drop has just let go */ falls: (() => void) | null = null;
  /** through the skin of a drop and into it */
  private go(l: Look, t: number) {
    const { i, from, back } = this.into, D = calm.value ? .01 : .62, k = back > 0 ? 1 - ease.both(clamp((t - back) / .8)) : ease.in(clamp((t - from) / D)); if (back > 0 && k <= 0) { this.into.i = -1; return; } const c = this.drops[i].u.uAt.value, n = this.a.clean(), s = n.shot; Object.assign(n, { ev: l.ev, sat: l.sat, con: l.con, disc: l.disc, bright: l.bright, dim: l.dim, soft: 1.2, wind: l.wind, birds: l.birds, night: l.night }); s.at.set(c.x, c.y, c.z + R * 2.1); s.to.set(c.x, c.y, c.z); s.fov = l.shot.fov; n.focus = R * 2.1 * (1 + 1.6 * k); const { a, b, t: h } = l; this.b.clean(); Object.assign(this.b, l, { shot: { ...l.shot, at: l.shot.at.clone(), to: l.shot.to.clone() } }); between(l, this.b, n, k); l.a = a; l.b = b; l.t = h; l.focus = mix(this.b.focus, R * 1.3, k); l.soft = mix(this.b.soft, 2.2, k); l.glow = .10 + .16 * k; l.sway *= 1 - k;
  }
  /** where everything has ended up on the screen, for the names below the drops. To be asked after the picture has been drawn */
  see() { const { cam, stage } = this.air, { cssW: w, cssH: h } = stage, e = cam.matrixWorld.elements; [...this.drops, this.tip].forEach((d, i) => { V.copy(d.u.uAt.value).project(cam); W.copy(d.u.uAt.value).addScaledVector(V2.set(e[0], e[1], e[2]), d.u.uSize.value).project(cam); const m = this.marks[i]; m[0] = (V.x * .5 + .5) * w; m[1] = (.5 - V.y * .5) * h; m[2] = Math.abs(W.x - V.x) * .5 * w; }); }
}
const V2 = new Vector3();
