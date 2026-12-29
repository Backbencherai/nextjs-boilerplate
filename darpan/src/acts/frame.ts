import type { PerspectiveCamera, Texture } from "three";
import type { Stage } from "../engine/stage";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { Frame } from "../world/frame";
import type { HallAct } from "./hall";

const FOV = 40, TAN = Math.tan((FOV * Math.PI) / 360), /** how far the frame is from the eye, where it hangs */ FAR = 1.5, Y = 1.50, Z = 2.75;
/* The photos hang in the hall, one at a time. Every half turn shows the next side: a photo, what is written on its back, the
   next photo, and so on. In half turns: 2n is the photo number n, 2n+1 its back. */
export class FrameAct implements Act {
  readonly scene; readonly room; readonly frame: Frame; /** where it is, where it wants to be, how quickly it turns */ a = 0; goal = 0; v = 0; held = false; private swing = 0; private sv = 0; private was = 0; /** how close she stands: 0 the frame hangs in front of her, 1 right in front of the photo */ close = 0; /** 1: it has been pulled up out of the picture; how much of the photo has come up in the glass */ lift = 0; clear = 1;
  /** what is left of the screen: above, below, left, right (px) */ box = [0, 0, 0, 0]; /** width by height of every photo */ ratio: (n: number) => number = () => .705; /** the photos, and what is written on their backs */ photo: (n: number) => Texture | null = () => null; back: (n: number) => Texture | null = () => null; last = 0; /** it has just passed a half turn */ passed: ((side: number) => void) | null = null;
  constructor(readonly eye: Eye, readonly hall: HallAct) { this.scene = hall.scene; this.room = [hall.room[0], hall.room[1], hall.room[2], .15] as [number, number, number, number]; this.frame = new Frame({ ...eye.light, ...hall.hall.probe.u, uSoft: { value: 1.5 }, uLow: { value: 0 } } as never, { relief: hall.relief, grain: hall.grain }); }
  /** half the photo, and how wide the frame is, so that it fills what is left */
  private size(n: number) { const { cssH: H } = this.eye.stage, m = (FAR * TAN * 2) / H, [t, b, l, r] = this.box, W = Math.max(.05, ((this.eye.stage.cssW - l - r) * m) / 2), h = Math.max(.05, ((H - t - b) * m) / 2), F = Math.min(W, h) * .135, q = this.ratio(n), y = Math.min(h - F * 1.75, (W * .965 - F) / q); return [y * q, y, F] as const; }
  /** a lamp of its own, above her left shoulder */ readonly lamp = [-.58, 2.05, .95, .34];
  tick(t: number, dt: number, l: Look) { this.hall.tick(t, dt, l); const [x, y, z, w] = this.lamp; this.eye.light.uFire.value[1].set(x, y, Z + z, w); this.eye.light.uFire.value[2].w *= .4; this.eye.light.uFire.value[3].w *= .4; this.frame.pose(0, Y + this.lift * 1.5, Z, this.turn(t), this.swing + .0055 * Math.sin(t * .71), .004 * Math.sin(t * .53)); if (this.frame.hook.parent !== this.scene) this.scene.add(this.frame.hook); this.frame.hook.visible = true; }
  private turn(t: number) { return -this.a * Math.PI + .035 * Math.sin(t * .43); }
  /** it turns, swings and gets the size of the photo that is in it */
  private move(t: number, dt: number) { const u = this.frame.u;
    if (!this.held) { const d = Math.min(.05, dt), k = 30, c = 7.6; this.v += (-(this.a - this.goal) * k - this.v * c) * d; this.a += this.v * d; } const i = Math.floor(this.a / 2 + 1e-6), f = this.a - 2 * i, side = Math.round(this.a); if (side !== this.was) { this.passed?.(side); this.was = side; }
    const n = clamp(Math.round(this.a / 2), 0, this.last), p = this.photo(n); u.uPhoto.value = p ?? this.photo(clamp(i, 0, this.last)); u.uShow.value.x = p ? this.clear : 0; u.uBack.value = this.back(clamp(i, 0, this.last)); u.uShow.value.z = 1;
    const A = this.size(clamp(i, 0, this.last)), B = this.size(clamp(i + 1, 0, this.last)), m = smooth(1.12, 1.78, f); u.uSize.value.set(mix(A[0], B[0], m), mix(A[1], B[1], m), mix(A[2], B[2], m), mix(A[2], B[2], m) * .20);
    // it hangs on a chain, and whoever turns it makes it swing a little
    this.sv += (-(this.swing - this.eye.lean[0] * -.030) * 14 - this.sv * 1.5 + this.v * .028 * Math.sin(this.a * Math.PI + .6)) * Math.min(.05, dt); this.swing += this.sv * Math.min(.05, dt); u.uShow.value.w = smooth(.05, .40, Math.abs(Math.sin(this.turn(t))));
  }
  /** the eye in front of it */
  look(l: Look, now: number, dt: number) { this.move(now, dt); const s = this.eye.stage, [t, b, le, r] = this.box, A = s.aspect, H = this.hall.hall; l.act = this; l.shot.fov = FOV; H.come(99); H.lamps.on.fill(1); H.mirror.u.uTurn.value.z = -1; const u = this.frame.u.uSize.value, F = u.z, drop = F * .72, k = this.close, near = ((Math.min(1.55 * A, 1.55) / 1.97) * u.x) / (TAN * A), d = mix(FAR, near, k), free = 1 - k;
    l.shot.shiftX = ((le - r) / s.cssW) * free; l.shot.shiftY = ((b - t) / s.cssH) * free; l.eye(0, Y + drop * free + u.y * .029 * k, Z + d).on(0, Y + drop * free + u.y * .029 * k, Z).sharp(-.004); l.soft = .85; l.deep = d - mix(.30, .12, k); l.shot.near = .03; l.light = .10; l.burn = 1; l.seen = 4.5; l.ev = 1.42; l.sat = 1.08; l.glow = .10; l.corners = .34; l.sway = .42; l.hall = .7; l.follow = .12;
    // the flame waits beside the lower corner, where nobody looks out of the picture
    const T = TAN * l.deep; l.restX = l.shot.shiftX + ((u.x + F * 1.05) * (l.deep / d)) / (T * A); l.restX = Math.min(l.restX, .90); l.restY = l.shot.shiftY + ((-u.y - F * 1.0 - drop) * (l.deep / d)) / T; return l; }
  end() { this.lift = 0; this.clear = 1; this.frame.hook.visible = false; this.frame.hook.parent?.remove(this.frame.hook); }
  before(stage: Stage, cam: PerspectiveCamera) { this.hall.before(stage, cam); }
}
