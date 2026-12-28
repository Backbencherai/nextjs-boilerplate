import { Vector3, type Texture } from "three";
import { Carpet } from "../act/carpet";
import { Name } from "../act/name";
import { Pair } from "../act/pair";
import type { Name as Mood } from "../sky/mood";
import type { Air } from "../story/air";
import type { Film } from "../story/film";
import { above, Look, within, type Box } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { Chain, falls, FIRST, GROW, PAST, REACH, way, type Coat } from "../world/chain";
import type { Dyes } from "../world/cloth";
import { face } from "../world/slab";
import type { Free4 } from "./home";

/* Where somebody sets up a desert for somebody else. Whatever they are deciding stands there at once: the two tiles with the
   names, the thirteen with the words, a photo out of 22,000, the two when they have found each other, and the sun that
   writes. */
export type What = "names" | "chain" | "tiles" | "held" | "sun";
export type Wear = { field: string; a: string; b: string; gold: string; sun: string };
export type Suit = { wear: Wear; dyes: Dyes; coats: Coat[] };
const AXIS = 25 * Math.PI / 180, O = new Vector3();
export class Bench {
  free: Free4 = [84, 380, 0, 0]; /** which of the thirteen one is looking at */ tile = 1; /** tells when something can be heard */ told: (what: "fall" | "lies" | "hold" | "light") => void = () => {};
  private now: What = "names"; private T = 0; private l = new Look(); private pair: Pair; private chain?: Chain; private field?: Carpet; private sun?: Name; private words: string[] = []; private names: [string, string]; private k = 0; private c = 1; private pic: Texture | null = null; private next: Texture | null = null; private wave = -1; private lift = 0; private wait = 0; private az = 0; private pull = 0; private flash = 0; private said = false;
  constructor(readonly air: Air, readonly film: Film, a: string, b: string, private suit: Suit) { this.names = [a, b]; const o = film.pair?.here ?? O; this.pair = new Pair(air, o.x, o.z, a, b, suit.wear); this.pair.k = 0; this.pair.show(true); for (const m of ["day", "sunset", "dusk"] as Mood[]) void air.hour(m); }
  get what() { return this.now; }
  set what(w: What) { if (w === this.now) return; const was = this.now; this.now = w; this.T = 0; this.said = false; this.pull = 0; this.flash = 1; for (const f of this.air.ground.u.uFeet2.value) f.y = 0; const two = w === "names" || w === "held"; this.pair.show(two); if (two) this.k = 0; if (this.chain) this.chain.visible = w === "chain"; if (this.field) this.field.visible = w === "tiles"; this.sun?.show(w === "sun"); if (was === "tiles") this.film.rattle = 0; if (w === "tiles") { this.wave = -1; this.wait = .55; this.lift = 0; } this.dress(); }
  /** only what one can see right now is painted; the rest is painted when it is needed */
  private dress() {
    const w = this.now, s = this.suit, z = this.pair.here.z; if (w === "chain") { if (!this.chain) { this.chain = new Chain(this.words, this.air.grain, 400, s.coats); this.chain.add(this.air.scene); } else this.chain.say(this.words, s.coats); }
    if (w === "tiles") { if (!this.field) { this.field = new Carpet(this.air, s.dyes); this.field.tiles.move(0, z); } this.field.dye(s.dyes); this.field.lay(.7, "photo", this.pic, [this.field.half.x || 1.6, this.field.half.y || 2.3]); this.field.tiles.u.uPicBox.value.set(0, -.018, this.field.half.x, this.field.half.y); this.field.visible = true; }
    if (w === "sun") { if (!this.sun) this.sun = new Name(this.air, 0, z, this.names[1], s.wear.sun); else this.sun.say(this.names[1], s.wear.sun); this.sun.show(true); } if (w === "names" || w === "held") this.pair.say(...this.names, s.wear);
  }
  name(a: string, b: string) { if (a === this.names[0] && b === this.names[1]) return; this.names = [a, b]; if (this.now !== "chain" && this.now !== "tiles") this.dress(); }
  wear(s: Suit) { if (s === this.suit) return; this.suit = s; this.dress(); }
  say(words: string[]) { this.words = words; if (this.now === "chain") this.dress(); }
  /** a picture for the 22,000. same: only a word in it has changed, so they stay where they are */
  show(c: HTMLCanvasElement, same: boolean) { const t = face(c); t.premultiplyAlpha = false; if (this.now === "tiles" && this.pic && !same && this.wave > 0) { this.next?.dispose(); this.next = t; this.lift = 1; } else this.put(t); if (!this.next && !same && this.wave <= 0) this.wait = Math.max(this.wait, .3); }
  private put(t: Texture) { const old = this.pic; this.pic = t; if (this.field) this.field.tiles.u.uPic.value = t; old?.dispose(); }
  turn(dx: number, dy: number) { void dy; this.az = clamp(this.az - dx * 60, -32, 32); this.pull = 1; }
  private box(): Box { const S = this.air.stage, [t, b, l, r] = this.free, m = 6; return [(l + m) / S.cssW, (t + m) / S.cssH, 1 - (r + m) / S.cssW, 1 - (b + m) / S.cssH]; }
  at(_t: number, dt: number): Look {
    const l = this.l.clean(), S = this.air.stage, A = this.air, b = this.box(), asp = Math.max(.2, ((b[2] - b[0]) * S.cssW) / Math.max(40, (b[3] - b[1]) * S.cssH)), T = (this.T += dt), has = (m: Mood): Mood => (A.sky.has(m) ? m : "dawn"), feet = A.ground.u.uFeet2.value; for (const f of feet) f.y = 0; this.flash = Math.max(0, this.flash - dt * 2.4); if (!this.pull) this.az += (0 - this.az) * (1 - Math.exp(-dt * 1.4)); this.pull = 0; const idle = 5 * Math.sin(T * .32);
    if (this.now === "names" || this.now === "held") {
      const P = this.pair, held = this.now === "held"; if (held) { const f = clamp((T - .7) / .62); this.k = f * f; if (f >= 1 && !this.said) { this.said = true; this.told("hold"); P.push(0, .8); } } P.k = held ? this.k : 0; P.fire = 0; P.at(dt); P.view(l, S.aspect, b, held ? this.az * .6 : this.az + idle, 0, 1); l.a = l.b = has(held ? "dawn" : "day"); l.sun = held ? [0, 4.3] : [-115, 42]; l.sunny = held ? 1 : .64; l.glare = held ? .36 * this.k : 0; l.wet = 1.1;
    } else if (this.now === "chain") {
      // every tile is as large on the screen as the one before it: it is the world that grows
      this.c += (this.tile - this.c) * (1 - Math.exp(-dt * 5.5)); const c = this.c, s = FIRST * GROW ** c, dir = way(c, AXIS), t = Math.tan(17 * Math.PI / 180), d = Math.max(1 / (2 * t * .60), .52 / (2 * t * asp * .46)), az = dir - (22 + this.az * .8 + idle * .7) * Math.PI / 180, el = 6 * Math.PI / 180, q = dir - PAST, v = l.shot; l.scale = s; v.fov = 34; v.to.set(Math.sin(q) * REACH, .57, -Math.cos(q) * REACH); v.at.set(v.to.x - Math.sin(az) * Math.cos(el) * d, v.to.y + Math.sin(el) * d, v.to.z + Math.cos(az) * Math.cos(el) * d); v.near = .02; within(l, b);
      this.chain?.set(falls(0), s, AXIS, O, A.ground, (i) => (i < 2 ? 1 : smooth(i - 2.05, i - 1.1, c))); l.a = l.b = "dawn"; l.sun = [0, 9.5]; l.sway = .10; l.soft = Math.min(1, 1.25 * (FIRST / s) ** .62) * .6; l.focus = d; l.wet = .95 * smooth(5, 9, c); l.mirror = 1; l.air = c / 12; l.mid.set(v.to.x, .4, v.to.z); l.reach = 2.4; l.wide = 2.6; l.deep = 60;
    } else if (this.now === "tiles" && this.field) {
      const F = this.field, u = F.tiles.u, end = F.last; let run = 0; F.visible = true; if (this.lift > 0) { this.lift -= dt / .5; const k = clamp(this.lift); this.wave = mix(-1, end, k * k * (3 - 2 * k)); if (this.lift <= 0) { this.wave = -1; this.wait = .25; if (this.next) this.put(this.next); this.next = null; } } else if (this.wave < end && u.uPic.value) { if (this.wait > 0) this.wait -= dt; else { if (this.wave < 0) this.told("fall"); this.wave = Math.min(end, Math.max(0, this.wave) + (end / 2.3) * dt); run = 1; if (this.wave >= end) this.told("lies"); } }
      this.film.rattle += (run * .9 - this.film.rattle) * (1 - Math.exp(-dt * 12)); u.uWave.value = this.wave; u.uSet.value = 99; above(l, S.aspect, 0, this.pair.here.z, F.half.x, F.half.y, b, 82, 28, this.az * .4); l.a = l.b = has("day"); l.sun = [-115, 40]; l.soft = 0; l.sway = .1; l.deep = 40;
    } else if (this.sun) {
      const p = .12 + .46 * smooth(.2, 4.6, T); if (p > .46 && !this.said) { this.said = true; this.told("light"); } this.sun.at(p, l, asp); within(l, b); l.a = has("sunset"); l.b = has("dusk"); feet[0].set(0, .8);
    }
    l.white = Math.max(l.white, this.flash * this.flash); return l;
  }
  close() { this.pair.drop(); this.chain?.free(); this.field?.drop(); this.sun?.drop(); this.pic?.dispose(); this.next?.dispose(); this.film.rattle = 0; for (const f of this.air.ground.u.uFeet2.value) f.y = 0; }
}
