import { signal } from "@preact/signals";
import { Vector3 } from "three";
import type { Free, Thread } from "../bunch/loose";
import { few, rgb } from "../bunch/colours";
import { feast, MANY, SINCE } from "../content";
import { U, type Name } from "../sky/mood";
import { still, type Air, type Now } from "../story/air";
import { ray, type Answer } from "../story/finger";
import type { Flight } from "../story/flight";
import { clamp, mix, smooth } from "../story/track";

/* Where she lands: the palace under a heart of balloons, in a sky that has the same time as hers. */
const HOURS: [number, Name, Name][] = [[4.7, "night", "sunrise"], [6.9, "sunrise", "day"], [15.9, "day", "sunset"], [18.5, "sunset", "night"]], LONG = 1.25;
/** which two skies, and how much of the second one, at this hour (0 to 24) */
export function moment(h: number): [Name, Name, number] { let now: Name = "night"; for (const [at, a, b] of HOURS) { if (h < at) return [now, now, 0]; if (h < at + LONG) return [a, b, smooth(at, at + LONG, h)]; now = b; } return [now, now, 0]; }
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
/** how many times it has been said until today */
export const today = () => { const d = new Date(), a = Date.UTC(SINCE[0], SINCE[1] - 1, SINCE[2]), b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return MANY + Math.max(0, Math.round((b - a) / 864e5)); };
/** the last evening of a year, and the first day of the next one */
export const newYear = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 17 ? d.getFullYear() + 1 : d.getMonth() === 0 && d.getDate() === 1 ? d.getFullYear() : 0);
const COL = ["#E4173A", "#F7468A", "#FFAA1F", "#FF6B5E", "#FF86B4"], FACE: Partial<Record<Name, number>> = { day: -16, sunset: 34, sunrise: -12, night: -8 };

/** the hour she has chosen, or null: her own clock */
export const chosen = signal<number | null>(null);
/** the name of the sky one sees at her hour */
export function moodNow(): Name { const [a, b, k] = moment(chosen.value ?? clock()); return k > .5 ? b : a; }

