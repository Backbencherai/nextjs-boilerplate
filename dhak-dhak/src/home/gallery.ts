import { signal } from "@preact/signals";
import { Vector3, type Texture } from "three";
import type { World } from "../engine/stage";
import { tex } from "../engine/tex";
import type { Heart } from "../film/heart";
import { ease, knock } from "../film/track";
import { deep, type Photo } from "../photos";
import type { Portrait } from "../scenes/portrait";
import { clamp, mix } from "../shape/kit";

/* The golden frame at home. A finger turns it like a real one, and on every new side there is another photo of the two. */
export type Place = { x: number; y: number; w: number; h: number };
const FAR = 6.2, MID = .075, D = FAR; type Pic = { t: Texture | null; since: number; ask: boolean; /** what is behind the two in it */ d?: Texture | null; dSince?: number };
export class Gallery {
  /** which photo is seen */
  readonly index = signal(0); held = false; at = 0; private to = 0; private v = 0; private n = 0; private T = 0; private rest = 0; private lean = [0, 0]; private pull = [0, 0]; private pics = new Map<number, Pic>(); private blend = 1; private from = { fov: 30, x: 0, y: 0 };
  /** where on the page there is room for it */
  room: Place = { x: 0, y: 0, w: innerWidth, h: innerHeight * .7 }; readonly world: World; turned: (n: number) => void = () => {}; auto = true;
  constructor(private heart: Heart, private long: Portrait, readonly list: Photo[]) {
    const { j, portrait } = heart; j.scene.add(long.group); long.group.visible = false; long.u.uGone.value = long.u.uGrow.value = 1; this.pics.set(0, { t: portrait.u.uPhoto.value, since: -9, ask: true, d: portrait.u.uDeep.value, dSince: -9 });
    this.world = { scene: j.scene, cam: j.cam, get look() { return j.look; }, before: () => { j.light.u.uEye.value.copy(j.cam.position); } }; heart.bare = () => { long.group.visible = false; this.first(); };
  }
  private mod(i: number) { const L = this.list.length; return ((i % L) + L) % L; }
  /** the film needs its own picture back in the frame */
  private first() { const u = this.heart.portrait.u; const p = this.pics.get(0); u.uPhoto.value = p?.t ?? null; u.uPlain.value = 0; u.uFit.value.set(1, 1); this.heart.portrait.air(p?.d ?? null, deep(this.list[0].id)); }
  private get(i: number) { let p = this.pics.get(i); if (!p) { p = { t: null, since: 1e9, ask: false }; this.pics.set(i, p); } if (!p.ask) { p.ask = true; const q = p; void tex(`/photos/${this.list[i].id}.webp`, { color: false, sharp: 4 }).then((t) => { q.t = t; q.since = this.T; if (deep(this.list[i].id)) void tex(`/photos/${this.list[i].id}-d.webp`, { color: false, mips: false }).then((d) => { if (this.pics.get(i) === q) { q.d = d; q.dSince = this.T; } else d.dispose(); }).catch(() => {}); }).catch(() => { q.ask = false; }); } return p; }
  /** softly: the camera comes from where the film ended */
  enter(softly: boolean) { this.heart.leave(); this.at = this.to = Math.round(this.at); this.v = 0; this.rest = 0; const e = this.heart.j.cam.projectionMatrix.elements; if (softly) { this.from = { fov: this.heart.j.cam.fov, x: -e[8], y: -e[9] }; this.blend = 0; this.at = this.to = 0; } else this.blend = 1; this.show(); }
  /** a finger. dx in widths of the screen */
  drag(dx: number, dy: number) { this.held = true; this.rest = 0; this.at -= dx * 1.15; this.v = 0; this.pull[1] = clamp(this.pull[1] + dy * 1.2, -.35, .35); }
  drop(v: number) { if (!this.held) return; this.held = false; const n = Math.round(this.to); this.v = clamp(-v * 1.15, -9, 9); this.to = clamp(Math.round(this.at - v * .30), n - 1, n + 1); if (this.to === n && Math.abs(v) > .55) this.to = n - Math.sign(v); }
  step(d: number) { this.held = false; this.rest = 0; this.to = Math.round(this.to) + d; }
  go(i: number) { const d = this.mod(i) - this.mod(Math.round(this.to)); this.held = false; this.rest = 0; this.at = Math.round(this.at) + d - Math.sign(d || 1); this.to = Math.round(this.at) + Math.sign(d || 1); if (!d) this.at = this.to; this.show(); }
  private eye = new Vector3(0, 0, D);
  /** how the phone is held, for others who want to know */
  get leaning(): readonly number[] { return this.lean; }
  private beaten = -9;
  /** she has touched the photo: it beats once, and its lamps are glad */
  beat() { this.beaten = this.T; this.rest = 0; }
  /** from the mouse or from how the phone is held, -1 to 1 */
  tilt(x: number, y: number) { this.lean = [clamp(x, -1, 1), clamp(y, -1, 1)]; }
  private show() { this.n = Math.round(this.at); const i = this.mod(this.n); if (this.index.value !== i) { this.index.value = i; this.turned(i); } this.get(i); this.get(this.mod(i + 1)); this.get(this.mod(i - 1)); for (const [k, p] of this.pics) if (k && p.t && Math.min(this.mod(k - i), this.mod(i - k)) > 4) { p.t.dispose(); p.d?.dispose(); this.pics.delete(k); } }
  play(t: number, dt: number, calm = false): World {
    this.T = t; const { j, portrait: tall } = this.heart, { stage } = j; if (!this.held) { this.rest += dt; if (this.auto && !calm && this.rest > 9) this.step(1); const w = calm ? 14 : 7.6, z = calm ? 1 : .66; for (let k = 0, m = Math.max(1, Math.ceil(dt * 120)); k < m; k++) { const q = dt / m; this.v += (w * w * (this.to - this.at) - 2 * z * w * this.v) * q; this.at += this.v * q; } }
    if (Math.round(this.at) !== this.n) this.show(); const i = this.mod(this.n), shot = this.list[i], P = shot.long ? this.long : tall, other = shot.long ? tall : this.long, pic = this.get(i), u = P.u, a = this.at - this.n;
    for (const k of [0, 1]) this.pull[k] += ((this.held && k ? this.pull[k] : calm ? 0 : this.lean[k] * .16) - this.pull[k]) * (1 - Math.exp(-dt * 5)); j.body.visible = false; j.window.mesh.visible = false; j.light.u.uShadeOn.value = 0; other.group.visible = false; P.group.visible = true;
    const old = i === 0, r = shot.r ?? (shot.long ? 1.6625 : 720 / 1022), f = P.pic.w / P.pic.h; u.uPhoto.value = pic.t; u.uPlain.value = old ? 0 : 1; u.uFit.value.set(Math.max(1, f / r), Math.max(1, r / f)); if (Math.abs(u.uFit.value.x - 1) < .012) u.uFit.value.x = 1; if (Math.abs(u.uFit.value.y - 1) < .012) u.uFit.value.y = 1; u.uTime.value = t; u.uSeen.value = 1; u.uGrow.value = u.uGone.value = 1; u.uBeat.value = 0; u.uFill.value = pic.t ? ease.both((t - pic.since) / .9) : 0;
    // how large it may be, and where its middle is
    const H = stage.cssH, W = stage.cssW, R = this.room, ppu = Math.max(20, Math.min(R.w / 1.76, R.h / 2.56)), kl = clamp(Math.min(R.w / 2.18, R.h / 1.60) / ppu, .4, 1.5), k = shot.long ? kl : 1, fov = (Math.atan(H / ppu / 2 / D) * 360) / Math.PI, sx = ((R.x + R.w / 2) / W) * 2 - 1, sy = 1 - ((R.y + R.h / 2) / H) * 2 - (MID * k * ppu * 2) / H;
    this.blend = Math.min(1, this.blend + dt / 1.25); const b = ease.both(this.blend), g = P.group; j.shoot({ at: new Vector3(0, 0, D), to: new Vector3(0, 0, 0), fov: mix(this.from.fov, fov, b), shiftX: mix(this.from.x, sx, b), shiftY: mix(this.from.y, sy, b), sharp: D, lens: .8 });
    const slow = calm ? 0 : 1; /* in the middle of a turn it steps back, so that it never needs more room */ g.position.set(0, 0, -(shot.long ? 1.09 : .88) * k * Math.abs(Math.sin(a * Math.PI))); const q = t - this.beaten, hop = q >= 0 && q < 2.5 && !calm ? knock(q) + .7 * knock(q - .26) : 0; P.u.uGlad.value = q >= 0 && q < 4 ? Math.exp(-q * 1.3) : 0; g.scale.setScalar(k * (1 + .020 * hop)); g.rotation.set(Math.cos(t * .29) * .025 * slow + this.pull[1], Math.sin(t * .35) * .05 * slow - a * Math.PI + this.pull[0], clamp(this.v * .010, -.05, .05) * slow); g.updateMatrixWorld(true); P.air(pic.d ?? null, deep(shot.id), ease.both((t - (pic.dSince ?? 0)) / 1.2)); P.side(this.eye, t, calm);
    Object.assign(j.now, { time: t, out: 0 }); const m = j.motes.u; m.uTime.value = t; m.uOut.value = 0; m.uPx.value = 1 / stage.height; m.uClear.value.set(0, 0, .5, 1.7); j.back.u.uTime.value = t; j.light.turnEnv(Math.sin(t * .19) * .35 + .1); j.light.u.uPhotoK.value = 1 / 1.12; j.look = { exposure: 1.12, glow: .12, cut: 1.6, vignette: .5, grain: .026, fade: 1, fadeColor: [1, .95, .9], warp: 0, rush: 0 }; return this.world;
  }
}
