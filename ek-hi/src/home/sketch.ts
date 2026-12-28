import { NearestFilter, type Texture } from "three";
import { light } from "../engine/light";
import type { Air } from "../story/air";
import type { Film } from "../story/film";
import { ray } from "../story/finger";
import { above, Look } from "../story/look";
import { clamp, mix } from "../story/track";
import { face } from "../world/slab";
import { Tiles } from "../world/tiles";
import type { Free4, Home } from "./home";
import { COLOURS, dye, ground, HALF, MOST, Sheet } from "./sheet";

/** as large as one step from a tile to the next, in the desert */
const D = .026, EL = 63;
export class Sketch extends Sheet {
  free: Free4 = [84, 300, 0, 0]; private fr: Free4 | null = null; private l = new Look(); private now: Tiles; private old: Tiles; private gone = -1; private many = 0; private pats: Texture[]; private backs: Texture[]; private cam: [number, number, number, number] | null = null;
  constructor(readonly air: Air, readonly home: Home, readonly film: Film) {
    super(); const make = () => { const t = new Tiles(MOST, .01, air.grain); t.u.uHigh.value = .34; t.u.uClear.value = .5; t.visible = false; t.fill(0, () => ({ x: 0, z: 0, a: 0, at: 0, u: 0, v: 0 })); air.scene.add(t.mesh); return t; }; this.now = make(); this.old = make(); this.old.u.uHigh.value = -.11;
    this.pats = COLOURS.map((_, k) => { const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 6; c.height = 1; for (let i = 0; i < 6; i++) { g.fillStyle = dye(k, i); g.fillRect(i, 0, 1, 1); } const t = face(c); t.generateMipmaps = false; t.minFilter = t.magFilter = NearestFilter; return t; }); this.backs = COLOURS.map((_, k) => face(ground(k))); void light;
  }
  protected spot(x: number, y: number): [number, number] | null { const q = ray(this.air.cam, x, y), d = -q.at.y / q.d.y; return d > 0 && d < 30 ? [(q.at.x + q.d.x * d) / D, (q.at.z + q.d.z * d) / D] : null; }
  private lay(t: Tiles, set?: (i: number) => number) { const S = this.lines.spots; t.fill(S.length, (i) => { const s = S[i], a = s.a + (s.back ? Math.PI : 0); return { x: (s.x + Math.cos(a) * HALF) * D, z: (s.z + Math.sin(a) * HALF) * D, a, at: s.at, u: ((i % 6) + .5) / 6, v: .5, set: set ? set(i) : s.set }; }); }
  protected fresh() { this.lay(this.now); const b = this.lines.box(); this.now.u.uPicBox.value.set(b[0] * D, b[1] * D, (b[2] + 1.6) * D, (b[3] + 1.6) * D); }
  /** they sink into the salt, all within a moment, so that nothing is in the way of the finger */
  protected sweep() { const n = this.lines.spots.length, u = this.old.u, v = this.now.u; if (this.T < 1) return; this.many = n; this.lay(this.old, (i) => (.34 * (((i * 7919) % 1009) / 1009 + i / n)) / 2); u.uWave.value = this.wave; u.uPicBox.value.copy(v.uPicBox.value); u.uPat.value = v.uPat.value; u.uPic.value = v.uPic.value; u.uPicK.value = v.uPicK.value; u.uGlow.value.copy(v.uGlow.value); this.gone = .86; }
  at(t: number, dt: number): Look {
    const l = this.l.clean(), S = this.air.stage, u = this.now.u, k = (v: number) => 1 - Math.exp(-dt * v), moving = this.tick(dt); void t; this.home.light(l, dt); l.glare = 0; l.moon = 0;
    // seen from above, a light that comes from too low only makes long shadows
    const dark = this.home.dark; if (l.sun) l.sun = dark > .5 ? [mix(l.sun[0], -42, (dark - .5) * 2), mix(Math.max(20, l.sun[1]), 40, (dark - .5) * 2)] : [l.sun[0], Math.max(20, l.sun[1])]; l.sunny = mix(.8, 1.9, dark); if (!this.fr) this.fr = [...this.free]; this.free.forEach((q, i) => { this.fr![i] += (q - this.fr![i]) * k(9); }); for (const q of this.air.ground.u.uFeet2.value) q.y = 0;
    u.uPat.value = this.pats[this.hue]; u.uPic.value = this.backs[this.hue]; u.uPicK.value = 1; u.uWave.value = this.wave; u.uSet.value = this.T; u.uGlow.value.set(1.5 * dark, .003); this.now.visible = this.count > 0; this.film.rattle += ((moving ? mix(.5, .95, this.span()) : 0) - this.film.rattle) * k(12);
    this.gone = this.gone > 0 ? this.gone - dt * 1.5 : -1; this.old.u.uSet.value = Math.max(0, this.gone); this.old.visible = this.gone > 0 && this.many > 0;
    // the finger always meets tiles of the same size; a word is shown as large as it fits
    const f = this.fr, w = Math.max(80, S.cssW - f[2] - f[3]), h = Math.max(80, S.cssH - f[0] - f[1]), px = clamp(Math.min(w, h) / 36, 9, 15), s = Math.sin(EL * Math.PI / 180), b = this.lines.box(), all = this.whole && this.count, goal: [number, number, number, number] = all ? [b[0], b[1], Math.max(b[2] + 2.5, 9), Math.max(b[3] + 2.5, 9)] : [0, 0, w / px / 2, h / px / 2 / s];
    if (!this.cam) this.cam = [...goal]; else if (!this.lines.drawing) goal.forEach((q, i) => { this.cam![i] += (q - this.cam![i]) * k(4.5); }); const c = this.cam, m = 8;
    above(l, S.aspect, c[0] * D, c[1] * D, c[2] * D, c[3] * D, [(f[2] + m) / S.cssW, (f[0] + m) / S.cssH, 1 - (f[3] + m) / S.cssW, 1 - (f[1] + m) / S.cssH], EL, 26); l.wet = .12; l.mirror = 0; l.sway = this.lines.drawing ? 0 : .06; l.air = .3; l.shot.near = .05; return l;
  }
  close() { for (const t of [this.now, this.old]) { this.air.scene.remove(t.mesh); t.visible = false; t.drop(); } for (const t of [...this.pats, ...this.backs]) t.dispose(); this.film.rattle = 0; }
}
/** the same without depth: seen straight from above, on a simple canvas */
export class Plain extends Sheet {
  private g: CanvasRenderingContext2D; private k = 1; private mid = [0, 0]; private W = 0; private H = 0;
  constructor(readonly el: HTMLCanvasElement) { super(); this.g = el.getContext("2d")!; }
  protected spot(x: number, y: number): [number, number] { const r = this.el.getBoundingClientRect(), a = ((x + 1) / 2) * innerWidth - r.left, b = ((1 - y) / 2) * innerHeight - r.top; return [(a - r.width / 2) / this.k + this.mid[0], (b - r.height / 2) / this.k + this.mid[1]]; }
  protected fresh() { /* it is drawn anew all the time */ } protected sweep() { /* they are gone at once */ }
  at(_t: number, dt: number): Look | null {
    const q = Math.min(2, devicePixelRatio || 1), g = this.g, W = this.el.clientWidth, H = this.el.clientHeight; this.tick(dt); if (!W) return null; if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.el.width = W * q; this.el.height = H * q; } const b = this.lines.box(), all = this.whole && this.count, k = all ? Math.min(W / 2 / (b[2] + 3), H / 2 / (b[3] + 3), 15) : clamp(Math.min(W, H) / 36, 9, 15); if (!this.lines.drawing) { this.k = k; this.mid = all ? [b[0], b[1]] : [0, 0]; }
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(this.k, this.k); g.translate(-this.mid[0], -this.mid[1]); const back = COLOURS[this.hue].g, G = g.createLinearGradient(b[0] - b[2], b[1] - b[3], b[0] + b[2], b[1] + b[3]); back.forEach((v, i) => G.addColorStop(i / (back.length - 1), v));
    this.lines.spots.forEach((s, i) => { if (s.set > this.T) return; const th = clamp((this.wave - s.at) / 3), a = s.a + (s.back ? Math.PI : 0), n = .29 + 1.5 * th; g.save(); g.translate(s.x, s.z); g.rotate(a); g.shadowColor = "rgba(42,20,32,.4)"; g.shadowBlur = 4; g.shadowOffsetY = 2; g.fillStyle = dye(this.hue, i); if (th > .3) { g.rotate(-a); g.translate(-s.x, -s.z); g.fillStyle = G; g.beginPath(); const c = Math.cos(a), e = Math.sin(a), P = [[-.14, -.46], [-.14 + n, -.46], [-.14 + n, .46], [-.14, .46]]; P.forEach(([x, z], j) => g[j ? "lineTo" : "moveTo"](s.x + x * c - z * e, s.z + x * e + z * c)); g.fill(); } else { g.beginPath(); g.roundRect(-.14, -.46, n, .92, .06); g.fill(); } g.restore(); }); return null;
  }
}
/** what stands there first: a heart, and in it the word that started everything */
export function hello(script: (t: string, wide: number) => number[][]): number[][] { const h: number[] = []; for (let i = 0; i <= 120; i++) { const t = (i / 120) * Math.PI * 2 - .06, s = Math.sin(t); h.push(16.4 * s * s * s, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.03); } return [h, ...script("hi", 1).map((l) => l.map((v, i) => v * .82 + (i % 2 ? .6 : .5)))]; }
