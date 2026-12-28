import { Vector3, type Texture } from "three";
import { finale, us } from "../content";
import { light } from "../engine/light";
import { tex } from "../engine/tex";
import { forTiles, ratio } from "../photos";
import type { Air } from "../story/air";
import { above, dive, Look, type Box } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { domino } from "../world/faces";
import { face, Slab } from "../world/slab";
import { ALL, type Carpet } from "./carpet";

/* The same morning, the same place. Twenty-two thousand tiles, and when they lie, one is still standing. */
const S = .048;
export class Last {
  readonly one: Slab; private pics: Partial<Record<"tall" | "wide", Texture>> = {}; ready = false; /** she has pushed it: seconds since then */ since = -1; /** now it stands there and waits for her */ waits = false; /** how far her finger has pushed it, radians */ push = 0; private a = new Look(); private b = new Look(); area: Box | null = null; count = 0; private spot = new Vector3();
  constructor(readonly air: Air, readonly field: Carpet, readonly x: number, readonly z: number) { this.one = new Slab(.52, 1, .16, { base: "#FFF6E4", front: face(domino(640, 1231, { lines: [us.her], ink: "#C4122F", heart: true })), grain: air.grain }); this.one.group.matrixAutoUpdate = true; this.one.visible = false; air.scene.add(this.one.group); }
  async load(aspect: number) { const wide = this.wide(aspect), k = wide ? "wide" : "tall"; if (!this.pics[k]) { const id = finale[k], t = await tex(forTiles(id), { mips: true, sharp: 8, ...(light ? { wide: 1000 } : {}) }); this.air.stage.gl.initTexture(t); this.pics[k] = t; } this.ready = true; }
  /** a tall photo stays tall on a wide screen too */
  private wide(aspect: number) { return aspect > 1 && ratio(finale.wide) > 1; }
  private lay(aspect: number) { const wide = this.wide(aspect), k = wide ? "wide" : "tall", t = this.pics[k]; if (!t) { void this.load(aspect); if (!Object.keys(this.pics).length) return; } const r = ratio(finale[k]); this.field.lay(wide ? 1.6 : .7, "photo", t ?? this.pics[wide ? "tall" : "wide"], [0, 0]); const h = this.field.half, a = h.x / h.y; this.field.tiles.u.uPicBox.value.set(0, -.018, a > r ? h.x : h.y * r, a > r ? h.x / r : h.y); }
  show(on: boolean) { this.field.visible = on; this.one.visible = on; if (!on) { this.area = null; this.field.tiles.u.uNot.value = -1; } }
  reset() { this.since = -1; this.push = 0; }
  /** p: 0 to 1; dt moves what falls by itself */
  at(p: number, l: Look, aspect: number, dt: number) {
    this.lay(aspect); const f = this.field, t = f.tiles, h = f.half, x = this.x, z = this.z, top = z - h.y - .165; t.move(x, z); t.u.uClear.value = .62; if (p < .60) this.reset(); if (p > .885 && this.since < 0) this.since = 0; if (this.since >= 0) this.since += dt;
    const run = clamp((p - .16) / .34), w = p < .16 ? -1 : mix(0, f.last, run * (1.12 - .12 * run)); t.u.uWave.value = w; const down = this.since < 0 ? 0 : clamp(this.since / .62), fell = this.since < 0 ? this.push : down < 1 ? mix(this.push, 1.5708, down * down) : 1.5708 + Math.exp(-(this.since - .62) * 9) * Math.sin((this.since - .62) * 34) * -.05, done = fell > 1.5; this.waits = p > .745 && p < .89 && this.since < 0; this.count = p < .16 ? 0 : Math.min(ALL - 1, Math.round(ALL * run)) + (done ? 1 : 0);
    // the one that stands: it falls away from everybody else
    const far = l.shot.at.y > 2.2; t.u.uNot.value = done && far ? -1 : (f.L - 1) * f.W + Math.floor(f.W / 2); this.one.visible = !(done && far); const g = this.one.group; g.position.set(x, 0, top); g.scale.setScalar(S); this.spot.set(x, 0, top); g.rotation.set(0, 0, 0); g.updateMatrix(); const c = Math.cos(fell), n = Math.sin(fell), e = .08 * S; g.rotation.x = -fell; g.position.z = top - e + (e * c); g.position.y = e * n; this.one.sync(); const feet = this.air.ground.u; feet.uFeet.value[0].set(x, top, .26 * S, .08 * S); feet.uFeet2.value[0].set(0, Math.max(0, 1 - fell)); feet.uFeet.value[1].set(x, z, h.x, h.y); feet.uFeet2.value[1].set(0, .5);
    l.a = "night"; l.b = "dawn"; l.t = smooth(0, .13, p); l.sun = l.t > .4 ? [0, mix(7, 9, smooth(.1, .5, p))] : [-9, 15]; l.moon = 1 - smooth(.2, .4, l.t); l.stars = 1; l.wet = .9 * (1 - smooth(.02, .2, p)); l.mirror = 1;
    const flat = clamp((aspect - 1.8) / .3), box: Box = aspect < .8 ? [.045, .11, .955, .74] : aspect < 1.12 ? [.10, .08, .90, .80] : [.13, .115 + .035 * flat, .87, .80 - .04 * flat], A = this.a.clean(), B = this.b.clean(); const el = mix(26, 86, smooth(.14, .46, p)); above(A, aspect, x, z, h.x, h.y, box, el, 30); A.soft = 0; A.deep = 40; A.reach = A.wide = Math.hypot(h.x, h.y) * 1.05; A.sway = .08;
    // down to the last one: as close as to the first
    const d = S * mix(4.1, 3.4, clamp((aspect - .6) / 1.1)), q = 14 * Math.PI / 180; B.shot.to.set(x, S * .40, top); B.shot.at.set(x - .30 * d, S * .40 + Math.sin(q) * d, top + Math.cos(q) * d); B.shot.fov = 34; B.focus = d; B.soft = .9; B.mid.set(x, 0, top + .1); B.reach = .16; B.wide = .30; B.deep = 6; B.sway = .10; const k = smooth(.56, .74, p) * (1 - smooth(.905, .985, p)); const m = dive(l, A, B, k); if (k > 0 && k < 1) { l.soft = .9 * smooth(.90, 1, m); l.reach = Math.max(.16, A.reach * (1 - smooth(0, .985, m))); l.wide = Math.max(.30, A.wide * (1 - smooth(0, .985, m))); l.mid.lerpVectors(A.mid, B.mid, smooth(.3, .95, m)); }
    l.shot.near = .004 + .05 * (1 - k); this.area = p > .46 && k < .04 ? this.rect(l, aspect) : null;
  }
  private rect(l: Look, aspect: number): Box { const s = l.shot, h = this.field.half, d = s.at.distanceTo(s.to), t = Math.tan((s.fov * Math.PI) / 360), w = h.x / (d * t * aspect), v = h.y / (d * t); return [(s.shiftX - w + 1) / 2, (1 - s.shiftY - v) / 2, (s.shiftX + w + 1) / 2, (1 - s.shiftY + v) / 2]; }
}
