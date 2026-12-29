import { Vector3 } from "three";
import type { Shot } from "../engine/stage";
import type { Hour } from "../world/garden";
import { mix } from "./track";

/* Everything that is different from one moment to the next. A piece of the film fills it in, air.ts draws it. */
export class Look {
  readonly shot: Shot & { at: Vector3; to: Vector3; shiftX: number; shiftY: number; roll: number } = { at: new Vector3(0, 0, 2.8), to: new Vector3(), fov: 32, near: .02, far: 60, shiftX: 0, shiftY: 0, roll: 0 };
  /** between which two hours */ a: Hour = "leaf-rise"; b: Hour = "leaf-rise"; t = 0;
  /** brightness, colour, contrast; how much bright things glow; dark corners */ ev = 1; sat = 1.12; con = 1.2; glow = .10; corners = .22;
  /** where it is sharp (from the eye), and how quickly it gets soft before and behind that */ focus = 2.8; soft = .6;
  /** the garden behind: how much of it one sees, looked at more from the left or from below, the disc of the sun, its light */ open = 1.7; turnX = 0; turnY = 0; disc = .05; /** how bright that disc is; where on the screen it stands (-1 to 1), and whether that counts */ bright = 1; lampX = 0; lampY = 0; lamp = 0; sun = 1; dim = 1; key = 1;
  /** a colour over everything */ readonly over = [0, 0, 0]; k = 0;
  /** instead of the garden: the sky above the clouds, or the whole pond at sunrise */ high: "" | "above" | "pond" = "";
  /** how much a tilted phone moves the eye */ sway = .10; /** a clock of its own, in seconds: two phones that lie next to each other share the one on the wall */ clock = 0;
  /** for the ears: wind, birds, crickets, rain, a pond */ wind = .2; birds = 0; night = 0; rain = 0; pond = 0;
  clean(): this { const s = this.shot; s.fov = 32; s.near = .02; s.far = 60; s.shiftX = s.shiftY = s.roll = 0; this.a = this.b = "leaf-rise"; this.t = 0; this.ev = 1; this.sat = 1.12; this.con = 1.2; this.glow = .10; this.corners = .22; this.focus = 2.8; this.soft = .6; this.open = 1.7; this.turnX = this.turnY = 0; this.disc = .05; this.bright = 1; this.lampX = this.lampY = this.lamp = 0; this.sun = this.dim = this.key = 1; this.k = 0; this.high = ""; this.sway = .10; this.clock = 0; this.wind = .2; this.birds = this.night = this.rain = this.pond = 0; return this; }
  eye(x: number, y: number, z: number) { this.shot.at.set(x, y, z); return this; }
  on(x: number, y: number, z: number) { this.shot.to.set(x, y, z); return this; }
  /** sharp where it looks */
  sharp(by = 0) { this.focus = Math.max(.02, this.shot.at.distanceTo(this.shot.to) + by); return this; }
  veil(r: number, g: number, b: number, k: number) { this.over[0] = r; this.over[1] = g; this.over[2] = b; this.k = k; return this; }
}
const KEYS = ["ev", "sat", "con", "glow", "corners", "focus", "soft", "open", "turnX", "turnY", "disc", "bright", "lampX", "lampY", "lamp", "sun", "dim", "key", "k", "sway", "wind", "birds", "night", "rain", "pond"] as const;
/** from one view to another. k: 0 the first, 1 the second. The hours are not touched */
export function between(l: Look, a: Look, b: Look, k: number) { const s = l.shot, p = a.shot, q = b.shot; s.at.lerpVectors(p.at, q.at, k); s.to.lerpVectors(p.to, q.to, k); s.fov = mix(p.fov, q.fov, k); s.shiftX = mix(p.shiftX, q.shiftX, k); s.shiftY = mix(p.shiftY, q.shiftY, k); s.roll = mix(p.roll, q.roll, k); for (const n of KEYS) l[n] = mix(a[n], b[n], k); for (const i of [0, 1, 2]) l.over[i] = mix(a.over[i], b.over[i], k); return l; }
/** where something may be on the screen: from the left, from the top, to the right, to the bottom, in parts of it */
export type Box = [number, number, number, number];
/** how far away one has to stand so that something so wide and so high (halves) fills this part of the screen. Moves the middle there, too */
export function fit(l: Look, aspect: number, hw: number, hh: number, box: Box) { const s = l.shot, t = Math.tan((s.fov * Math.PI) / 360); s.shiftX = box[0] + box[2] - 1; s.shiftY = 1 - box[1] - box[3]; return Math.max(hw / (t * aspect * (box[2] - box[0])), hh / (t * (box[3] - box[1]))); }
/** the same as if there was no shift: what the words need stays free on a tall screen below, on a wide one at the side */
export type Side = "below" | "above" | "left" | "right";
