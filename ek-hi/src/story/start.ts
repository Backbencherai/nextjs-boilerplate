import { Vector3 } from "three";
import { random } from "../lib/random";
import { Chain, COUNT, falls, FIRST, GROW, HIT, PAST, REACH, THICK, way, WIDE } from "../world/chain";
import type { Air } from "./air";
import type { Look } from "./look";
import { clamp, mix, smooth } from "./track";

/* One little "hi", and what came of it. Seconds since the push. */
const D0 = .50, SLOW = 1.107;
/** when tile k is hit, and when the last one lies */
export const hitAt = (k: number) => (D0 * (SLOW ** k - 1)) / (SLOW - 1);
export const LAST = hitAt(COUNT - 1), DOWN = 3.0, SLAM = LAST + DOWN * .985, OVER = SLAM + 1.5;
/** how many have fallen by now, as a smooth number */
export const far = (t: number) => Math.min(COUNT - 1, t <= 0 ? 0 : Math.log(1 + (t * (SLOW - 1)) / D0) / Math.log(SLOW));
/** a tower falls: for a long time nearly nothing, then all of it */
export const tower = (x: number) => { const q = clamp(x); return clamp((Math.cosh(3.6 * q) - 1) / (Math.cosh(3.6 * .985) - 1)); };
/** on the first page the words need their room: how far the tile stands from the middle of the screen (in halves of it), and how large it is */
export type Spot = { x: number; y: number; k: number };
const HERE: Spot = { x: 0, y: 0, k: 1 };
/** how many seconds a push of so many radians is ahead */
export const ahead = (push: number) => hitAt((-.34 + Math.sqrt(.1156 + (2.64 * Math.max(0, push)) / HIT)) / 1.32);
const R = Math.PI / 180, AXIS = 25 * R, O = new Vector3();
export class Start {
  readonly chain: Chain; private slammed = -1; private luck = random(5);
  constructor(words: string[], readonly air: Air, fine = 512) { this.chain = new Chain(words, air.grain, fine); this.chain.add(air.scene); this.show(false); }
  show(on: boolean) { this.chain.visible = on; if (!on) { this.air.dust.clear(); this.slammed = -1; for (const f of this.air.ground?.u.uFeet2.value ?? []) f.y = 0; } }
  /** t: seconds since the push. push: how far her finger has pushed the first one, in radians */
  at(t: number, L: Look, aspect: number, push = 0, spot = HERE) {
    const n = far(t), end = t > LAST ? tower((t - LAST) / DOWN) : 0, tilt = falls(n, end, push), wide = clamp((aspect - .6) / 1.2) * smooth(0, 1.6, t), { dust, ground } = this.air;
    // the eye grows a little later than the wave, and rests with the last one
    const late = .22, c = Math.min(COUNT - 1 + .02, n - late * smooth(0, 2, t) + .30 * smooth(COUNT - 3, COUNT - 1, n)), s = FIRST * GROW ** c; L.scale = s;
    const fin = smooth(COUNT - 4.2, COUNT - 1.35, n), dir = way(c, AXIS), az = mix(dir - 45 * R, -1.5 * R, fin), el = mix(9, 7, wide) * R, first = 1 - smooth(0, 1.4, t); L.a = L.b = "dawn"; L.sun = [0, mix(9.5, 6.4, fin)]; L.sway = .10;
    // what it looks at: between the one that falls and the one that is hit; at the end the last one alone, right in front of the sun
    const k = REACH * mix(1.10 + .10 * wide, 1.0, fin), b = dir - PAST, q = mix(k, REACH, first), look = L.shot.to.set(Math.sin(b) * q, mix(mix(mix(.52, .60, wide), mix(.74, .66, wide), fin), .50, first), -Math.cos(b) * q);
    const dist = mix(mix(3.9, 3.5, wide), mix(4.1, 3.4, wide), fin), at = L.shot.at; L.shot.fov = mix(34, 38, fin); at.set(look.x - Math.sin(az) * Math.cos(el) * dist, mix(look.y + Math.sin(el) * dist, .17, fin), look.z + Math.cos(az) * Math.cos(el) * dist);
    // the words are gone: the tile moves into the middle
    const away = 1 - smooth(.1, 1.9, t); if (away > 0) { L.shot.shiftX = spot.x * away; L.shot.shiftY = spot.y * away; const z = mix(1, spot.k, away); L.shot.fov = Math.atan(Math.tan((L.shot.fov * R) / 2) / z) * 2 / R; L.blur *= z; }
    const slam = t > SLAM ? Math.exp(-(t - SLAM) * 3.2) * Math.sin((t - SLAM) * 46) * .012 : 0; at.y += slam; look.y += slam; L.shot.near = .02; L.soft = Math.min(1, 1.25 * (FIRST / s) ** .62); L.wet = .95 * smooth(COUNT - 7, COUNT - 3, n); L.mirror = 1; L.air = n / COUNT;
    // the ones that come later push themselves up out of the salt just in time
    this.chain.set(tilt, s, AXIS, O, ground, (i) => (i < 2 ? 1 : smooth(i - 2.05, i - 1.1, n))); const cur = this.chain.tiles[Math.min(COUNT - 1, Math.floor(n + .4))].group.matrix.elements; L.focus = Math.hypot(at.x - cur[12], at.y - .5, at.z - cur[14]);
    const big = GROW ** (Math.min(COUNT - 1, Math.floor(n + .5)) - c); L.mid.set(look.x, .4, look.z); L.reach = mix(2.4, 1.7, fin) * Math.max(1, big * .8); L.wide = L.reach * 1.1; L.deep = 60;
    // first the tower hides the sun; then it is gone, and there is nothing but light
    const burst = smooth(.52, .80, end) * (t > LAST ? 1 : 0); L.dim = 1 - .07 * fin * (1 - burst); L.sunny = mix(1, .78, fin) + 1.5 * burst; L.glare = 1.5 * burst;
    if (t < this.slammed) { dust.clear(); this.slammed = -1; } dust.u.uFrom.value.copy(O); dust.u.uZoom.value = 1; dust.u.uNow.value = t; if (t >= SLAM && this.slammed < 0) {
      this.slammed = t; const a = THICK / 2, m = AXIS - PAST, u = new Vector3(Math.sin(AXIS), 0, -Math.cos(AXIS)), v = new Vector3(Math.cos(AXIS), 0, Math.sin(AXIS)), P = (q: number, w: number) => new Vector3(Math.sin(m) * REACH, 0, -Math.cos(m) * REACH).addScaledVector(u, q).addScaledVector(v, w); for (const w of [-WIDE / 2, WIDE / 2]) { const out = v.clone().multiplyScalar(Math.sign(w)); dust.slam(P(a, w), P(a + 1, w), out, SLAM, 1, 16, this.luck, 3.4); } dust.slam(P(a + 1, -WIDE / 2), P(a + 1, WIDE / 2), u, SLAM, 1.1, 12, this.luck, 3.4); dust.slam(P(a, -WIDE / 2), P(a, WIDE / 2), u.clone().negate(), SLAM, .9, 12, this.luck, 3.2);
    }
    L.white = smooth(SLAM + .35, OVER - .1, t);
  }
}
