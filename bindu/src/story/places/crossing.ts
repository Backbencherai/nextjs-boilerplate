import { Vector3 } from "three";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing } from "../../world/things";
import { FEET, SHAPES, type Shape } from "../../world/toys";
import { LAC as L } from "../../world/wood";
import { Place } from "../place";
import { clamp, mix, type Script } from "../script";
import { frame, type View } from "../view";

/* A traffic light whose uppermost lamp is missing. */
type Car = { t: Thing; /** where it waits, how long it is */ stop: number; half: number; x: number; v: number; tip: number; w: number; hop: number };
const LX = 7, HOLE = 12.7;
export class Crossing extends Place {
  private cars: Car[] = []; private light!: Thing; private lamps: Thing[] = []; red = false; private since = 0; private cam = 0; private folk: Thing[] = [];
  protected async make() {
    const { t, fine } = this.s, cup = (w: import("../../world/kit").Work, y: number) => w.move({ y, z: .95, rx: Math.PI / 2 }, (q) => q.turn([[0, .05], [1.18, .05, .05, 5], [1.24, .55, .05, 1], [1.62, .55, .06], [1.62, -.1]], 28));
    this.light = new Thing(work((w) => { w.turn([[0, 0], [2.5, 0, .1, 1], [2.5, .5, .15], [.9, .8, .2, 0], [.52, 1.2, .1], [.52, 5.2, .05], [.9, 5.3, .05, 1], [.9, 5.7]], 24); w.move({ y: 5.6 }, (q) => q.box(4.0, 9.9, 1.9, .28, 0)); for (const y of [7.5, 10.5, HOLE + .85]) cup(w, y); w.move({ y: 15.5 }, (q) => q.box(4.5, .45, 2.3, .1, 1)); }, fine), t.shared, [L.indigo, L.turmeric, L.cream], [1.9, 9]); this.light.turn.y = -.10;
    const lamp = (c: number, y: number) => { const b = new Thing(work((w) => w.ball(1.06, 0, { n: 22, m: 12 })), t.shared, [c], null); b.at.copy(this.light.at); return Object.assign(b, { h: y }); }; this.lamps = [lamp(L.turmeric, 10.5), lamp(L.leaf, 7.5)];
    const make = (k: Shape, c: [number, number, number], s = 1) => { const a = new Thing(SHAPES[k](fine), t.shared, c, FEET[k]); a.s = s; return a; };
    const list: [Shape, [number, number, number], number, number][] = [["auto", [L.leaf, L.turmeric, L.cream], 3.1, 1.25], ["elephant", [L.sky, L.orange, L.turmeric], 4.0, 1.2], ["auto", [L.black, L.turmeric, L.sky], 3.1, 1.25], ["camel", [L.turmeric, L.pink, L.indigo], 4.0, 1.15], ["auto", [L.teal, L.orange, L.cream], 3.1, 1.25], ["elephant", [L.cream, L.indigo, L.orange], 4, 1.2]]; list.forEach(([k, c, half, s], i) => { this.cars.push({ t: make(k, c, s), stop: LX - 7.4 - half, half, x: 46 - i * 17, v: 15, tip: 0, w: 0, hop: k === "auto" ? 0 : 1 }); });
    // the town on the other side of the road
    const town: [Shape, number, number, number, [number, number, number]][] = [["house", -24, -19, 1.5, [L.mint, L.plum, L.turmeric]], ["cone", -18.4, -17, 1.3, [L.teal, L.turmeric, 0]], ["tall", -12.6, -20, 1.5, [L.pink, L.cream, L.teal]], ["ball", -6.6, -17.5, 1.3, [L.leaf, L.leaf, 0]], ["house", -.6, -19.5, 1.5, [L.cream, L.orange, L.indigo]], ["palm", 5.4, -17, 1.4, [L.leaf, L.teal, L.coffee]], ["tall", 11.4, -20.5, 1.5, [L.turmeric, L.leaf, L.indigo]], ["ball", 17.4, -17, 1.2, [L.mint, L.mint, 0]], ["house", 23.4, -19, 1.5, [L.sky, L.turmeric, L.coffee]], ["cone", 29, -17.4, 1.3, [L.leaf, L.olive, 0]], ["tower", -31, -21, 1.5, [L.cream, L.orange, L.indigo]], ["ball", -37, -18, 1.3, [L.leaf, L.leaf, 0]], ["tower", 35, -21, 1.5, [L.lilac, L.turmeric, L.cream]]];
    for (const k of new Set(town.map((q) => q[0]))) { const m = t.lot(SHAPES[k](fine * .8), town.filter((q) => q[0] === k).map(([, x, z, s, c]) => ({ x: this.o.x + x, z: this.o.z + z, s, c, at: .1 + Math.abs(x - LX) * .026, hop: 6, from: [this.o.x + x * 1.3, this.o.z + z - 12] as [number, number] })), FEET[k], { clock: this.clock }); this.own(m); }
    this.folk = [["lady", [L.orange, L.teal, L.coffee]], ["boy", [L.sky, L.indigo, L.black]], ["man", [L.cream, L.plum, L.turmeric]]].map(([k, c], i) => { const a = make(k as Shape, c as [number, number, number]); a.at.copy(this.at(LX + 7.5 + i * 3.6, 0, -2.6 + (i % 2) * 1.4)); a.turn.y = -.35; a.put(); return a; }); this.light.at.copy(this.at(LX, 0, -2.4));
    for (const a of [this.light, ...this.lamps, ...this.cars.map((c) => c.t), ...this.folk]) { t.add(a); this.own(a); } this.place();
  }
  papers(i: number) { const { floor } = this.s.t, { x, z } = this.o; floor.sheet(i, { x, z: z - 6, w: 74, h: 27, turn: .03, color: paper(L.lemon), up: .07 }); floor.sheet(i + 1, { x, z: z - 9.4, w: 78, h: 6.6, color: paper(L.lilac).multiplyScalar(.62), ink: paper(L.cream), dashes: [18, .17], up: .05 }); floor.sheet(i + 2, { x: x + LX - 3.4, z: z - 9.4, w: 6, h: 2.6, turn: Math.PI / 2, color: paper(L.lilac).multiplyScalar(.62), ink: paper(L.cream), dashes: [6, 2.6], up: .012 }); }
  private place() {
    const T = this.clock.value, up = (d: number) => { const k = clamp((T - d) / .55); return k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; }; this.light.s = Math.max(.001, up(-.5)); this.light.put(); const { x, y, z } = this.light.at, a = this.light.turn.y;
    for (const b of this.lamps as (Thing & { h: number })[]) { b.s = this.light.s; b.at.set(x + Math.sin(a) * 1.0 * b.s, y + b.h * b.s, z + Math.cos(a) * 1.0 * b.s); b.put(); } const green = !this.red; this.lamps[0].glow.value.setScalar(0); this.lamps[1].glow.value.setScalar(green ? 5.5 : 0); this.folk.forEach((f, i) => { f.s = Math.max(.001, up(-.1 + i * .16)); f.put(); });
    for (const c of this.cars) { c.t.at.copy(this.at(c.x, c.hop ? Math.abs(Math.sin(c.w * .55)) * .55 * Math.min(1, c.v / 8) : 0, -9.3)); c.t.turn.z = c.tip + (c.hop ? Math.sin(c.w * .55) * .05 * Math.min(1, c.v / 8) : Math.sin(c.w * 2.1) * .006); c.t.put(); }
  }
  tick(dt: number) {
    this.since += dt; let front = Infinity; for (const c of this.cars) { const goal = this.red && c.x < c.stop + .8 ? c.stop : Infinity, gap = Math.min(goal - c.x, front - c.half - c.x - 1.2), want = gap === Infinity ? 15 : clamp(gap * 2.6, 0, 15), a = clamp(want - c.v, -46 * dt, 13 * dt) / Math.max(dt, 1e-4); c.v += a * dt; c.x += c.v * dt; c.w += c.v * dt; c.tip += (clamp(-a * .0036, -.06, .11) * -1 - c.tip) * Math.min(1, dt * 9); front = c.x - c.half; }
    // round and round: who has left the picture comes back at the other end
    const first = this.cars[0]; if (first.x > 50) { const last = this.cars[this.cars.length - 1]; first.x = Math.min(-52, last.x - last.half - first.half - 7); first.v = 15; this.cars.push(this.cars.shift()!); }
    const w = this.s.p.dot.u.uWarm.value, k = this.red ? 1 : 0; this.cam += (k - this.cam) * Math.min(1, dt * 10); w.set(1.9 * this.cam, .035 * this.cam, .03 * this.cam); this.place();
  }
  turn(red: boolean) { if (red === this.red) return; this.red = red; this.since = 0; this.s.cue(red ? "halt" : "onwards"); }
  /** a tap anywhere else changes the light */
  down(): "tap" | false { if (!this.sitting) return false; this.turn(!this.red); this.s.p.press(.5); return "tap"; }
  private sitting = false;
  private front = (v: View) => { const k = this.tall; frame(v, { mid: this.at(k ? LX - 5.2 : LX - 10, 7, -6), w: k ? 22 : 50, h: 17.5, pitch: .17, yaw: k ? .10 : .07, top: k ? .30 : .25, bottom: k ? .16 : .1, fov: k ? 32 : 27 }, this.s.aspect()); v.sharp.copy(this.at(LX, 9, -3)); v.reach = 44; v.tall = 17; v.open = .62; };
  *play(): Script {
    const { p, crew, say, cue } = this.s; this.red = false; crew.go(this.front, 1.5); p.roll(this.o.x + LX - 9, LANE_Z(this), 1.5); yield 1.55; yield p.hop(p.foot.x, 0, p.foot.z, 1, .36); yield .3; const a = this.light.turn.y, hole = this.light.at.clone().add(new Vector3(Math.sin(a) * 1.5, HOLE - .25, Math.cos(a) * 1.5)); yield p.hop(hole.x, hole.y, hole.z, 3.2, .82); cue("click"); this.sitting = true; yield .35; this.turn(true);
    say({ line: "As a red light?" }); yield 1.9; say({ line: "Everyone stopped." }); yield 2.2; this.turn(false); yield .5; say({ line: "Nobody stayed." }); yield 1.9;
  }
  leave() { this.sitting = false; this.red = false; this.s.p.dot.u.uWarm.value.set(0, 0, 0); this.cam = 0; }
}
const LANE_Z = (p: Place) => p.o.z + 4; void mix;
