import { Vector3 } from "three";
import { outline, work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { Thing } from "../../world/things";
import { FEET, SHAPES, type Shape } from "../../world/toys";
import { LAC as L } from "../../world/wood";
import { MOOD, mix2, tint } from "../mood";
import { Place } from "../place";
import { clamp, ease, easeOut, mix, ramp, type Script } from "../script";
import { frame, type View } from "../view";

/* A toy theatre: rows of waves that are pulled to and fro, and behind them the evening. */
type P2 = [number, number];
const ROWS: { z: number; y: number; a: number; l: number; c: number }[] = [{ z: -13, y: 4.6, a: 1.15, l: 5.2, c: L.lilac }, { z: -9.4, y: 3.9, a: 1.2, l: 5.8, c: L.sky }, { z: -5.8, y: 3.1, a: 1.3, l: 6.4, c: L.teal }, { z: -2.2, y: 2.3, a: 1.35, l: 7.0, c: L.sky }, { z: 1.4, y: 1.5, a: 1.4, l: 7.6, c: L.indigo }];
const SUN = -17, BIG = 3.3;
export class Sea extends Place {
  mood = mix2(MOOD.sunset, MOOD.sunset, 0); private rows: Thing[] = []; private rays: Thing[] = []; private clouds: Thing[] = []; private boat!: Thing; private fish: Thing[] = []; /** how high the sun stands, and where it wants to go */ private high = -1; private goal = -1; private open = 0; private as = false; private asked = 0; private sinking = false;
  protected async make() {
    const { t, fine } = this.s, add = (q: Thing) => { t.add(q); this.own(q); return q; };
    this.rows = ROWS.map((r) => { const top: P2[] = [], half = 62, n = Math.round((half * 2) / r.l); for (let i = n * 7; i >= 0; i--) { const u = i / 7, f = u % 1; top.push([-half + u * r.l, r.y + r.a * (1 - Math.pow(Math.sin(Math.PI * f), .62))]); } return add(new Thing(work((w) => w.saw([[-half, -1.5], [half, -1.5], ...top], .8, .09, 0, 4), fine), t.shared, [r.c], null)); });
    const star = (n: number, a: number, b: number, hole: number): [P2[], P2[]] => [Array.from({ length: n * 2 }, (_, i): P2 => { const q = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? b : a; return [Math.sin(q) * r, Math.cos(q) * r]; }), Array.from({ length: 40 }, (_, i): P2 => { const q = (i / 40) * Math.PI * 2; return [Math.sin(q) * hole, Math.cos(q) * hole]; })];
    for (const [n, a, b, h, c, z] of [[16, 7.6, 4.7, 2.6, L.turmeric, 0], [16, 9.2, 5.2, 2.6, L.orange, -.7]] as const) { const [o, i] = star(n, a, b, h), q = add(new Thing(work((w) => w.saw(o, .5, .09, 0, 3, [i]), fine), t.shared, [c], null)); q.turn.z = z ? Math.PI / 16 : 0; this.rays.push(q); }
    const cloud = work((w) => { w.saw(outline("M-3.6 0C-4.7 .1 -4.8 1.6 -3.7 1.9C-3.7 3 -2.3 3.5 -1.6 2.8C-1.1 4.1 .9 4.2 1.5 3C2.4 3.6 3.7 3 3.6 1.9C4.8 1.6 4.7 .1 3.6 0Z", 6), .8, .14, 0, 0); for (const x of [-1.8, 1.8]) w.stick([[x, 2.4, 0], [x, 40, 0]], .085, { n: 5, tone: 3 }); }, fine);
    for (const [x, y, z, s, c] of [[-13.5, 15.5, -15.5, 1.05, L.pink], [12.5, 18, -18.5, .9, L.cream], [-27, 19.5, -18, 1.25, L.cream], [27, 14, -15, 1.2, L.pink]] as const) { const q = add(new Thing(cloud, t.shared, [c], null)); q.at.copy(this.at(x, y, z)); q.s = s; q.glow.value.set(.55, .38, .30); this.clouds.push(q); }
    this.boat = add(new Thing(SHAPES.boat(fine), t.shared, [L.orange, L.cream, L.turmeric], null)); const fish = work((w) => { w.saw(outline("M1.5 .8C1.2 1.5 .4 1.8 -.3 1.6C-.8 1.45 -1.1 1.2 -1.3 1L-2 1.7C-2.15 1.2 -2.15 .5 -2 .05L-1.3 .65C-.9 .25 -.3 -.05 .3 0C.9 .05 1.35 .35 1.5 .8Z", 6), .8, .13, 0, 0); for (const s of [-1, 1]) w.move({ x: .8, y: 1, z: s * .41, s: [1, 1, .5] }, (q) => q.ball(.13, 0, { n: 8, m: 5, tone: 5 })); }, fine); for (const c of [L.turmeric, L.pink, L.mint]) this.fish.push(add(new Thing(fish, t.shared, [c], null)));
    // two of them have come to look
    const who: [Shape, number, number, number, [number, number, number]][] = [["girl", -1.35, 15, Math.PI + .10, [L.pink, L.turmeric, L.black]], ["boy", 1.35, 15, Math.PI - .10, [L.sky, L.cream, L.black]], ["tower", 27, 7, .2, [L.cream, L.orange, L.indigo]], ["palm", -25, 11, .5, [L.leaf, L.teal, L.coffee]], ["palm", -32, 7, 1.5, [L.leaf, L.teal, L.coffee]], ["elephant", 21, 17, 2.4, [L.lilac, L.turmeric, L.pink]]];
    for (const k of new Set(who.map((q) => q[0]))) { const m = t.lot(SHAPES[k](fine), who.filter((q) => q[0] === k).map(([, x, z, a, c]) => ({ x: this.o.x + x, z: this.o.z + z, turn: a, s: k === "tower" ? 1.7 : k === "palm" ? 1.9 : 1, c, at: k === "girl" ? 1.2 : k === "boy" ? 1.45 : .2 + Math.abs(x) * .02, hop: 5, from: [this.o.x + x * 1.3, this.o.z + z + 7] as [number, number] })), FEET[k], { clock: this.clock }); this.own(m); } this.put(0);
  }
  papers(i: number) { const { floor } = this.s.t, { x, z } = this.o; floor.sheet(i, { x, z: z - 8, w: 66, h: 15, color: paper(L.sky).multiplyScalar(.8), up: .05 }); floor.sheet(i + 1, { x, z: z + 13, w: 60, h: 11, turn: .015, color: paper(L.lemon).lerp(paper(L.cream), .55), up: .09 }); }
  private put(dt: number) {
    const T = this.clock.value, o = this.o, t = this.s.t, p = this.s.p; this.high += (this.goal - this.high) * (1 - Math.exp(-dt * (this.sinking && this.goal < 0 ? .42 : 1.5))); const d = clamp((this.high + .25) / 1.0), y = mix(-3.4, 11.6, (this.high + 1) / 2);
    this.rows.forEach((r, i) => { const k = clamp((T + .6 - i * .16) / .5), e = k >= 1 ? 1 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2, s = i % 2 ? 1 : -1, q = T * (.95 + i * .06) + i * 1.9; r.at.set(o.x + s * 2.5 * Math.sin(q) + s * (1 - e) * 40, (e - 1) * 9 + .32 * Math.cos(q * 1.0), o.z + ROWS[i].z); r.turn.z = .004 * Math.sin(q); r.put(); });
    this.rays.forEach((r, i) => { r.at.set(o.x, y, o.z + SUN - .9 - i * .6); r.turn.z += dt * (i ? -.10 : .14); r.s = Math.max(.001, this.open * (1 + .03 * Math.sin(T * 2.2 + i * 2))); r.glow.value.set(.34, .16, .02).multiplyScalar(d * 2.2); r.put(); });
    this.clouds.forEach((c, i) => { const k = clamp((T - .2 - i * .15) / .8), e = 1 - (1 - k) ** 3; c.at.y = [15.5, 18, 19.5, 14][i] + (1 - e) * 26; c.at.x = o.x + [-13.5, 12.5, -27, 27][i] + Math.sin(T * .33 + i * 2) * 1.5; c.turn.z = Math.sin(T * .8 + i) * .02; c.put(); });
    { const q = T * 1.13 + 5.7, b = this.boat, k = ease(ramp(T, .6, 3.2)); b.at.set(o.x + mix(-46, this.tall ? -5.4 : -11, k) + Math.sin(T * .4) * 1.6, 2.1 + Math.sin(q) * .5, o.z - 4); b.turn.z = Math.cos(q) * .09; b.s = 1.15; b.put(); }
    this.fish.forEach((f, i) => { const period = 3.4 + i * 1.3, u = ((T + i * 1.9) % period) / .95, k = clamp(u), x = [-3, 9, -14][i] + Math.floor((T + i * 1.9) / period) % 3 * 3; f.at.set(o.x + x + k * 5.5, u < 1 ? .6 + Math.sin(k * Math.PI) * 6.2 : -30, o.z + [-.4, -7.6, -.4][i]); f.turn.z = mix(.95, -.95, k); f.put(); });
    mix2(MOOD.dusk, MOOD.sunset, ease(d), this.mood); if (this.as) { p.foot.set(o.x, y - p.r, o.z + SUN); p.dot.u.uWarm.value.set(4.4, 1.05, .16).multiplyScalar(.12 + .88 * d); t.lamps = [{ at: p.at, c: this.glow.set(1, .42, .11).multiplyScalar(950 * d), soft: 40 }]; }
  }
  private glow = new Vector3();
  tick(dt: number) { this.put(dt); }
  /** not yet */
  down(): "tap" | false { if (!this.sinking || this.high < -.7) return false; this.goal = Math.min(.9, this.high + .9); this.asked++; this.s.cue("rise"); if (this.asked < 4) this.s.say({ line: ["Five more minutes.", "Fine. Five more.", "Last time."][this.asked - 1] }); this.hold = 1.5; return "tap"; }
  private hold = 0;
  private sea = (v: View) => { const k = this.tall; frame(v, { mid: this.at(0, k ? 8.6 : 8.2, -6), w: k ? 24 : 58, h: k ? 26 : 23.5, pitch: .115, yaw: 0, top: k ? .30 : .27, bottom: k ? .14 : .06, fov: k ? 32 : 29 }, this.s.aspect()); v.sharp.copy(this.at(0, 6, -12)); v.mid.copy(this.at(0, 4, -2)); v.reach = 46; v.tall = 26; v.open = .32; v.glow = .15; v.haze = 330; tint(v, this.mood); };
  *play(): Script {
    const { p, crew, say, cue } = this.s, o = this.o; this.high = this.goal = -1; this.open = 0; this.as = this.sinking = false; this.asked = 0; crew.go(this.sea, 1.6); yield p.roll(o.x - 9, o.z + 9, 1.1); yield .15; cue("leap"); const r0 = p.r; yield p.hop(o.x, -3.4, o.z + SUN, 9, 1.05); cue("plop"); this.as = true; p.stiff = true; let t = 0; this.goal = .9; cue("sunrise");
    yield () => { t += this.step; p.r = mix(r0, BIG, ease(ramp(t, 0, 1.2))); const k = clamp((t - 1.1) / .8); this.open = k <= 0 ? 0 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2; return t > 2.0; }; say({ line: "As the sun?" }); yield 2.3; say({ line: "Beautiful." }); yield 2.0; this.sinking = true; this.goal = -1;
    // it sets. She can keep it for a while
    yield () => { if (this.hold > 0) { this.hold -= this.step; if (this.hold <= 0) this.goal = -1; } return this.high < -.45 || this.asked > 3 && this.hold <= 0; }; this.sinking = false; this.goal = -1; say({ line: "But it has to leave every evening." }); cue("night", 1); yield 2.3; this.open = 0;
  }
 
  leave() { const p = this.s.p; this.as = this.sinking = false; p.stiff = false; p.r = 1.1; this.open = 0; this.goal = this.high = -1; p.dot.u.uWarm.value.set(0, 0, 0); this.s.t.lamps = []; p.place(this.o.x + 14, 0, this.o.z + 9); }
}
void easeOut;