/** what is taken at the top, at the bottom, on the left and on the right, in pixels */
export type Free4 = [number, number, number, number];
export class Home {
  readonly hour = chosen; /** a few words back */ readonly told = signal<{ text: string; sub?: string; key: number } | null>(null); count = MANY;
  /** what the page leaves free, in pixels from the top and from the bottom */ free: Free4 = [70, 250, 0, 0]; /** the same while a page with a window is open */ over: Free4 | null = null; private fr: Free4 = [70, 250, 0, 0]; private h = clock(); private az = 0; private azV = 0; private el = 0; private held = false; private touched = -99; private t = 0; private hush = 0; private n = 0; private door = 0; private open = 0; private up: { b: Free; s: Thread; t: number; x: number; z: number; k: number }[] = []; private party = 0; private base = MANY; private lastTap = -99;
  constructor(private air: Air, private fly: Flight) {}
  enter(t: number) { this.t = this.touched = t; this.az = 0; this.azV = .10; this.el = 0; this.h = this.hour.value ?? clock(); this.base = this.count = today(); this.open = this.door = 0; this.fr = [...(this.over ?? this.free)]; }
  leave() { this.up.length = 0; this.air.loose.list.length = this.air.threads.list.length = 0; this.told.value = null; }
  hold(on: boolean) { this.held = on; this.touched = this.t; if (on) this.azV = 0; }
  drag(dx: number, dy: number) { const over = Math.max(0, (Math.abs(this.az) - 62) / 14); this.az -= dx * 105 * (Math.sign(-dx) === Math.sign(this.az) ? 1 / (1 + over * over * 9) : 1); this.el = clamp(this.el + dy * 34, -12, 22); this.touched = this.t; }
  fling(v: number) { this.azV = clamp(-v * 60, -110, 110); }
  tell(text: string, sub?: string) { this.told.value = { text, sub, key: ++this.n }; clearTimeout(this.hush); this.hush = window.setTimeout(() => (this.told.value = null), 3000); }
  /** what a finger wakes up */
  tap(x: number, y: number, t: number): Answer | null {
    const q = ray(this.air.cam, x, y), f = this.fly, r = this.look(f, x, y, q); this.touched = t; if (r) { if (r.told) this.tell(r.told.text, r.told.sub); return r; }
    if (t - this.lastTap < .35) return null; this.lastTap = t; const w = f.say(); this.tell(w.text, w.sub); if (this.dark > .55) { f.light(q, t); return { play: [["rocket", 1]], shake: 10 }; }
    // one more balloon goes up where the finger was
    const D = 15, cols = few(COL).map(rgb), p = q.at.clone().addScaledVector(q.d, D); this.up.push({ b: { x: p.x, y: p.y, z: p.z, r: .01, c: cols[this.n % cols.length], ax: 0, ay: 1, az: 0 }, s: { a: new Vector3(), b: new Vector3(), sag: .01, w: .004, c: [.9, .86, .78] }, t, x: p.x, z: p.z, k: this.n }); if (this.up.length > 14) this.up.shift(); this.base++; return { play: [["inflate", 1]], shake: 8 };
  }
  private look(f: Flight, x: number, y: number, q: ReturnType<typeof ray>): Answer | null {
    if (f.lead(q, "swing", 0, -2.9, 0, .95)) { f.pushV += 1.0; return { play: [["creak", 1]], shake: 12 }; }
    const r = f.tap(x, y, 6, .5); if (!r) return null; if (r.play?.[0][0] === "knock") { const was = this.open; this.open = was ? 0 : 1; return { play: was ? [["door", .7]] : [["door", 1], ["blue", .5, .8]], told: was ? undefined : { text: "Come in. It was always you." }, shake: 14 }; } return r;
  }
  private dark = 0;
  /** the sky of her hour comes before all others, so that she never lands in a wrong one */
  sky(h = this.hour.value ?? clock()) { const [a, b] = moment(h); return Promise.all([this.air.hour(a), this.air.hour(b)]).catch(() => {}); }
  /** the sky at her hour. Time stands still until the next sky is there */
  light(n: Now, dt: number) {
    const A = this.air, goal = this.hour.value ?? clock(); let gap = goal - this.h; if (gap > 12) gap -= 24; if (gap < -12) gap += 24; const h = (this.h + clamp(gap, -9 * dt, 9 * dt) + 24) % 24, [p, q] = moment(h); if (A.sky.has(p) && A.sky.has(q)) this.h = h; else void this.sky(h); const [a, b, k] = moment(this.h), has = (m: Name): Name => (A.sky.has(m) ? m : "day"); n.a = has(a); n.b = has(b); n.t = n.a === n.b ? 0 : k;
    this.dark = n.a === n.b ? (n.a === "night" ? 1 : 0) : (n.a === "night" ? 1 - k : 0) + (n.b === "night" ? k : 0); n.moon = n.lit = this.dark; n.sunny = 1;
  }
  /** the name of the sky one sees at her hour, for pictures of it */
  mood(): Name { const m = moodNow(); return this.air.sky.has(m) ? m : "day"; }
  at(t: number, dt: number): Now {
    const A = this.air, n = still(), f = this.fly, S = A.stage; this.t = t; this.light(n, dt); n.heart = 1; n.wind = .42 + .10 * Math.sin(t * .23);
    // a finger turns her around the palace; afterwards it drifts by itself
    this.azV *= Math.exp(-dt / .7); if (!this.held) this.az += this.azV * dt; const idle = smooth(3, 7, t - this.touched), far = Math.max(0, Math.abs(this.az) - 62); if (!this.held) { this.az -= Math.sign(this.az) * far * (1 - Math.exp(-dt * 4)); this.az += (13 * Math.sin(t * .09) - this.az) * (1 - Math.exp(-dt * .35)) * idle; this.el += (0 - this.el) * (1 - Math.exp(-dt * .5)) * idle; }
    const face = mix(FACE[n.a] ?? -10, FACE[n.b] ?? -10, n.t), H = S.cssH, W = S.cssW; const want = this.over ?? this.free, slow = 1 - Math.exp(-dt * 4.5); want.forEach((q, i) => { this.fr[i] += (q - this.fr[i]) * slow; }); const [top, low, left, right] = this.fr, lo = -5.1, hi = 26.8, px = Math.max(4, Math.min((H - top - low) / (hi - lo), ((W - left - right) * .95) / 12.9)), mid = (hi + lo) / 2, c = (top + (H - low)) / 2 - H / 2, s0 = -((left + (W - right)) / 2 - W / 2) / px, a0 = ((face + this.az) * Math.PI) / 180, tall = W / H < .9; n.view = { az: face + this.az, el: 1.5 + this.el, x: s0 * Math.cos(a0), y: mid + c / px, z: s0 * Math.sin(a0), w: .1, h: (H / px) * (tall ? .90 : .92), fov: 44, room: 0, roll: 0 };
    this.open += 0; this.door += (this.open - this.door) * (1 - Math.exp(-dt * 2.6)); const m = f.home(n, t, dt, this.door); if (this.dark > .01) { const k = this.dark * (.75 + .5 * U.uLit.value.z); A.glows.fill([[0, 20.6, 0, 11.5, .42 * k, .085 * k, .17 * k, 0]]); A.glows.mesh.visible = true; } m.swarm = this.dark * .75; m.swarmUp = t * .012; m.garba = 0; f.sprinkle(.8 - .35 * this.dark, t);
    // balloons she has sent up
    const L = A.loose.list, T = A.threads.list; L.length = T.length = 0; this.up = this.up.filter((u) => t - u.t < 16); for (const u of this.up) { const s = t - u.t, g = clamp(s / .5), rise = Math.max(0, s - .35), e = 1 - (1 - g) ** 3; u.b.r = .30 * (e + .14 * Math.sin(g * Math.PI)); u.b.y = u.b.y + (.55 + .5 * smooth(0, 3, rise)) * dt * (rise > 0 ? 1.6 : 0); u.b.x = u.x + .35 * Math.sin(rise * .7 + u.k) * Math.min(1, rise); u.b.z = u.z; u.b.ax = .10 * Math.sin(s * 1.1 + u.k); u.b.az = .10 * Math.cos(s * .9 + u.k); const q = u.b.r * 1.5; u.s.a.set(u.b.x - u.b.ax * q, u.b.y - q, u.b.z - u.b.az * q); u.s.b.set(u.s.a.x - .12 * Math.sin(s * 1.3), u.s.a.y - 1.1, u.s.a.z); L.push(u.b); T.push(u.s); }
    // the last evening of the year, or a day to celebrate: the sky over the clouds is full of it
    if (this.dark > .6 && (newYear() || feast.hello) && t > this.party) { this.party = t + .7 + Math.random() * 1.5; f.light(ray(A.cam, (Math.random() * 2 - 1) * .85, .15 + Math.random() * .75), t + Math.random() * .3); }
    this.count = this.base + f.more; return m;
  }
}
