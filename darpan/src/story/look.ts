import { Vector3 } from "three";
import type { PerspectiveCamera, Scene } from "three";
import type { Shot, Stage } from "../engine/stage";
import { mix } from "./track";

/** a place of its own: the hall, a dark room with one mirror in it, a lake at night */
export interface Act { readonly scene: Scene; /** half its width, its height, how deep it is, how much light it keeps */ readonly room: [number, number, number, number]; /** something that has to be drawn first */ before?(stage: Stage, cam: PerspectiveCamera): void; /** time goes by */ tick?(t: number, dt: number, l: Look): void }

/* Everything that is different from one moment to the next. A piece of the film fills it in, eye.ts draws it. */
export class Look {
  act: Act | null = null;
  readonly shot: Shot & { at: Vector3; to: Vector3; shiftX: number; shiftY: number; roll: number } = { at: new Vector3(0, 1.5, 4.3), to: new Vector3(0, 1.5, 0), fov: 50, near: .03, far: 60, shiftX: 0, shiftY: 0, roll: 0 };
  /** brightness, colour, contrast; how much bright things glow; dark corners */ ev = 1.45; sat = 1.06; con = 1.06; glow = .08; corners = .30;
  /** where it is sharp (from the eye), and how quickly it gets soft before and behind that */ focus = 4; soft = .5;
  /** her flame: whether it burns, how much light it gives, how far from the eye, where it waits (-1 to 1), how much it listens to her finger, how large */ burn = 1; light = .8; deep = 3; restX = 0; restY = -.5; follow = 1; size = 1;
  /** a breeze that all flames feel */ wind = 0;
  /** a colour over everything */ readonly over = [0, 0, 0]; k = 0;
  /** how much a tilted phone moves the eye */ sway = .10;
  /** for the ears: the hum of a large hall, crickets, birds, water, the flame itself */ hall = 0; night = 0; birds = 0; water = 0; flutter = 1;
  /** how much of the room there is in the mirrors */ seen = 1;
  /** daylight: from the sky, from the sun, how low it stands, how far the spots have wandered */ sky = 0; sun = 0; low = .3; drift = 0;
  /** how white the sun is (noon), how much of it is really the moon, how blue the sky */ white = 0; moonlit = 0; blue = 0;
  clean(): this { const s = this.shot; s.fov = 50; s.near = .03; s.far = 60; s.shiftX = s.shiftY = s.roll = 0; this.ev = 1.45; this.sat = 1.06; this.con = 1.06; this.glow = .08; this.corners = .30; this.focus = 4; this.soft = .5; this.burn = 1; this.light = .8; this.deep = 3; this.restX = 0; this.restY = -.5; this.follow = 1; this.size = 1; this.wind = 0; this.k = 0; this.sway = .10; this.hall = this.night = this.birds = this.water = 0; this.flutter = 1; this.seen = 1; this.sky = this.sun = this.drift = this.white = this.moonlit = this.blue = 0; this.low = .3; return this; }
  eye(x: number, y: number, z: number) { this.shot.at.set(x, y, z); return this; }
  on(x: number, y: number, z: number) { this.shot.to.set(x, y, z); return this; }
  near(z: number) { this.shot.near = z; return this; }
  /** sharp where it looks */
  sharp(by = 0) { this.focus = Math.max(.02, this.shot.at.distanceTo(this.shot.to) + by); return this; }
  veil(r: number, g: number, b: number, k: number) { this.over[0] = r; this.over[1] = g; this.over[2] = b; this.k = k; return this; }
}
const KEYS = ["ev", "sat", "con", "glow", "corners", "focus", "soft", "burn", "light", "deep", "restX", "restY", "follow", "size", "wind", "k", "sway", "hall", "night", "birds", "water", "flutter", "seen", "sky", "sun", "low", "drift", "white", "moonlit", "blue"] as const;
/** from one view to another. k: 0 the first, 1 the second */
export function between(l: Look, a: Look, b: Look, k: number) { const s = l.shot, p = a.shot, q = b.shot; l.act = k < .5 ? a.act : b.act; s.at.lerpVectors(p.at, q.at, k); s.to.lerpVectors(p.to, q.to, k); s.fov = mix(p.fov, q.fov, k); s.shiftX = mix(p.shiftX, q.shiftX, k); s.shiftY = mix(p.shiftY, q.shiftY, k); s.roll = mix(p.roll, q.roll, k); for (const n of KEYS) l[n] = mix(a[n], b[n], k); for (const i of [0, 1, 2]) l.over[i] = mix(a.over[i], b.over[i], k); return l; }
/** where something may be on the screen: from the left, from the top, to the right, to the bottom, in parts of it */
export type Box = [number, number, number, number];
/** how far away one has to stand so that something so wide and so high (halves) fills this part of the screen. Moves the middle there, too */
export function fit(l: Look, aspect: number, hw: number, hh: number, box: Box, all = true) { const s = l.shot, t = Math.tan((s.fov * Math.PI) / 360); s.shiftX = box[0] + box[2] - 1; s.shiftY = 1 - box[1] - box[3]; const a = hw / (t * aspect * (box[2] - box[0])), b = hh / (t * (box[3] - box[1])); return all ? Math.max(a, b) : Math.min(a, b); }
/** the words always stand below; this is what is left for the picture */
export const free = (aspect: number): Box => (aspect < .9 ? [.03, .075, .97, .73] : aspect < 1.2 ? [.05, .07, .95, .74] : [.06, .05, .94, .77]);
