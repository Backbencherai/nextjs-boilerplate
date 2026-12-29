import { Euler, Matrix4, Quaternion, Vector3, type IUniform, type Texture } from "three";
import { HIT, Shards, type Shard } from "../world/shards";
import type { Box, Look } from "./look";
import { clamp, ease, mix, smooth } from "./track";

/* What the pieces of the broken mirror do. Scrolling is the time: forwards it breaks, further on it mends. In between every
   larger piece has a place of its own on the screen, so that none of them hides another. */
const E = new Euler(), Q = new Quaternion(), Q2 = new Quaternion(), P = new Vector3(), H = new Vector3(), T = new Vector3(), AX = new Vector3();
export const CRACK = .108, FLY = .125, FREE = .475, MEND = .685, GOLD = .79;
type Slot = { x: number; y: number; r: number; d: number };
export class Breaking {
  readonly shards: Shards; private order: readonly number[]; private slots: Slot[] = []; private box = ""; /** the one she has touched */ private picked = -1; private near = 0; private since = 99; private readonly seen: { x: number; y: number; r: number }[];
  constructor(light: Record<string, IUniform>, grain: Texture, across: number, down: number, many: number) { this.shards = new Shards(light, grain, across, down, many); this.order = this.shards.order; this.seen = this.shards.list.map(() => ({ x: 9, y: 9, r: 0 })); }
  reset() { this.picked = -1; this.near = 0; this.since = 99; }
  /** the places on the screen for this shape of it. All in parts of its height */
  private lay(A: number, box: Box) {
    const key = `${A.toFixed(3)}|${box}`; if (key === this.box) return; this.box = key; const L = this.shards.list, tall = A < 1.2, C = tall ? 3 : 4, R = tall ? 5 : 4, [x0, y0, x1, y1] = box, w = ((x1 - x0) * A) / C, h = (y1 - y0) / R, mx = ((x0 + x1) / 2) * A, my = (y0 + y1) / 2, free: { x: number; y: number; r: number }[] = [];
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { if (tall ? j === 2 && i === 1 : (j === 1 || j === 2) && (i === 1 || i === 2)) continue; const l = L[this.order[free.length % this.order.length]].luck, in_ = tall ? 0 : j % 2 ? .22 : -.22; free.push({ x: x0 * A + (i + .5 + in_ * .5 + (l[0] - .5) * .14) * w, y: y0 + (j + .5 + (l[1] - .5) * .16) * h, r: Math.min(w, h) * (.44 + .10 * l[2]) }); }
    // whoever is on the left goes to the left
    const angle = (x: number, y: number) => Math.atan2(y, x), hero = this.order.slice(0, free.length).sort((a, b) => angle(L[a].x, L[a].y) - angle(L[b].x, L[b].y)); free.sort((a, b) => angle(a.x - mx, my - a.y) - angle(b.x - mx, my - b.y));
    this.slots = L.map((s: Shard) => ({ x: mx + (s.luck[0] - .5) * (x1 - x0) * A * 1.5, y: my - (s.luck[1] - .5) * 1.25 * (y1 - y0), r: 0, d: .66 + .30 * s.luck[2] })); hero.forEach((i, k) => (this.slots[i] = { ...free[k], d: .44 + .12 * L[i].luck[3] }));
  }
  /** home: where the mirror is; box: what part of the screen belongs to the picture */
  pose(l: Look, A: number, home: Matrix4, size: number, p: number, t: number, dt: number, box: Box) {
    const S = this.shards, s = l.shot, tan = Math.tan((s.fov * Math.PI) / 360), D = s.at.z - s.to.z; const top: Box = A < 1.2 ? box : [box[0] + .01, .115, box[2] - .02, box[3] - .01]; this.lay(A, top); S.bed.copy(home); S.mesh.visible = true; this.since += dt; if (this.since > 3.4 || p < FLY + .03 || p > MEND) this.picked = this.near < .02 ? -1 : this.picked; const want = this.picked >= 0 && this.since < 3 && p > FLY + .03 && p < MEND ? 1 : 0; this.near += (want - this.near) * (1 - Math.exp(-dt * 7));
    // from a place on the screen (in parts of its height) and a distance to a place in the room
    const at = (x: number, y: number, d: number, to: Vector3) => to.set(s.at.x + ((x / A) * 2 - 1 - s.shiftX) * tan * A * d, s.at.y + (1 - 2 * y - s.shiftY) * tan * d, s.at.z - d), mx = ((box[0] + box[2]) / 2) * A, my = (box[1] + box[3]) / 2, Rc = Math.min((box[2] - box[0]) * A, box[3] - box[1]) * .455, tall = A < 1.2, hall = Q2.setFromRotationMatrix(home).clone(), free = ease.both(clamp((p - FREE) / .07));
    S.list.forEach((c, i) => {
      const hit = Math.hypot(c.x - HIT[0], c.y - HIT[1]), fly = ease.out(clamp((p - FLY - .04 * hit) / (i ? .15 : .10)), i ? 3 : 2), back = ease.both(clamp((p - MEND - .035 * (1.4 - hit)) / .085)), out = fly * (1 - back), o = this.slots[i]; H.set(c.x, c.y, 0).applyMatrix4(home); Q.copy(hall); P.copy(H); let k = size, own = 0;
      if (out > 0 && i) {
        // out into the room, and turning on the way
        const more = .93 + .13 * clamp((p - .25) / .225), d = D * o.d * (1 - .2 * free), sway = Math.sin(t * .5 + i * 1.7) * .010; let X = (o.x - mx) * more + sway, Y = (o.y - my) * more + Math.cos(t * .43 + i) * .008;
        // the middle is free: all others leave it, and they leave the words alone, too
        if (free > 0) { const f = Math.hypot(X, Y) || 1, far = Math.max(f * 2.1, Rc * 1.16 + (o.r || .03) * 1.3); let u = (X / f) * far, v = (Y / f) * far; if (tall ? my + v > .60 : mx + u < .92) { if (tall) v += .75; else u -= 1.5; } X = mix(X, u, free); Y = mix(Y, v, free); } at(mx + X, my + Y, d, T); P.lerp(T, out); const full = ((o.r || .008 + .020 * c.luck[3]) * 2 * tan * d) / c.r; k = mix(size, full, out);
        const once = (back > 0 ? 1 - back : fly) * Math.PI * 2 * (o.r ? 1 : 2 + Math.floor(c.luck[2] * 2)), calm = o.r ? .55 : 1.8; AX.set(c.luck[0] - .5, c.luck[1] - .5, (c.luck[2] - .5) * .6).normalize(); Q2.setFromAxisAngle(AX, once); E.set(((c.luck[1] - .5) * calm + Math.sin(t * .7 + i * 2.1) * .14) * out, ((c.luck[0] - .5) * calm + Math.cos(t * .6 + i * 1.3) * .16) * out, (c.luck[3] - .5) * calm * .8 * out); Q.multiply(Q2).multiply(Q2.setFromEuler(E)); own = smooth(.12, .5, out);
      } else if (!i && out > 0) { const d = D * mix(.56, .80, free); k = mix(size, size * .56 * (tall ? .62 : .82), out); at(mx, my, d, T); P.lerp(T, out); E.set(Math.sin(t * .5) * .06 * out, (Math.cos(t * .41) * .10 + .12 * (1 - free)) * out, .03 * Math.sin(t * .3) * out); Q.multiply(Q2.setFromEuler(E)); k = mix(k, (Rc * 2 * tan * d) / .60, out * free); }
      if (i === this.picked && this.near > .001) { const n = ease.both(this.near), d = D * .30; at(mx, my, d, T); P.lerp(T, n); k = mix(k, (Math.min((box[2] - box[0]) * A, box[3] - box[1]) * .50 * 2 * tan * d) / c.r, n); E.set(Math.sin(t * .9) * .05, Math.cos(t * .8) * .07, 0); Q.slerp(Q2.setFromEuler(E), n); own = 1; }
      S.put(i, P, k, Q, own); const z = s.at.z - P.z, v = this.seen[i]; v.x = (((P.x - s.at.x) / (tan * A * z) + s.shiftX) * .5 + .5) * A; v.y = .5 - ((P.y - s.at.y) / (tan * z) + s.shiftY) * .5; v.r = (c.r * k) / (2 * tan * z);
    });
    S.u.uGo.value.x = p < CRACK ? -1 : mix(-.05, 1.8, clamp((p - CRACK) / .014)); S.u.uGo.value.y = p < GOLD ? -1 : mix(0, 1.9, clamp((p - GOLD) / .085)); S.u.uGo.value.w = l.deep * .055;
    /* what the eye looks at: the glass, the pieces around it, the one in the middle, the one she took */
    const flown = smooth(FLY + .02, FLY + .12, p) * (1 - smooth(MEND + .02, MEND + .09, p)), sharp = mix(D, mix(D * .50, D * .80, free), flown); l.focus = mix(sharp, D * .30, this.near); l.soft = mix(1.0, mix(.42, .9, free), flown); const k = free * (1 - ease.both(clamp((p - MEND) / .08))); l.restX = mix(l.restX, ((mx + Rc * .72) / A) * 2 - 1, k); l.restY = mix(l.restY, 1 - 2 * (my + Rc * (tall ? 1.34 : 1.0)), k);
    // on a phone the flame waits small below the pieces
    if (tall) { const low = flown * (1 - free); l.restX = mix(l.restX, 0, low); l.restY = mix(l.restY, -.535, low); l.size = 1 - .4 * low; }
  }
  /** x, y: in parts of the height, from the upper left corner */
  tap(x: number, y: number, p: number): "take" | "back" | null { if (p < FLY + .05 || p > MEND) return null; if (this.picked >= 0 && this.since < 3) { this.since = 9; return "back"; } let best = -1, far = 1.25; this.seen.forEach((v, i) => { if (!i || !this.slots[i]?.r) return; const d = Math.hypot(v.x - x, v.y - y) / v.r; if (d < far) { far = d; best = i; } }); if (best < 0) return null; this.picked = best; this.since = 0; this.near = Math.min(this.near, .05); return "take"; }
  get held() { return this.near; }
}
