import { Raycaster, Vector2 } from "three";
import { work } from "../../world/kit";
import { paper } from "../../world/mandala";
import { PRINT, Thing, drawn } from "../../world/things";
import { LAC as L, type Lot, type Piece } from "../../world/wood";
import { Place } from "../place";
import { clamp, type Script } from "../script";
import { frame, type View } from "../view";

/* Nine light ones, nine dark ones, and in the middle the one that everybody wants. */
export const SIZE = 27, TOP = 1.25, DISC = 1.5, STRIKER = 1.95, POCKET = 2.15;
export type Body = { x: number; z: number; vx: number; vz: number; r: number; m: number; gone: number };
/** how discs slide and push each other. edge: half the board. hit: two of them (or one and the wall) have met */
export function slide(all: Body[], dt: number, edge: number, hit: (hard: number, x: number) => void, fallen: (b: Body) => void, safe?: Body, rub = 34) {
  const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let s = 0; s < n; s++) {
    for (const b of all) { if (b.gone) continue; const v = Math.hypot(b.vx, b.vz); if (v > 0) { const k = Math.max(0, v - rub * h) / v; b.vx *= k; b.vz *= k; } b.x += b.vx * h; b.z += b.vz * h; const e = edge - b.r; for (const a of ["x", "z"] as const) { const w = a === "x" ? "vx" : "vz"; if (Math.abs(b[a]) > e) { b[a] = Math.sign(b[a]) * e; if (Math.abs(b[w]) > 4) hit(Math.abs(b[w]) * .6, b.x); b[w] *= -.72; } }
      const px = (b.x < 0 ? -1 : 1) * (edge - POCKET * .78), pz = (b.z < 0 ? -1 : 1) * (edge - POCKET * .78), d = Math.hypot(b.x - px, b.z - pz); if (d < POCKET) { if (b === safe) { const q = Math.max(.01, d); b.vx += ((b.x - px) / q) * 260 * h; b.vz += ((b.z - pz) / q) * 260 * h; } else if (d < POCKET * .82) { b.gone = 1e-3; b.vx = b.vz = 0; b.x = px; b.z = pz; fallen(b); } } }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), r = a.r + b.r; if (d >= r || d < 1e-6) continue; const nx = dx / d, nz = dz / d, over = r - d, M = a.m + b.m; a.x -= (nx * over * b.m) / M; a.z -= (nz * over * b.m) / M; b.x += (nx * over * a.m) / M; b.z += (nz * over * a.m) / M; const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v <= 0) continue; const J = (1.92 * v * a.m * b.m) / M; a.vx -= (J * nx) / a.m; a.vz -= (J * nz) / a.m; b.vx += (J * nx) / b.m; b.vz += (J * nz) / b.m; if (v > 3) hit(v, a.x); }
  }
}
export const moving = (all: Body[]) => all.some((b) => !b.gone && Math.hypot(b.vx, b.vz) > .6);
/** the board itself, with its lines */
export function board(shared: import("../../world/wood").Uniforms) {
  const S = SIZE * 2, PX = 24, pic = drawn(S * PX, S * PX, (g) => { g.scale(PX, PX); g.fillStyle = "#ecc98d"; g.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { const y = Math.random() * S; g.globalAlpha = .03 + Math.random() * .05; g.strokeStyle = Math.random() < .5 ? "#a9743a" : "#fff0cf"; g.lineWidth = .04 + Math.random() * .12; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * .3, y + Math.random() * 1.2 - .6, S * .7, y + Math.random() * 1.2 - .6, S, y + Math.random() * 1.6 - .8); g.stroke(); } g.globalAlpha = 1; const c = S / 2, ink = "#2b1a14", blue = "#22408f"; g.strokeStyle = ink;
    for (let k = 0; k < 4; k++) { g.save(); g.translate(c, c); g.rotate((k * Math.PI) / 2); const a = SIZE - 7.2, b = SIZE - 10.4, l = SIZE - 10.2; g.lineWidth = .16; g.beginPath(); g.moveTo(-l, a); g.lineTo(l, a); g.stroke(); g.lineWidth = .1; g.beginPath(); g.moveTo(-l, b); g.lineTo(l, b); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * l, (a + b) / 2, 1.6, 0, 7); g.fillStyle = "#ecc98d"; g.fill(); g.lineWidth = .14; g.stroke(); g.beginPath(); g.arc(s * l, (a + b) / 2, 1.1, 0, 7); g.fillStyle = blue; g.fill(); } g.lineWidth = .09; g.beginPath(); g.moveTo(SIZE - 5.4, SIZE - 5.4); g.lineTo(9.4, 9.4); g.stroke(); g.beginPath(); g.arc(9.0, 9.0, 2.3, -.2, Math.PI / 2 + .2 + Math.PI, false); g.stroke(); g.restore(); }
    g.save(); g.translate(c, c); g.lineWidth = .18; g.beginPath(); g.arc(0, 0, 8.4, 0, 7); g.stroke(); g.lineWidth = .08; g.beginPath(); g.arc(0, 0, 7.9, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(2.0, -3.4, 0, -7.6); g.quadraticCurveTo(-2.0, -3.4, 0, 0); g.fillStyle = i % 2 ? "#f0a60c" : blue; g.fill(); g.stroke(); } g.restore();
    for (const x of [0, 1]) for (const y of [0, 1]) { const e = POCKET * .78; g.beginPath(); g.arc(x ? S - e : e, y ? S - e : e, POCKET, 0, 7); const q = g.createRadialGradient(x ? S - e : e, y ? S - e : e, .2, x ? S - e : e, y ? S - e : e, POCKET); q.addColorStop(0, "#0a0706"); q.addColorStop(.86, "#140d0a"); q.addColorStop(1, "#3a2619"); g.fillStyle = q; g.fill(); } });
  const shape = work((w) => { const e = SIZE, b = 2.5; w.page((u, v) => [(u - .5) * e * 2, TOP, (.5 - v) * e * 2], 1, 1); w.box(e * 2 + .4, TOP - .03, e * 2 + .4, .02, 3); for (const s of [-1, 1]) { w.move({ z: s * (e + b / 2) }, (q) => q.box(e * 2 + b * 2, 3.2, b, .28, 1)); w.move({ x: s * (e + b / 2) }, (q) => q.box(b, 3.18, e * 2 + .1, .26, 1)); } });
  return new Thing(shape, shared, [L.coffee, L.coffee, L.coffee], [26, 2.2], { frag: PRINT, more: { uPic: { value: pic }, uSize: { value: [1, 1, 1, 0] } } });
}
export const disc = (r: number, fine = 1) => work((w) => w.turn([[0, 0], [r - .1, 0, .08, 0], [r, .14, .08], [r, .62, .1], [r * .88, .76, .05], [r * .74, .76, .02, 1], [r * .70, .69, .02], [r * .58, .69, .02, 0], [r * .54, .76, .03], [r * .22, .76, .02, 1], [0, .74]], 30), fine);
/** the ring around the middle, as the rules want it */
export const rack = (): { x: number; z: number; dark: boolean }[] => { const out: { x: number; z: number; dark: boolean }[] = [], g = DISC * 2 + .03; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; out.push({ x: Math.cos(a) * g, z: Math.sin(a) * g, dark: i % 2 === 0 }); } for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, d = i % 2 ? g * Math.sqrt(3) : g * 2; out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, dark: i % 2 === 1 }); } return out; };

