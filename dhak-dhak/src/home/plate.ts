import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector3, type Mesh, type Texture } from "three";
import { jewel } from "../engine/jewel";
import { Rig } from "../engine/rig";
import type { World } from "../engine/stage";
import type { Heart } from "../film/heart";
import { ease } from "../film/track";
import type { Sig, Who } from "../lib/ink";
import { clear, FIELD, H, name, run, spot, W, words, type Words } from "../pages/sign/engrave";
import { Sparks } from "../scenes/sparks";
import { PIC } from "../shape/frame";
import { mix } from "../shape/kit";
import type { Model } from "../shape/pack";
import type { Place } from "./gallery";
import { into, Seat } from "./place";

/* A plate of real gold hangs in the frame instead of a photo, and two people write their names into it. */
const D = 6.2, UP = .075, LIFE = 40, X = (px: number) => (px / W - .5) * PIC.w, Y = (py: number) => (.5 - py / H) * PIC.h;
/** what the page asks of a plate, however it is drawn */
export interface Golden { zoom: number; who: Who; open(o: Words): void; text(o: Words): void; close(): void; names(list: Partial<Record<Who, Sig>>, text: Record<Who, string>, fresh?: Who[]): number; write(who: Who, s: number[], from: number): void; again(draw: () => void): void; gleam(): void; find(cx: number, cy: number, who: Who): [number, number]; play(t: number, dt: number, room: Place, calm: boolean, lean?: readonly number[]): World | null }
export class Plate implements Golden {
  private rig: Rig; private mesh: Mesh; private sparks = new Sparks(); private g1: CanvasRenderingContext2D; private g2: CanvasRenderingContext2D; private t1: CanvasTexture; private t2: CanvasTexture; private old: { w: Texture | null; p: Texture | null; on: number; at: number[] } | null = null;
  private seat = new Seat(); private near = 0; private T = 0; private born = 0; private now = 0; private runs: { who: Who; sig: Sig; text: string; from: number; at: number; len: number }[] = []; private shine = 9;
  /** 1: she is writing, and the place for her name is as large as the screen allows */
  zoom = 0; who: Who = "b"; private y = 0;
  constructor(private heart: Heart, model: Model) {
    const make = (h: number) => { const c = document.createElement("canvas"); c.width = W; c.height = h; return c.getContext("2d")!; }; this.g1 = make(H); this.g2 = make(FIELD.h); this.t1 = new CanvasTexture(this.g1.canvas); this.t2 = new CanvasTexture(this.g2.canvas); this.t1.colorSpace = this.t2.colorSpace = NoColorSpace; this.t1.anisotropy = 4; this.t1.minFilter = LinearMipmapLinearFilter; this.t2.minFilter = LinearFilter; this.t2.generateMipmaps = false;
    this.rig = new Rig(model); this.rig.done(); const { j, portrait } = heart; this.mesh = jewel(this.rig, j.light, { shadow: false }); this.mesh.visible = false; portrait.group.add(this.mesh, this.sparks.mesh); clear(this.g2);
  }
  open(o: Words) { const u = this.heart.j.light.u; if (!this.old) this.old = { w: u.uWords.value, p: u.uPrint.value, on: u.uWordsOn.value, at: u.uWordsAt.value.toArray() }; words(this.g1, o); this.t1.needsUpdate = this.t2.needsUpdate = true; u.uWords.value = this.t1; u.uPrint.value = this.t2; u.uPick.value.set(0, 1 - (FIELD.y + FIELD.h) / H, 1, FIELD.h / H); this.mesh.visible = this.sparks.mesh.visible = true; this.heart.portrait.group.children[0].visible = false; }
  text(o: Words) { words(this.g1, o); this.t1.needsUpdate = true; }
  close() { const u = this.heart.j.light.u, o = this.old; if (!o) return; this.old = null; u.uWords.value = o.w; u.uPrint.value = o.p; u.uWordsOn.value = o.on; u.uWordsAt.value.fromArray(o.at); u.uPick.value.set(0, 0, 0, 0); this.mesh.visible = this.sparks.mesh.visible = false; this.heart.portrait.group.children[0].visible = true; }
  private stamp() { return Math.max(1, Math.min(255, Math.round(((this.T - this.born) / LIFE) * 255))); }
  /** both names as they are now; everything is cold. fresh: these write themselves */
  names(list: Partial<Record<Who, Sig>>, text: Record<Who, string>, fresh: Who[] = []) {
    clear(this.g2); this.runs = []; this.born = this.T; let wait = .9; for (const w of ["a", "b"] as const) { const s = list[w]; if (!s) continue; if (fresh.includes(w)) { this.runs.push({ who: w, sig: s, text: text[w], from: 0, at: this.T + wait, len: 2.6 }); wait += 3; } else name(this.g2, w, s, text[w], 0, 1, 1); } this.t2.needsUpdate = true; return wait - .4;
  }
  /** the line under her finger. s: all its points, from: the first one that is new */
  write(who: Who, s: number[], from: number) { run(this.g2, who, s, from, s.length / 3, this.stamp()); this.t2.needsUpdate = true; const n = s.length - 3; this.fly(who, s[n], s[n + 1], 2); }
  private fly(who: Who, x: number, y: number, n: number) { const f = spot(who); this.sparks.fly(X(f.x + x * f.w), Y(FIELD.y + f.y + y * f.w), .012, this.T, n); }
  /** the older lines have been cold for a long time: the clock may start again */
  again(draw: () => void) { if (this.T - this.born > LIFE * .7) { this.born = this.T; draw(); } }
  gleam() { this.shine = 0; }
  /** from a point of the page to a point in the field of a name (0 to 1 from its left, 0 downward) */
  find(cx: number, cy: number, who: Who): [number, number] { const { stage, cam } = this.heart.j, p = new Vector3((cx / stage.cssW) * 2 - 1, 1 - (cy / stage.cssH) * 2, .5).unproject(cam), g = this.heart.portrait.group, a = g.worldToLocal(cam.position.clone()), d = g.worldToLocal(p).sub(a), k = -a.z / d.z, f = spot(who); return [((a.x + d.x * k) / PIC.w + .5) * W / f.w - f.x / f.w, ((.5 - (a.y + d.y * k) / PIC.h) * H - FIELD.y - f.y) / f.w]; }
  play(t: number, dt: number, room: Place, calm: boolean, lean: readonly number[] = [0, 0]): World {
    this.T = t; this.heart.bare(); const { j, portrait } = this.heart, { stage } = j, u = j.light.u, g = portrait.group; j.body.visible = false; j.window.mesh.visible = false; u.uShadeOn.value = 0; g.visible = true; this.now += dt; this.shine += dt;
    for (const r of this.runs) { const k = Math.min(1, Math.max(0, (t - r.at) / r.len)); if (k > r.from) { name(this.g2, r.who, r.sig, r.text, r.from, k, this.stamp()); this.t2.needsUpdate = true; if (!r.sig.typed) { const all = r.sig.ink.reduce((a, s) => a + s.length / 3, 0); let n = Math.floor(all * k) - 1; for (const s of r.sig.ink) { if (n < s.length / 3) { if (n >= 0) this.fly(r.who, s[n * 3], s[n * 3 + 1], 1); break; } n -= s.length / 3; } } r.from = k; } }
    u.uNow.value = t - this.born; this.sparks.u.uTime.value = t; this.sparks.u.uPx.value = 1 / stage.height; this.near += (this.zoom - this.near) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(this.zoom - this.near) < .002) this.near = this.zoom; const b = ease.both(this.near), R = this.seat.at(room, stage, dt), f = spot(this.who), y1 = Y(FIELD.y + f.y + f.w * .235); this.y += (y1 - this.y) * (this.near < .01 ? 1 : 1 - Math.exp(-dt * 6));
    const far = into(stage, R, 1.76, 2.56, D, UP), close = into(stage, R, 1.30, .66, D, this.y), at = new Vector3(0, 0, D); j.shoot({ at, to: new Vector3(0, 0, 0), fov: mix(far.fov, close.fov, b), shiftX: mix(far.shiftX, close.shiftX, b), shiftY: mix(far.shiftY, close.shiftY, b), sharp: D, lens: .5 });
    const free = calm ? 0 : 1 - b; g.position.set(0, 0, 0); g.scale.setScalar(1); g.rotation.set((Math.cos(t * .29) * .03 + lean[1] * .14) * free, (Math.sin(t * .35) * .07 + lean[0] * .20) * free, 0); g.updateMatrixWorld(true);
    Object.assign(j.now, { time: t, out: 0 }); const m = j.motes.u; m.uTime.value = t; m.uOut.value = 0; m.uPx.value = 1 / stage.height; m.uClear.value.set(0, 0, .5, 1.7); j.back.u.uTime.value = t; const s = Math.min(1, this.shine / 1.5); j.light.turnEnv(Math.sin(t * .23) * .30 + .1 + (s < 1 ? Math.sin(s * Math.PI * 2) * .9 : 0), .05); u.uPhotoK.value = 1 / 1.12; j.look = { exposure: 1.12, glow: .15, cut: 1.6, vignette: .5, grain: .026, fade: 1, fadeColor: [1, .95, .9], warp: 0, rush: 0 };
    return { scene: j.scene, cam: j.cam, look: j.look, before: () => { u.uEye.value.copy(j.cam.position); } };
  }
}
