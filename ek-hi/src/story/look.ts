import { Vector3 } from "three";
import type { Shot } from "../engine/stage";
import type { Name } from "../sky/mood";
import { mix } from "./track";

/* Everything that is different from one moment to the next. An act of the film fills it in, air.ts draws it. */
export class Look {
  readonly shot: Shot & { at: Vector3; to: Vector3; shiftX: number; shiftY: number; roll: number } = { at: new Vector3(0, 1, 4), to: new Vector3(), fov: 34, near: .02, far: 9000, shiftX: 0, shiftY: 0, roll: 0 };
  /** between which two times of day, and where the sun stands if not where it usually does (degrees to the right, degrees up) */ a: Name = "dawn"; b: Name = "dawn"; t = 0; sun: [number, number] | null = null;
  /** metres in one unit; how much water; how much of a mirror things have in it; glitter */ scale = 1; wet = 0; mirror = 0; glit = 1;
  /** what is sharp, how soft the rest, how wide a spot can get (parts of the height) */ focus = 3; soft = 0; blur = .042;
  /** the light around this point: half height and half width of the shadow picture, how far along the light, how dark */ readonly mid = new Vector3(); reach = 2; wide = 2; deep = 40; shadow = 1;
  /** white over everything, less light, a brighter sun, the moon */ white = 0; dim = 1; sunny = 1; /** the glow and the rays of a sun one looks into */ glare = 0; moon = 0; stars = 1;
  /** how much a tilted phone moves the eye, in units */ sway = .1;
  /** for the sounds: 0 near a small thing, 1 high above */ air = 0;
  clean(): this { const s = this.shot; s.fov = 34; s.near = .02; s.far = 9000; s.shiftX = s.shiftY = s.roll = 0; this.a = this.b = "dawn"; this.t = 0; this.sun = null; this.scale = 1; this.wet = this.mirror = 0; this.glit = 1; this.focus = 3; this.soft = 0; this.blur = .042; this.reach = this.wide = 2; this.deep = 40; this.shadow = 1; this.white = 0; this.dim = this.sunny = 1; this.glare = 0; this.moon = 0; this.stars = 1; this.sway = .1; this.air = 0; return this; }
  /** the near plane follows the height, so that far away things never flicker */
  near(): this { const s = this.shot; s.near = Math.max(.01, Math.min(.4, s.at.y * .06)); return this; }
}
/** where something may be on the screen: from the left, from the top, to the right, to the bottom, in parts of it */
export type Box = [number, number, number, number];
const R = Math.PI / 180;
/** looks down at a piece of ground (middle x, z, half width, half length) so that it fills this part of the screen. el: how steep, 90 straight down; az: from where */
export function above(l: Look, aspect: number, x: number, z: number, hw: number, hl: number, box: Box, el = 86, fov = 30, az = 0, y = 0) {
  const s = l.shot, t = Math.tan(fov * R / 2), bw = box[2] - box[0], bh = box[3] - box[1], e = el * R, c = Math.cos(az * R), n = Math.sin(az * R), a = Math.abs(hw * c) + Math.abs(hl * n), b = Math.abs(hw * n) + Math.abs(hl * c);
  const d = Math.max(a / (t * aspect * bw), (b * Math.sin(e)) / (t * bh)) + b * Math.cos(e) * .5; s.to.set(x, y, z); s.at.set(x - Math.sin(az * R) * Math.cos(e) * d, y + Math.sin(e) * d, z + Math.cos(az * R) * Math.cos(e) * d); s.fov = fov; s.shiftX = box[0] + box[2] - 1; s.shiftY = 1 - box[1] - box[3]; l.focus = d; l.mid.set(x, y, z); l.reach = l.wide = Math.hypot(hw, hl) * 1.06; l.deep = 30; return d;
}
/** a picture that was made for a whole screen, put into a part of it. All around it one sees more of the same place */
export function within(l: Look, box: Box) { const s = l.shot, w = box[2] - box[0], h = box[3] - box[1]; s.fov = (2 * Math.atan(Math.tan((s.fov * R) / 2) / h)) / R; s.shiftX = box[0] + box[2] - 1 + s.shiftX * w; s.shiftY = 1 - box[1] - box[3] + s.shiftY * h; l.blur *= h; return l; }
/** from one view to another. k: 0 the first, 1 the second */
export function between(l: Look, a: Look, b: Look, k: number) {
  const s = l.shot, p = a.shot, q = b.shot; s.at.lerpVectors(p.at, q.at, k); s.to.lerpVectors(p.to, q.to, k); s.fov = mix(p.fov, q.fov, k); s.shiftX = mix(p.shiftX, q.shiftX, k); s.shiftY = mix(p.shiftY, q.shiftY, k); s.roll = mix(p.roll, q.roll, k); l.focus = mix(a.focus, b.focus, k); l.soft = mix(a.soft, b.soft, k); l.blur = mix(a.blur, b.blur, k); l.mid.lerpVectors(a.mid, b.mid, k); l.reach = mix(a.reach, b.reach, k); l.wide = mix(a.wide, b.wide, k); l.deep = Math.max(a.deep, b.deep); l.wet = mix(a.wet, b.wet, k); l.mirror = mix(a.mirror, b.mirror, k); l.sway = mix(a.sway, b.sway, k); l.shadow = mix(a.shadow, b.shadow, k); return l;
}
/** from high up down to something small, or back: heights shrink by halves, not by metres. Gives how far along the straight line one is */
export function dive(l: Look, a: Look, b: Look, k: number): number {
  if (k <= 0) { between(l, a, a, 0); return 0; } if (k >= 1) { between(l, b, b, 0); return 1; } between(l, a, b, k); const s = l.shot, p = a.shot, q = b.shot, y = Math.exp(mix(Math.log(p.at.y), Math.log(q.at.y), k)), m = Math.max(0, Math.min(1, (p.at.y - y) / (p.at.y - q.at.y))), n = Math.min(1, m / .72);
  s.at.lerpVectors(p.at, q.at, m); s.at.y = y; s.to.lerpVectors(p.to, q.to, n * n * (3 - 2 * n)); s.shiftX = mix(p.shiftX, q.shiftX, m); s.shiftY = mix(p.shiftY, q.shiftY, m); l.focus = s.at.distanceTo(s.to); return m;
}