export class Carrom extends Place {
  private b!: Thing; private lot!: Lot; private hitter!: Thing; private men: Body[] = []; private queen: Body = { x: 0, z: 0, vx: 0, vz: 0, r: 1.25, m: 1.05, gone: 0 }; private hand: Body = { x: 0, z: SIZE - 8.8, vx: 0, vz: 0, r: STRIKER, m: 1.9, gone: 0 }; private inside = false; private pull: Vector2 | null = null; private shot = 0; private ray = new Raycaster();
  protected async make() {
    const { t, fine } = this.s; this.b = board(t.shared); this.b.at.copy(this.o); this.b.put(); const l: Piece[] = rack().map((q, i) => ({ x: this.o.x + q.x, z: this.o.z + q.z, y: TOP, c: q.dark ? [L.coffee, L.turmeric] : [L.cream, L.orange], at: -.2 + i * .067, from: [this.o.x + q.x * 4, this.o.z + q.z * 4], hop: 7, turn: i })); this.men = rack().map((q) => ({ x: q.x, z: q.z, vx: 0, vz: 0, r: DISC, m: 1, gone: 0 }));
    this.lot = t.lot(disc(DISC, fine), l, [DISC * .9, .5], { clock: this.clock }); this.hitter = new Thing(disc(STRIKER), t.shared, [L.teal, L.turmeric], [STRIKER * .9, .5]); t.add(this.b, this.hitter); this.own(this.b, this.lot, this.hitter); this.put();
  }
  papers(i: number) { this.s.t.floor.sheet(i, { x: this.o.x, z: this.o.z, w: 66, h: 44, turn: .04, color: paper(L.pink), up: .07 }); }
  private put() { this.men.forEach((m, i) => this.lot.set(i, { x: this.o.x + m.x, z: this.o.z + m.z, y: TOP - (m.gone ? Math.min(3, m.gone * 9) : 0), s: m.gone > .25 ? .001 : 1 })); const h = this.hand, p = this.pull; this.hitter.at.set(this.o.x + h.x + (p?.x ?? 0), TOP, this.o.z + h.z + (p?.y ?? 0)); this.hitter.s = h.gone ? .001 : 1; this.hitter.put(); }
  tick(dt: number) {
    if (this.inside) { const { p, cue } = this.s, was = { x: this.queen.x, z: this.queen.z }; slide([...this.men, this.queen, this.hand], dt, SIZE, (v, x) => cue("clack", clamp(v / 60, .05, 1), x / SIZE), () => cue("pocket"), this.queen); for (const m of [...this.men, this.hand]) if (m.gone) m.gone += dt; if (!p.busy) { p.foot.set(this.o.x + this.queen.x, TOP, this.o.z + this.queen.z); if (Math.hypot(this.queen.x - was.x, this.queen.z - was.z) > .9) p.press(.5); } this.put(); }
    if (this.shot && !this.hand.gone && this.clock.value - this.shot > 2.4 && Math.hypot(this.hand.vx, this.hand.vz) < 1) { /* back to the line for the next one */ this.hand.x += (0 - this.hand.x) * Math.min(1, dt * 5); this.hand.z += (SIZE - 8.8 - this.hand.z) * Math.min(1, dt * 5); }
    if (this.hand.gone > .8) Object.assign(this.hand, { gone: 0, x: 0, z: SIZE - 8.8, vx: 0, vz: 0 });
  }
  /** off it goes. dx, dz: the direction; v: how fast */
  private strike(dx: number, dz: number, v: number) { const l = Math.hypot(dx, dz) || 1; this.hand.vx = (dx / l) * v; this.hand.vz = (dz / l) * v; this.shot = this.clock.value; this.s.cue("strike", clamp(v / 190)); }
  private onBoard(x: number, y: number) { this.ray.setFromCamera(new Vector2(x, y), this.s.t.cam); const { origin: o, direction: d } = this.ray.ray, k = (TOP + .4 - o.y) / d.y; return new Vector2(o.x + d.x * k - this.o.x, o.z + d.z * k - this.o.z); }
  down(x: number, y: number): "drag" | false { if (!this.inside || Math.hypot(this.hand.vx, this.hand.vz) > 2) return false; const q = this.onBoard(x, y); if (Math.hypot(q.x - this.hand.x, q.y - this.hand.z) > 5) return false; this.pull = new Vector2(); return "drag"; }
  move(x: number, y: number) { if (!this.pull) return; const q = this.onBoard(x, y); this.pull.set(q.x - this.hand.x, q.y - this.hand.z); const l = this.pull.length(); if (l > 6) this.pull.multiplyScalar(6 / l); this.put(); }
  up() { const q = this.pull; if (!q) return; this.pull = null; const l = q.length(); this.hand.x += q.x; this.hand.z += q.y; if (l > .7) this.strike(-q.x, -q.y, 60 + l * 27); }
  private above = (v: View) => { const k = this.tall; frame(v, { mid: this.at(0, 0, k ? 2 : 1), w: k ? 54 : 66, h: k ? 50 : 48, pitch: k ? 1.12 : .98, yaw: 0, top: k ? .27 : .22, bottom: k ? .16 : .115, fov: 27 }, this.s.aspect()); v.sharp.copy(this.o); v.reach = 46; v.tall = 6; v.open = .28; };
  private near = (v: View) => { const k = this.tall; frame(v, { mid: this.at(0, 1, 0), w: k ? 21 : 38, h: 17, pitch: .62, yaw: -.22, top: k ? .30 : .25, bottom: k ? .18 : .10, fov: 27 }, this.s.aspect()); v.reach = 26; v.tall = 6; v.open = .7; };
  *play(): Script {
    const { p, crew, say } = this.s, o = this.o; crew.go(this.near, 1.8); yield p.roll(o.x - 33, o.z + 2, .7); yield p.hop(o.x - 16, TOP, o.z + 2, 4, .6); yield p.hop(o.x, TOP, o.z, 3.4, .6); Object.assign(this.queen, { x: 0, z: 0, vx: 0, vz: 0 }); this.inside = true; yield .45; say({ line: "As the queen?" }); yield 2.0; say({ line: "Everyone wanted it." }); crew.go(this.above, 1.9); yield 2.1;
    // she may do it herself. If not, somebody else does
    if (!this.shot) { let t = 0; yield () => { t += this.step; return t > 2.0 || this.shot > 0; }; if (!this.shot) this.strike(.055, -1, 200); } yield 1.2; say({ line: "For their pocket." }); yield 1.7;
  }
  leave() { this.inside = false; this.pull = null; }
}
