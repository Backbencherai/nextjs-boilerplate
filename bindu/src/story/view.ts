import { Vector3, Vector4 } from "three";
import type { Glass } from "../engine/lens";
import type { Stage } from "../engine/stage";
import type { Table } from "../world/world";
import { mix, smooth } from "./script";

/* Where the camera stands, and everything about its lens and the light in one picture. */
export type View = { at: Vector3; to: Vector3; fov: number; roll: number; sx: number; sy: number; /** what is sharp */ sharp: Vector3; /** how open the lens is */ open: number; ex: number; sat: number; con: number; glow: number; corners: number; /** what the sun looks at */ mid: Vector3; reach: number; tall: number; fade: Vector4; /** the light: the sun, everything else, the wall behind low down and higher up, how much of the tree's shadow */ sun: Vector3; fill: Vector3; low: Vector3; high: Vector3; leaf: number; /** from which distance on things melt into the light */ haze: number };
export const DAY = { sun: new Vector3(7.6, 6.5, 4.95), fill: new Vector3(1.9, 1.9, 1.9), low: new Vector3(4.6, 4.15, 3.4), high: new Vector3(3.9, 3.75, 3.4), leaf: .62 };
export const view = (o: Partial<View> = {}): View => ({ at: new Vector3(0, 6, 14), to: new Vector3(0, 1, 0), fov: 28, roll: 0, sx: 0, sy: 0, sharp: new Vector3(0, 1, 0), open: .6, ex: .2, sat: 1.1, con: 1.25, glow: .06, corners: .10, mid: new Vector3(), reach: 24, tall: 10, fade: new Vector4(0, 0, 0, 0), sun: DAY.sun.clone(), fill: DAY.fill.clone(), low: DAY.low.clone(), high: DAY.high.clone(), leaf: DAY.leaf, haze: 170, ...o });
const RGB = ["sun", "fill", "low", "high"] as const;
const NUM = ["fov", "roll", "sx", "sy", "open", "ex", "sat", "con", "glow", "corners", "reach", "tall", "leaf", "haze"] as const;
export const copy = (to: View, v: View) => { to.at.copy(v.at); to.to.copy(v.to); to.sharp.copy(v.sharp); to.mid.copy(v.mid); to.fade.copy(v.fade); for (const k of RGB) to[k].copy(v[k]); for (const k of NUM) to[k] = v[k]; return to; };
/** a becomes b */
export function blend(out: View, a: View, b: View, t: number): View {
  // the eye flies on a bow: the distance to what it looks at changes evenly
  out.to.lerpVectors(a.to, b.to, t); const p = a.at.clone().sub(a.to), q = b.at.clone().sub(b.to), m = Math.max(.1, p.length()), n = Math.max(.1, q.length()), l = Math.exp(mix(Math.log(m), Math.log(n), t)), y0 = Math.atan2(p.x, p.z); let y1 = Math.atan2(q.x, q.z); if (y1 - y0 > Math.PI) y1 -= Math.PI * 2; if (y0 - y1 > Math.PI) y1 += Math.PI * 2; const y = mix(y0, y1, t), e = mix(Math.asin(p.y / m), Math.asin(q.y / n), t); out.at.set(Math.sin(y) * Math.cos(e) * l, Math.sin(e) * l, Math.cos(y) * Math.cos(e) * l).add(out.to);
  out.sharp.lerpVectors(a.sharp, b.sharp, t); out.mid.lerpVectors(a.mid, b.mid, t); out.fade.lerpVectors(a.fade, b.fade, t); for (const k of RGB) out[k].lerpVectors(a[k], b[k], t); for (const k of NUM) out[k] = mix(a[k], b[k], t); return out;
}
export type Frame = { /** the middle of what has to be seen, and how wide and high it is */ mid: Vector3; w: number; h: number; /** from which side (0: from the front), and from how high up (radians) */ yaw?: number; pitch?: number; fov?: number; /** the part of the screen that belongs to the words, at the top and at the bottom */ top?: number; bottom?: number; left?: number; right?: number };
/** stands exactly so far away that everything fits, on any screen */
export function frame(v: View, f: Frame, aspect: number): View {
  const fov = (v.fov = f.fov ?? 28), t = Math.tan((fov * Math.PI) / 360), top = f.top ?? .3, bottom = f.bottom ?? .08, left = f.left ?? .04, right = f.right ?? .04, yaw = f.yaw ?? 0, pitch = f.pitch ?? .4;
  const d = Math.max(f.h / (2 * t * (1 - top - bottom)), f.w / (2 * t * aspect * (1 - left - right))); v.to.copy(f.mid); v.at.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(f.mid); v.sy = bottom - top; v.sx = left - right; v.sharp.copy(f.mid); v.mid.copy(f.mid); return v;
}
/** the camera crew: from one view to the next, while both of them may still move */
export class Crew {
  readonly now = view(); private from = view(); private to: (v: View) => void; private t = 1; private T = 1; private out = view(); private shape: (t: number) => number = smooth; /** the finger and the tilt of the phone move the eye a little */ readonly lean = [0, 0]; leaning = 1;
  constructor(first: (v: View) => void) { this.to = first; first(this.now); }
  /** every picture starts with a plain day */
  private plain(v: View) { const f = view(); copy(v, f); return v; }
  /** T seconds to get there. 0: a cut */
  go(to: (v: View) => void, T = 2, shape: (t: number) => number = smooth) { copy(this.from, this.now); this.to = to; this.t = T > 0 ? 0 : 1; this.T = Math.max(1e-3, T); this.shape = shape; }
  get still() { return this.t >= 1; }
  tick(dt: number) { this.t = Math.min(1, this.t + dt / this.T); const k = this.shape(this.t); this.to(this.plain(this.out)); if (k >= 1) copy(this.now, this.out); else blend(this.now, this.from, this.out, k); return this.now; }
}
const side = new Vector3(), up = new Vector3(0, 1, 0), eye = new Vector3();
/** sets up everything for this picture */
export function shoot(stage: Stage, t: Table, g: Glass, v: View, lean: readonly number[] = [0, 0], much = 1) {
  const d = eye.copy(v.at).sub(v.to), l = d.length(); side.crossVectors(up, d).normalize(); eye.addScaledVector(side, lean[0] * l * .07 * much); eye.y += lean[1] * l * .045 * much; eye.add(v.to);
  stage.shoot(t.cam, { at: eye, to: v.to, fov: v.fov, roll: v.roll, shiftX: v.sx, shiftY: v.sy, near: Math.max(.25, l * .04), far: 1400 });
  const dir = v.to.clone().sub(eye).normalize(), f = t.shared.uFocus.value as number[], z = v.sharp.distanceTo(eye); void dir; f[0] = z; f[1] = v.open; f[2] = f[3] = 1;
  g.grade.set(v.ex, v.sat, v.con); (t.shared.uEye.value as Vector3).copy(g.grade); g.glow = v.glow; g.corners = v.corners; g.fade.copy(v.fade); t.mid.copy(v.mid); t.reach = v.reach; t.tall = v.tall; const u = t.sun.u; u.uSunC.value.copy(v.sun); u.uFill.value.copy(v.fill); const air = u.uAir.value; air[0].set(v.low.x, v.low.y, v.low.z, v.haze); air[1].set(v.high.x, v.high.y, v.high.z, air[1].w); u.uLeaf.value.y = v.leaf;
}
