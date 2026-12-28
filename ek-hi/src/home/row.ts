import type { Texture } from "three";
import { light } from "../engine/light";
import { tex } from "../engine/tex";
import { ratio } from "../photos";
import type { Air } from "../story/air";
import { ray } from "../story/finger";
import { Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { DYE } from "../world/cloth";
import { heart } from "../world/faces";
import { face, Slab, srgb } from "../world/slab";
import type { Free4, Home } from "./home";

/* All our photos on the wet salt, each on a tile of its own. The one in front falls over backwards, and when it falls, the
   next one gets up. */
const T = .17, M = .085, EYE = 1.12, FOV = 34, TAN = Math.tan(FOV * Math.PI / 360), DOWN = .42;
const colours = () => [DYE.red, DYE.green, DYE.yellow, DYE.blue, DYE.pink, DYE.leaf, DYE.violet, DYE.rust];
/** how large the tile of this photo is */
const size = (id: string): [number, number] => { const r = ratio(id); return r > 1.1 ? [2.15 + 2 * M, 2.15 / r + 2 * M] : r < .6 ? [1.40 + 2 * M, 1.40 / r + 2 * M] : [1.6 + 2 * M, 1.6 / r + 2 * M]; };
/** a gold line around the picture, and a heart on the back */
const paints = new Map<string, Texture>();
function paint(w: number, h: number, back: boolean) {
  const key = `${w.toFixed(2)}${h.toFixed(2)}${back}`; let t = paints.get(key); if (t) return t; const k = 420, c = document.createElement("canvas"), W = (c.width = Math.round(w * k)), H = (c.height = Math.round(h * k)), g = c.getContext("2d")!; g.fillStyle = g.strokeStyle = "#F2C468";
  if (back) { heart(g, W / 2, H * .5, Math.min(W, H) * .16); g.fill(); g.lineWidth = k * .010; g.strokeRect(k * .11, k * .11, W - k * .22, H - k * .22); } else { g.lineWidth = k * .016; const e = k * (M - .021); g.beginPath(); g.roundRect(e, e, W - 2 * e, H - 2 * e, k * .022); g.stroke(); }
  t = face(c); paints.set(key, t); return t;
}
type Stand = { slab: Slab; w: number; h: number; id: string; k: number; tex: Texture | null };
export class Row {
  /** where one is: 0 before the first photo, .5 half way to the second */ pos: number; goal: number; free: Free4 = [84, 200, 0, 0]; private fr: Free4 | null = null; private speed = 0; private held = false; private from = 0; private l = new Look(); private z: number[] = []; private shape = ""; private pool: Stand[] = []; private pics = new Map<string, Promise<Texture>>(); private used: string[] = []; private rock = 0; private rockV = 0; private lit = new Map<string, number>(); private closed = false; /** a tile has come down, or stands again */ fell: (k: number, up: boolean) => void = () => {}; private was: number;
  constructor(readonly air: Air, readonly home: Home, readonly ids: string[], start = 0) { this.pos = this.goal = this.was = clamp(start, 0, ids.length - 1); this.near(); }
  private pic(id: string) { let p = this.pics.get(id); if (!p) { p = tex(`/photos/${id}.webp`, { mips: true, sharp: 8, ...(light ? { wide: 900 } : {}) }).then((t) => { if (this.closed) t.dispose(); else this.air.stage.gl.initTexture(t); return t; }); this.pics.set(id, p); p.catch(() => this.pics.delete(id)); } this.used = [id, ...this.used.filter((q) => q !== id)]; for (const old of this.used.splice(7)) { const q = this.pics.get(old); this.pics.delete(old); this.lit.delete(old); void q?.then((t) => t.dispose()).catch(() => {}); for (const s of this.pool) if (s.id === old) { s.id = ""; s.tex = null; } } return p; }
  /** the photos around this one are fetched before they are needed */
  private near() { const i = Math.round(this.goal); for (const k of [i, i + 1, i - 1, i + 2]) if (this.ids[k]) void this.pic(this.ids[k]).catch(() => {}); }
  /** how far away one has to stand to see all of it */
  private dist(id: string, f: Free4) { const S = this.air.stage, [w, h] = size(id), bw = 1 - (f[2] + f[3]) / S.cssW, bh = 1 - (f[0] + f[1]) / S.cssH; return Math.max(w / 2 / (TAN * S.aspect * bw * .90), h / 2 / (TAN * bh * .95)) + T / 2; }
  /** where they stand. The one that has fallen lies behind her back when she has arrived at the next one */
  private lay(f: Free4) { const key = `${this.air.stage.aspect.toFixed(3)}${f.map(Math.round).join()}`; if (key === this.shape) return; this.shape = key; let z = 0; this.z = this.ids.map((id, i) => { if (i) z -= size(this.ids[i - 1])[1] + T + this.dist(id, f) + .55; return z; }); }
  private stand(i: number): Stand {
    const id = this.ids[i], [w, h] = size(id); let s = this.pool.find((q) => q.k === i && q.id === id) ?? this.pool.find((q) => Math.abs(q.w - w) < 1e-6 && Math.abs(q.h - h) < 1e-6 && Math.abs(q.k - this.pos) > 1.6);
    if (!s) { const slab = new Slab(w, h, T, { base: DYE.red, gold: 1, front: paint(w, h, false), back: paint(w, h, true), round: .035, grain: this.air.grain }); slab.u.uPhotoBox.value.set(M / w, M / h, 1 - 2 * M / w, 1 - 2 * M / h); this.air.scene.add(slab.group); s = { slab, w, h, id: "", k: -9, tex: null }; this.pool.push(s); }
    if (s.id !== id || s.k !== i) { s.id = id; s.k = i; s.tex = null; const C = colours(), c = C[i % C.length], q = srgb(c); s.slab.u.uBase.value.copy(q); s.slab.u.uPhotoK.value = 0; const me = s; void this.pic(id).then((t) => { if (me.id === id && me.k === i) { me.tex = t; me.slab.u.uPhoto.value = t; } }).catch(() => {}); } return s;
  }
  /** a finger pulls: parts of the width of the screen, to the left is forward */
  pull(d: number) { if (!this.held) { this.held = true; this.from = Math.round(this.goal); } const n = this.ids.length - 1, want = this.from + d * .62; this.goal = want < 0 ? want * .22 : want > n ? n + (want - n) * .22 : want; }
  let(v: number) { if (!this.held) return; this.held = false; const go = this.goal - this.from; this.to(this.from + (go > .10 || (v > .5 && go > .015) ? 1 : go < -.10 || (v < -.5 && go < -.015) ? -1 : 0)); }
  to(i: number) { this.goal = clamp(Math.round(i), 0, this.ids.length - 1); this.near(); }
  /** without walking all the way */
  jump(i: number) { this.pos = this.goal = this.was = clamp(i, 0, this.ids.length - 1); this.speed = 0; this.near(); }
  get now() { return Math.round(this.goal); }
  knock(v = 1) { this.rockV += v; }
  /** the finger is on the photo that stands in front */
  under(x: number, y: number) { const i = Math.round(this.pos), s = this.pool.find((q) => q.k === i); if (!s) return false; const q = ray(this.air.cam, x, y), t = (this.z[i] + T / 2 - q.at.z) / q.d.z; if (!(t > 0)) return false; const X = q.at.x + q.d.x * t, Y = q.at.y + q.d.y * t; return Math.abs(X) < s.w / 2 && Y > 0 && Y < s.h; }
  at(t: number, dt: number): Look {
    const l = this.l.clean(), S = this.air.stage, aspect = S.aspect; void t; this.home.light(l, dt); if (!this.fr) this.fr = [...this.free]; const slow = 1 - Math.exp(-dt * 7); this.free.forEach((q, i) => { this.fr![i] += (q - this.fr![i]) * slow; }); this.lay(this.free);
    // a spring brings her there; she can hold on to it
    const w = this.held ? 16 : 4.6 + Math.min(5, Math.max(0, Math.abs(this.goal - this.pos) - 1) * 3), a = (this.goal - this.pos) * w * w - this.speed * 2 * w; this.speed += a * dt; this.pos += this.speed * dt; if (Math.abs(this.goal - this.pos) < 2e-4 && Math.abs(this.speed) < 1e-3) { this.pos = this.goal; this.speed = 0; }
    this.rockV += (-this.rock * 380 - this.rockV * 6.5) * dt; this.rock += this.rockV * dt;
    const n = this.ids.length, i = clamp(Math.floor(this.pos), 0, n - 1), f = this.pos - i, down = (k: number) => clamp((this.pos - k) / DOWN), before = clamp((this.was - Math.floor(this.was)) / DOWN), after = clamp((this.pos - Math.floor(this.pos)) / DOWN); if (Math.floor(this.was) === Math.floor(this.pos)) { if (before < 1 && after >= 1) this.fell(i, false); else if (before >= 1 && after < 1) this.fell(i, true); } this.was = this.pos;
    for (const s of this.pool) if (s.k < i || s.k > i + 1) s.slab.visible = false; const feet = this.air.ground.u; for (const q of feet.uFeet2.value) q.y = 0;
    for (const k of [i, i + 1]) { if (k >= n) continue; const s = this.stand(k), g = s.slab.group, u = down(k), th = k > i ? 1.5708 * (1 - smooth(.07, .50, f)) : Math.min(1.5708, 1.5708 * u ** 2.3) + (u >= 1 ? 0 : clamp(this.rock, -.03, .03)), z = this.z[k]; s.slab.visible = true; g.rotation.set(-th, 0, 0); g.position.set(0, (T / 2) * Math.sin(th), z - T / 2 + (T / 2) * Math.cos(th)); s.slab.sync(); if (s.tex) s.slab.u.uPhotoK.value += (1 - s.slab.u.uPhotoK.value) * (1 - Math.exp(-dt * 5)); const m = k - i; feet.uFeet.value[m].set(0, z - T / 2, s.w / 2, T / 2); feet.uFeet2.value[m].set(0, Math.max(0, 1 - th)); if (th > 1.54) { feet.uFeet.value[m].set(0, z - T - s.h / 2, s.w / 2, s.h / 2); feet.uFeet2.value[m].set(0, .8); } }
    // she stands in front of one of them, or walks on to the next
    const eye = (k: number) => { const [, h] = size(this.ids[k]), d = this.dist(this.ids[k], this.fr!), top = this.fr![0] / S.cssH, low = 1 - this.fr![1] / S.cssH, cy = 1 - top - low; return { z: this.z[k] + d, d, sy: cy - (h / 2 - EYE) / (d * TAN), h }; }, A = eye(i), B = i + 1 < n ? eye(i + 1) : A, go = smooth(.06, 1, f), z = mix(A.z, B.z, go) - Math.min(0, f) * -1.5, s = l.shot, up = Math.sin(Math.PI * clamp(f)) * .55;
    s.fov = FOV; s.near = .06; s.at.set(0, EYE + up, z); s.to.set(0, EYE + up * .5, z - 5); s.shiftX = (this.fr![2] - this.fr![3]) / S.cssW; s.shiftY = mix(A.sy, B.sy, go); const at = this.z[go < .5 ? i : Math.min(n - 1, i + 1)]; l.focus = Math.max(1, z - at); l.soft = 0; l.mid.set(0, 1, at); l.reach = 2.6; l.wide = 3.2; l.deep = 60; l.mirror = 1; l.wet = 1.1; l.sway = .045; l.air = .4; /* the sun is behind the photo */ l.glare *= smooth(.30, .55, f) * (1 - smooth(.62, .9, f)); void aspect; return l;
  }
  close() { this.closed = true; for (const s of this.pool) { this.air.scene.remove(s.slab.group); s.slab.visible = false; s.slab.drop(); } for (const p of this.pics.values()) void p.then((t) => t.dispose()).catch(() => {}); for (const q of this.air.ground.u.uFeet2.value) q.y = 0; }
}
