import { LinearFilter, LinearMipmapLinearFilter, NearestFilter, NoColorSpace, Texture, VideoTexture } from "three";
import { DX, DZ } from "../act/carpet";
import { light } from "../engine/light";
import type { Air } from "../story/air";
import type { Film } from "../story/film";
import { above, between, Look, type Box } from "../story/look";
import { clamp, mix, smooth } from "../story/track";
import { cloth } from "../world/cloth";
import { face, Slab, srgb } from "../world/slab";
import { LONG } from "../world/table";
import { Tiles } from "../world/tiles";
import type { Free4, Home } from "./home";

/* A mirror made of small tiles. They come down out of the sky and stand there like a cloth; when they fall, one sees oneself
   on their backs. What the camera has caught stands in the desert afterwards, on one large tile. */
const FALL = .95, T = .13, TAN = Math.tan(17 * Math.PI / 180), M = .012;
/** width by height of a picture */
export const SHAPE = { tall: .72, wide: 1.389 };
export type Tone = number[] | null;
export class Glass {
  free: Free4 = [84, 300, 0, 0]; private fr: Free4 | null = null; private l = new Look(); private a = new Look(); private b = new Look(); private tiles!: Tiles; private hw = 1; private hl = 1; private last = 0; private z = 0; wide = false;
  private here = 0; private wave = -1; private lies = false; private once = 0; private down = 0; private up = 0; private upV = 0; private az = 0; private film3: VideoTexture | null = null; private video: HTMLVideoElement | null = null; private turned = false;
  private slab: Slab | null = null; private pic: Texture | null = null; private tip = Math.PI / 2; private tipV = 0; private stands = false; private rock = 0; private rockV = 0;
  /** what can be heard: the first tile falls, the last one lies */ told: (what: "fall" | "lies" | "stand") => void = () => {};
  constructor(readonly air: Air, readonly home: Home, readonly film: Film, wide: boolean) { this.lay(wide); }
  /** lying or standing, like the screen */
  lay(wide: boolean) {
    if (this.tiles && this.wide === wide) return; this.wide = wide; if (this.tiles) { this.air.scene.remove(this.tiles.mesh); this.tiles.drop(); } const r = wide ? SHAPE.wide : SHAPE.tall, many = light ? 2300 : 3500, W = Math.round(Math.sqrt(many * r * DZ / DX)), L = Math.round(many / W), t = (this.tiles = new Tiles(W * L, .01, this.air.grain)), pat = face(cloth(W, L, { c: ["pink", "ivory", "yellow", "ivory"], kind: "heart" })); pat.generateMipmaps = false; pat.minFilter = pat.magFilter = NearestFilter; this.hw = W * DX / 2; this.hl = L * DZ / 2; this.z = -this.hl - .75; t.u.uPat.value = pat; t.u.uPicBox.value.set(0, -.018, this.hw, this.hl); t.u.uClear.value = .66; t.u.uHigh.value = .55; const rnd = (n: number) => ((n * 7919) % 1009) / 1009; this.last = 0;
    t.fill(W * L, (n) => { const c = n % W, j = Math.floor(n / W), u = c / (W - 1), v = j / (L - 1), at = j + 9 * u + 5 * Math.sin(u * 6.3) + .7 * rnd(n + 5) + .8 * Math.sin(c * 1.3); this.last = Math.max(this.last, at); return { x: (c - (W - 1) / 2) * DX, z: -(j - (L - 1) / 2) * DZ, a: -Math.PI / 2, at, u: (c + .5) / W, v: (j + .5) / L, set: FALL * (.55 * Math.hypot(u - .5, v - .5) / .71 + .45 * rnd(n + 77)) }; });
    this.last += LONG * .5; this.air.scene.add(t.mesh); this.here = 0; this.wave = -1; if (this.film3) { t.u.uPic.value = this.film3; t.u.uPicK.value = 1; }
  }
  /** what the camera sees lies on their backs as soon as they fall */
  live(v: HTMLVideoElement, turned: boolean, tone: Tone) { this.off(); this.video = v; this.turned = turned; const q = (this.film3 = new VideoTexture(v)); q.colorSpace = NoColorSpace; q.flipY = false; q.generateMipmaps = false; q.minFilter = q.magFilter = LinearFilter; const u = this.tiles.u; u.uPic.value = q; u.uPicK.value = 1; this.tone(tone); this.away(); this.lies = true; }
  tone(m: Tone) { const u = this.tiles.u, q = m ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; u.uTone.value.set(q[0], q[1], q[2], q[4], q[5], q[6], q[8], q[9], q[10]); u.uTone0.value.set(q[3], q[7], q[11]); }
  /** they get up again */
  off() { this.lies = false; this.once = 0; }
  /** only for fun: once down and up again */
  poke() { if (this.stands) { this.rockV += .9; return "knock"; } if (this.lies || this.once || this.here < 1) return ""; this.tiles.u.uPicK.value = 0; this.once = 1; return "fall"; }
  /** a drawing becomes the large tile. fresh: it gets up now */
  photo(c: HTMLCanvasElement, base: string, fresh: boolean) {
    const r = c.width / c.height, w = r < 1.05 ? 1.62 * Math.sqrt(r) : 2.0, h = w / r, t = new Texture(c); t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true; this.air.stage.gl.initTexture(t);
    if (!this.slab || Math.abs(this.slab.size.x - w) + Math.abs(this.slab.size.y - h) > .004) { if (this.slab) { this.air.scene.remove(this.slab.group); this.slab.visible = false; this.slab.drop(); } this.slab = new Slab(w, h, T, { base, round: .024, grain: this.air.grain }); this.slab.u.uPhotoBox.value.set(M / w, M / h, 1 - 2 * M / w, 1 - 2 * M / h); this.air.scene.add(this.slab.group); }
    this.slab.u.uBase.value.copy(srgb(base)); this.slab.u.uPhoto.value = t; this.slab.u.uPhotoK.value = 1; this.pic?.dispose(); this.pic = t; if (fresh) { this.tip = Math.PI / 2; this.tipV = 0; this.up = Math.max(this.up, .55); } this.stands = true; this.off();
  }
  /** it falls over, and the small ones come back */
  away() { this.stands = false; }
  private box(f: Free4, m: number): Box { const S = this.air.stage; return [f[2] / S.cssW + m, (f[0] + 12) / S.cssH, 1 - f[3] / S.cssW - m, 1 - (f[1] + 4) / S.cssH]; }
  at(t: number, dt: number): Look {
    const l = this.l.clean(), S = this.air.stage, u = this.tiles.u, k = (v: number) => 1 - Math.exp(-dt * v); this.home.light(l, dt); l.glare = 0; if (!this.fr) this.fr = [...this.free]; this.free.forEach((q, i) => { this.fr![i] += (q - this.fr![i]) * k(7); }); const feet = this.air.ground.u; for (const q of feet.uFeet2.value) q.y = 0;
    this.here = clamp(this.here + (this.stands ? -dt / .75 : dt / 1.45), 0, 1); u.uSet.value = this.here * (FALL + .5); this.tiles.visible = this.here > 0;
    const goal = (this.lies || this.once === 1) && this.here >= 1 ? this.last : -1, was = this.wave; this.wave = goal > this.wave ? Math.min(goal, Math.max(0, this.wave) + (dt * this.last) / 1.5) : Math.max(goal, this.wave - (dt * this.last) / .55); if (was < 0 && this.wave >= 0) this.told("fall"); if (was < this.last && this.wave >= this.last) { if (this.once) this.once = 2; this.told("lies"); } if (was >= 0 && this.wave < 0) { this.once = 0; this.told("stand"); if (!this.lies) this.let(); } u.uWave.value = this.wave; this.film.rattle += ((this.wave > was + 1e-6 ? .75 : 0) - this.film.rattle) * k(10);
    // the picture of the camera may turn round while one looks at it
    const v = this.video; if (v && v.videoWidth) { const a = v.videoWidth / v.videoHeight, r = this.hw / this.hl, w = Math.min(1, r / a), h = Math.min(1, a / r), x = (1 - w) / 2, y = (1 - h) / 2; if (this.turned) u.uCut.value.set(x + w, y + h, -w, -h); else u.uCut.value.set(x, y + h, w, -h); }
    // the large one gets up, and swings a little before it stands
    this.tipV += ((this.stands ? 0 : Math.PI / 2 + .02) - this.tip) * (this.stands ? 46 : 26) * dt - this.tipV * (this.stands ? 6.4 : 1.2) * dt; this.tip += this.tipV * dt; if (this.tip > Math.PI / 2) { this.tip = Math.PI / 2; this.tipV *= -.18; } this.rockV += (-this.rock * 380 - this.rockV * 6.5) * dt; this.rock += this.rockV * dt;
    const s = this.slab, up = this.upV; this.upV += ((this.stands ? 1 : 0) - this.up) * 15 * dt - up * 7.8 * dt; this.up = clamp(this.up + this.upV * dt); this.down += ((this.lies ? 1 : 0) - this.down) * k(2.7); this.az += ((this.lies ? 0 : 7 * Math.sin(t * .22)) - this.az) * k(1.4);
    if (s) { const [w, h] = [s.size.x, s.size.y], th = this.tip + (this.stands ? clamp(this.rock, -.03, .03) : 0), on = this.up > .02 || this.stands; s.visible = on; if (on) { s.group.rotation.set(-th, 0, 0); s.group.position.set(0, (T / 2) * Math.abs(Math.sin(th)), this.z - T / 2 + (T / 2) * Math.cos(th)); s.sync(); feet.uFeet.value[0].set(0, this.z - T / 2, w / 2, T / 2); feet.uFeet2.value[0].set(0, clamp(1 - Math.abs(th))); if (th > 1.5) { feet.uFeet.value[0].set(0, this.z - T - h / 2, w / 2, h / 2); feet.uFeet2.value[0].set(0, .7); } } }
    const f = this.fr, wide = S.aspect > 1.1, A = this.a.clean(), B = this.b.clean(); above(A, S.aspect, 0, 0, this.hw, this.hl, this.box(f, wide ? .035 : .03), mix(wide ? 44 : 48, 88, smooth(0, 1, this.down)), 30, this.az); A.wet = mix(1.1, .1, this.down); A.mirror = 1 - smooth(0, .8, this.down); A.reach = A.wide = Math.hypot(this.hw, this.hl) * 1.2; A.sway = .10;
    if (this.up > 0 && s) { const [w, h] = [s.size.x, s.size.y], bw = 1 - (f[2] + f[3]) / S.cssW, bh = 1 - (f[0] + f[1]) / S.cssH, d = Math.max(w / 2 / (TAN * S.aspect * bw * .90), h / 2 / (TAN * bh * .92)) + T, eye = Math.min(1.1, h * .62), q = B.shot; q.fov = 34; q.near = .05; q.at.set(0, eye, this.z + d); q.to.set(0, eye, this.z - 4); q.shiftX = (f[2] - f[3]) / S.cssW; q.shiftY = (f[1] - f[0]) / S.cssH - (h / 2 - eye) / (d * TAN); B.focus = d; B.mid.set(0, h * .5, this.z); B.reach = Math.max(1.4, h * .8); B.wide = Math.max(2, w); B.deep = 60; B.wet = 1.1; B.mirror = 1; B.sway = .045; between(l, A, B, smooth(0, 1, this.up)); l.wet = 1.1 * Math.max(this.up, 1 - this.down); l.mirror = Math.max(this.up, A.mirror); l.shot.near = .05; } else between(l, A, A, 0);
    l.air = .35; return l;
  }
  /** the camera is no longer needed */
  private let() { this.film3?.dispose(); this.film3 = null; this.video = null; this.tiles.u.uPic.value = null; this.tiles.u.uPicK.value = 0; }
  close() { this.air.scene.remove(this.tiles.mesh); this.tiles.visible = false; this.tiles.drop(); this.let(); if (this.slab) { this.air.scene.remove(this.slab.group); this.slab.visible = false; this.slab.drop(); } this.pic?.dispose(); this.film.rattle = 0; for (const q of this.air.ground.u.uFeet2.value) q.y = 0; }
}
