import { CanvasTexture, LinearFilter, NoColorSpace, Texture, Vector3, VideoTexture } from "three";
import type { World } from "../engine/stage";
import type { Heart } from "../film/heart";
import { ease } from "../film/track";
import { Sparks } from "../scenes/sparks";
import { clamp } from "../shape/kit";
import type { Place } from "./gallery";
import { into, Seat } from "./place";
import { pulse } from "./pulse";

/* The golden frame as a mirror. First there are only golden wires in it, two people who wait to be filled in.
   When the camera opens, colour runs in from the heart, and it is whoever sits in front of it. */
const D = 6.2, UP = .075, mod = (i: number, n: number) => ((i % n) + n) % n;
export class Mirror {
  private seat = new Seat(); private T = 0; private live: { v: HTMLVideoElement; t: Texture; flip: boolean } | null = null; private own: Texture[] = []; private at = 0; private to = 0; private v = 0; private rest = 0; private fill = 0; private want = 0; private grow = 0; private flash = 9; private kick = 9; private up = 0; private sparks = new Sparks(160); private swing = -1;
  /** the picture in the frame goes away, something else is in its place */
  away = false; /** the frame has the whole screen */ full = false; tone: { rgb: readonly number[]; k: number } = { rgb: [1, 1, 1], k: 0 };
  /** drawn: this heart has the golden drawing of its two people */
  constructor(private heart: Heart, private drawn: boolean) { heart.portrait.group.add(this.sparks.mesh); this.sparks.mesh.visible = true; }
  close() { const g = this.heart.portrait.group; g.remove(this.sparks.mesh); g.position.set(0, 0, 0); this.sparks.mesh.geometry.dispose(); this.heart.portrait.u.uTone.value.set(1, 1, 1, 0); this.live?.t.dispose(); this.live = null; this.clear(); }
  private clear() { for (const t of this.own) t.dispose(); this.own = []; this.at = this.to = this.v = 0; }
  private soft(t: Texture) { t.colorSpace = NoColorSpace; t.minFilter = t.magFilter = LinearFilter; t.generateMipmaps = false; return t; }
  /** what the camera sees runs into the frame */
  camera(v: HTMLVideoElement, flip: boolean) { this.live?.t.dispose(); this.live = { v, t: this.soft(new VideoTexture(v)), flip }; this.clear(); this.fill = 0; this.want = 1; }
  /** one picture, or some that take turns. now: it was taken this moment */
  keep(list: HTMLCanvasElement[], now: boolean) { this.clear(); this.own = list.map((c) => this.soft(new CanvasTexture(c))); this.rest = 0; this.want = 1; if (!now) this.fill = 0; }
  /** only the golden wires are left */
  empty() { this.want = 0; } beat() { this.kick = 0; } snap() { this.flash = 0; }
  sparkle() { const p = this.heart.portrait.pic, w = p.w / 2 + .1, h = p.h / 2 + .1, all = (w + h) * 4; for (let i = 0; i < 150; i++) { let d = (i / 150) * all, x = -w, y = -h; for (const [a, b, l] of [[1, 0, 2 * w], [0, 1, 2 * h], [-1, 0, 2 * w], [0, -1, 2 * h]]) { const k = Math.min(d, l); x += a * k; y += b * k; d -= k; if (d <= 0) break; } this.sparks.fly(x, y, .12, this.T + Math.random() * .25, 1); } }
  /** turns once to the left and to the right, for a small film */
  show() { this.swing = 0; }
  play(t: number, dt: number, place: Place, calm: boolean, lean: readonly number[] = [0, 0]): World {
    this.T = t; this.heart.bare(); const { j, portrait: P } = this.heart, { stage } = j, u = P.u, g = P.group, l = j.light.u; j.body.visible = false; j.window.mesh.visible = false; l.uShadeOn.value = 0; g.visible = true; /* the depth belongs to the photo of the evening, a new picture has none */ P.air(null, 0); this.flash += dt; this.kick += dt; if (this.swing >= 0) this.swing += dt;
    this.grow = Math.min(1, this.grow + dt / 2.6); this.fill += clamp(this.want - this.fill, -dt / .7, dt / 1.7); const n = this.own.length; if (n > 1) { this.rest += dt; if (this.rest > 2.3) { this.rest = 0; this.to++; } for (let k = 0, m = Math.max(1, Math.ceil(dt * 120)); k < m; k++) { const q = dt / m; this.v += (58 * (this.to - this.at) - 10.6 * this.v) * q; this.at += this.v * q; } }
    const i = Math.round(this.at), a = this.at - i, L = this.live, f = P.pic.w / P.pic.h, r = n ? f : L && L.v.videoWidth ? L.v.videoWidth / L.v.videoHeight : f, fx = Math.min(1, f / r), fy = Math.min(1, r / f), k = ease.both(this.fill);
    u.uPhoto.value = n ? this.own[mod(i, n)] : (L?.t ?? u.uPhoto.value); u.uFit.value.set(!n && L?.flip ? -fx : fx, fy); u.uTone.value.set(this.tone.rgb[0], this.tone.rgb[1], this.tone.rgb[2], n ? 0 : this.tone.k); u.uPlain.value = this.drawn ? 0 : 1; u.uFill.value = k; u.uGrow.value = this.drawn ? ease.both(this.grow) : 0; u.uGone.value = clamp((this.fill - .55) / .45, 0, 1); u.uTime.value = t; u.uSeen.value = 1; const p = calm ? .4 : pulse(t, 72); u.uBeat.value = (.35 + .75 * p) * (1 - k);
    const R = this.seat.at(this.full ? { x: 0, y: stage.cssH * .05, w: stage.cssW, h: stage.cssH * .90 } : place, stage, dt), c = into(stage, R, 1.76, 2.56, D, UP), kick = this.kick < .7 ? Math.sin((this.kick / .7) * Math.PI) * Math.exp(-this.kick * 3.4) : 0; j.shoot({ at: new Vector3(0, 0, D), to: new Vector3(0, 0, 0), fov: c.fov, shiftX: c.shiftX, shiftY: c.shiftY, sharp: D, lens: .6 });
    this.up += ((this.away ? 1 : 0) - this.up) * (1 - Math.exp(-dt * 5.5)); const free = calm ? 0 : 1 - .75 * k * (n ? 0 : 1), s = this.swing; g.position.set(0, this.up * (stage.cssH / c.ppu) * .9, 0); g.scale.setScalar(1 + kick * .030); g.rotation.set((Math.cos(t * .29) * .025 + lean[1] * .12) * free, (Math.sin(t * .35) * .06 + lean[0] * .18) * free - a * Math.PI + (s >= 0 ? Math.sin(Math.min(1, s / 5.2) * Math.PI * 2) * .42 * Math.min(1, s / .6) : 0), clamp(this.v * .008, -.04, .04)); g.updateMatrixWorld(true);
    this.sparks.u.uTime.value = t; this.sparks.u.uPx.value = 1 / stage.height; Object.assign(j.now, { time: t, out: 0 }); const m = j.motes.u; m.uTime.value = t; m.uOut.value = 0; m.uPx.value = 1 / stage.height; m.uClear.value.set(0, 0, .5, 1.7); j.back.u.uTime.value = t; j.light.turnEnv(Math.sin(t * .19) * .35 + .1 + (s >= 0 ? s * .22 : 0)); l.uPhotoK.value = 1 / 1.12; const w = this.flash < .7 ? Math.exp(-this.flash * 6.5) : 0;
    j.look = { exposure: 1.12, glow: .12, cut: 1.6, vignette: .5, grain: .026, fade: 1 - (calm ? w * .35 : w * .92), fadeColor: [1, .96, .90], warp: 0, rush: 0 }; return { scene: j.scene, cam: j.cam, look: j.look, before: () => { l.uEye.value.copy(j.cam.position); } };
  }
}
