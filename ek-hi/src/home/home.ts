import { signal } from "@preact/signals";
import type { Pair } from "../act/pair";
import { feast, MANY, SINCE } from "../content";
import { LANGUAGES } from "../lib/languages";
import type { Name } from "../sky/mood";
import type { Air } from "../story/air";
import { ray, type Answer } from "../story/finger";
import { pairBox } from "../story/film";
import { Look, type Box } from "../story/look";
import { clamp, mix, smooth, track } from "../story/track";
import { COLS, words } from "../act/road";
import { Sparks } from "../world/sparks";
import { Tiles, type Tile } from "../world/tiles";

/* Where she lands: two tiles that hold each other, in a desert that has the same time as she has. */
const HOURS: [number, Name, Name, number][] = [[4.9, "night", "dawn", 1.1], [7.4, "dawn", "day", 1.7], [16.2, "day", "sunset", 1.4], [18.4, "sunset", "dusk", .6], [19.3, "dusk", "night", .9]];
/** which two skies, and how much of the second one, at this hour (0 to 24) */
export function moment(h: number): [Name, Name, number] { let now: Name = "night"; for (const [at, a, b, long] of HOURS) { if (h < at) return [now, now, 0]; if (h < at + long) return [a, b, smooth(at, at + long, h)]; now = b; } return [now, now, 0]; }
/** where the sun stands. In the morning and in the evening it is right between the two of them */
const SUN = track([[4.9, 0, -2], [6, 0, 2.6], [7.4, 0, 6], [9.2, -60, 27], [12, -115, 42], [15, -95, 38], [16.4, -40, 22], [17.6, 0, 6.5], [18.4, 0, 3.2], [19.3, 0, .4], [20.2, 0, -3]]);
/** how high the moon is */
const MOON = (h: number) => 2.2 * (h > 12 ? smooth(19.5, 20.6, h) : 1 - smooth(4.9, 5.9, h));
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
/** how many times it has been said until today */
export const today = () => { const d = new Date(), a = Date.UTC(SINCE[0], SINCE[1] - 1, SINCE[2]), b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return MANY + Math.max(0, Math.round((b - a) / 864e5)); };
/** the last evening of a year, and the first day of the next one */
export const newYear = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 17 ? d.getFullYear() + 1 : d.getMonth() === 0 && d.getDate() === 1 ? d.getFullYear() : 0);
/** the hour she has chosen, or null: her own clock */
export const chosen = signal<number | null>(null);
/** the name of the sky one sees at her hour */
export function moodNow(): Name { const [a, b, k] = moment(chosen.value ?? clock()); return k > .5 ? b : a; }
/** what is taken at the top, at the bottom, on the left and on the right, in pixels */
export type Free4 = [number, number, number, number];
export type Told = { text: string; sub?: string; key: number };
const MOST = 30;
export class Home {
  readonly told = signal<Told | null>(null); /** the sky is so dark up there that words have to be light */ readonly ivory = signal(false); count = MANY; free: Free4 = [84, 250, 0, 0]; private fr: Free4 = [84, 250, 0, 0]; private l = new Look(); private h = clock(); private az = 0; private azV = 0; private el = 0; private held = false; private touched = -99; private t = 0; private hush = 0; private n = 0; private lamp = 1; private fire = 0; private calm = 1;
  private more: Tiles; private list: Tile[] = []; private born = 0; private party = 0; readonly sparks = new Sparks(); /** how dark it is, 0 to 1 */ dark = 0;
  constructor(readonly air: Air, readonly pair: Pair) {
    this.more = new Tiles(MOST, .34 / 4.8, air.grain); this.more.u.uPat.value = words(); this.more.u.uGrid.value.set(COLS, Math.ceil(LANGUAGES.length / COLS)); this.more.u.uHigh.value = 2.2; this.more.visible = false; this.more.fill(0, () => ({ x: 0, z: 0, a: 0, at: 0, u: 0, v: 0 })); air.scene.add(this.more.mesh, this.sparks.mesh); this.sparks.mesh.visible = false;
  }
  /** soft: she has just seen them fall; the light only has to find her hour */
  enter(t: number, soft = false) { this.t = this.touched = t; this.az = 0; this.azV = 0; this.el = 0; this.h = soft ? 6.72 : chosen.value ?? clock(); this.count = today(); this.fr = [...this.free]; this.calm = soft ? 0 : 1; if (soft) { const S = this.air.stage, b = pairBox(S.aspect); this.fr = [b[1] * S.cssH, (1 - b[3]) * S.cssH, b[0] * S.cssW, (1 - b[2]) * S.cssW]; } this.list = []; this.more.fill(0, () => this.list[0]); this.pair.show(true); this.pair.k = 1; this.more.visible = true; }
  leave() { this.told.value = null; this.pair.show(false); this.more.visible = false; this.sparks.mesh.visible = false; }
  hold(on: boolean) { this.held = on; this.touched = this.t; if (on) this.azV = 0; }
  drag(dx: number, dy: number) { const over = Math.max(0, (Math.abs(this.az) - 34) / 12); this.az -= dx * 80 * (Math.sign(-dx) === Math.sign(this.az) ? 1 / (1 + over * over * 9) : 1); this.el = clamp(this.el + dy * 20, 0, 16); this.touched = this.t; }
  fling(v: number) { this.azV = clamp(-v * 40, -80, 80); }
  tell(text: string, sub?: string) { this.told.value = { text, sub, key: ++this.n }; clearTimeout(this.hush); this.hush = window.setTimeout(() => (this.told.value = null), 3200); }
  /** what a finger wakes up */
  tap(x: number, y: number, t: number): Answer | null {
    this.touched = t; const k = this.pair.under(x, y); if (k === 2) { this.lamp = this.lamp ? 0 : 1; return { play: [["flame", 1]], shake: 8 }; }
    if (k >= 0) { this.pair.push(k as 0 | 1, 1); const own = ["I'm leaning on you.", "You're leaning on me."][k]; this.tell(own, "Nobody falls."); return { play: [["knock", 1]], shake: [10, 40, 8] }; }
    const q = ray(this.air.cam, x, y), d = -q.at.y / q.d.y; if (!(d > 0) || d > 26) { if (this.dark > .5) { this.sparks.burst(q.at.clone().addScaledVector(q.d, 34), t); return { play: [["rocket", 1]], shake: 10 }; } return null; }
    // one more: it comes down where the finger was
    const p = q.at.clone().addScaledVector(q.d, d), o = this.pair.here, near = Math.hypot(p.x - o.x, p.z - o.z); if (near < 2.3 && Math.abs(p.z - o.z) < .9) return null; const k2 = (this.born++ * 47 + 13) % LANGUAGES.length, L = LANGUAGES[k2]; if (this.list.length >= MOST) this.list.shift(); this.list.push({ x: p.x, z: p.z, a: -Math.PI / 2 + (((k2 * 7919) % 97) / 97 - .5) * .5, at: 1e9, u: k2 % COLS, v: Math.floor(k2 / COLS), set: t }); this.more.fill(this.list.length, (j) => this.list[j]); this.count++; this.tell(L.text, L.lang); return { play: [["hit", 4, .42], ["drop", 1, .44]], shake: 8 };
  }
  /** the skies of her hour come before all others, so that she never lands in a wrong one */
  sky(h = chosen.value ?? clock()) { const [a, b] = moment(h); return Promise.all([this.air.hour(a), this.air.hour(b)]).catch(() => {}); }
  /** the light of her hour. Time stands still until the next sky is there */
  light(l: Look, dt: number) {
    const A = this.air, goal = chosen.value ?? clock(); let gap = goal - this.h; if (gap > 12) gap -= 24; if (gap < -12) gap += 24; const v = clamp(Math.abs(gap) * 1.7, 1.2, 6.5) * dt, h = (this.h + clamp(gap, -v, v) + 24) % 24, [p, q] = moment(h); if (A.sky.has(p) && A.sky.has(q)) this.h = h; else void this.sky(h); const [a, b, k] = moment(this.h), has = (m: Name): Name => (A.sky.has(m) ? m : "dawn"); l.a = has(a); l.b = has(b); l.t = l.a === l.b ? 0 : k;
    const night = (l.a === "night" ? 1 - l.t : 0) + (l.b === "night" ? (l.a === "night" ? l.t : l.t) : 0); this.dark = clamp((l.a === l.b ? (l.a === "night" ? 1 : l.a === "dusk" ? .7 : 0) : (l.a === "night" ? 1 : l.a === "dusk" ? .7 : 0) * (1 - l.t) + (l.b === "night" ? 1 : l.b === "dusk" ? .7 : 0) * l.t)); const deep = (m: Name) => (m === "dawn" || m === "sunset" ? 0 : 1), iv = deep(l.a) * (1 - l.t) + deep(l.b) * l.t > .5; if (iv !== this.ivory.value) this.ivory.value = iv; const [az, el] = SUN(this.h); if (night > .45) { l.sun = [0, Math.max(-1, MOON(this.h))]; l.moon = smooth(.45, .8, night); } else l.sun = [az, Math.max(.3, el)]; l.sunny = 1 - .38 * this.calm; l.glare = night > .3 || el <= .3 ? 0 : (.42 - .10 * this.calm) * smooth(.3, 1.6, el) * (1 - smooth(8, 15, el)) * (1 - smooth(20, 40, Math.abs(az)));
  }
  /** where they stand on the screen, if so much of it is taken */
  box(free: Free4): Box { const S = this.air.stage, [t, b, l, r] = free, w = S.cssW, h = S.cssH; return [Math.max(.03, l / w), t / h, 1 - Math.max(.03, r / w), 1 - b / h]; }
  at(t: number, dt: number): Look {
    const l = this.l.clean(), P = this.pair, f2 = this.air.ground.u.uFeet2.value; this.t = t; for (const f of f2) f.y = 0; this.light(l, dt);
    this.azV *= Math.exp(-dt / .6); if (!this.held) { this.az += this.azV * dt; const far = Math.max(0, Math.abs(this.az) - 34), idle = smooth(2.5, 7, t - this.touched); this.az -= Math.sign(this.az) * far * (1 - Math.exp(-dt * 4)); this.az += (1.1 * Math.sin(t * .13) - this.az) * (1 - Math.exp(-dt * .5)) * idle; this.el += (0 - this.el) * (1 - Math.exp(-dt * .6)) * idle; }
    const slow = 1 - Math.exp(-dt * 2.2); this.calm += (1 - this.calm) * (1 - Math.exp(-dt * 1.2)); this.free.forEach((q, i) => { this.fr[i] += (q - this.fr[i]) * slow; }); this.fire += ((this.lamp ? .12 + .88 * smooth(.15, .7, this.dark) : 0) - this.fire) * (1 - Math.exp(-dt * 4)); P.k = 1; P.fire = this.fire * (this.dark > .02 || this.lamp ? 1 : 0) * smooth(.0, .3, this.dark + .0); P.at(dt); P.view(l, this.air.stage.aspect, this.box(this.fr), this.az, this.el, 1); l.wet = 1.1; l.air = .5; l.stars = 1; this.more.u.uSet.value = t; this.more.u.uWave.value = -1;
    // the last evening of the year, or a day to celebrate
    const s = this.sparks; s.mesh.visible = this.dark > .35; s.u.uNow.value = t; if (this.dark > .6 && (newYear() || feast.hello) && t > this.party) { this.party = t + .5 + Math.random() * 1.3; const q = ray(this.air.cam, (Math.random() * 2 - 1) * .9, .25 + Math.random() * .65); s.burst(q.at.clone().addScaledVector(q.d, 40 + Math.random() * 20), t + .1 + Math.random() * .3); } void mix; return l;
  }
}
