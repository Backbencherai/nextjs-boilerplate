import { PerspectiveCamera, Scene, Vector3, Vector4, type Texture, type Object3D, WebGLRenderTarget } from "three";
import { Bunch, packed, photograph } from "../bunch/bunch";
import { Loose, Stream, Threads } from "../bunch/loose";
import { Nears, tongues, write } from "../bunch/near";
import { Focus } from "../engine/focus";
import { grain } from "../engine/grain";
import type { Shot, Stage, World } from "../engine/stage";
import { tex } from "../engine/tex";
import { Palace } from "../palace/palace";
import { Ropes } from "../palace/ropes";
import { lit, setMood, U, type Name } from "../sky/mood";
import { Puffs } from "../sky/puffs";
import { Sky } from "../sky/sky";
import { Garba } from "./garba";
import { Swarm } from "./lantern";
import { Meadow, ring } from "./meadow";
import { Grass } from "./grass";
import { Trail } from "./trail";
import { mix } from "./track";
import { Fireworks, Glows, Rain } from "./weather";
import { us } from "../content";
import { light } from "../engine/light";
import { Scraps } from "../bunch/pop";

/* Everything that can be seen, in one place. The palace never moves: the ground, the clouds and the eye do.
   What it looks like in a moment is a short list of numbers. */
export type View = { az: number; el: number; x: number; y: number; z: number; /** this much must fit onto the screen, in metres */ w: number; h: number; fov: number; /** 1 leaves room for words, 0 uses the whole screen */ room: number; roll: number; /** the lens is pushed aside, like for photos of houses: nothing leans. Half screens to the right, and up */ sx?: number; sy?: number; /** so many degrees more (or less) on wide screens */ dw?: number; /** 1: on a phone everything, from the swing to the highest balloon, stands between the counter and the title plate */ fit?: number };
export type Now = {
  a: Name; b: Name; t: number; lamps: number; view: View; /** seconds the palace has been building itself */ build: number; palace: boolean; door: number; bell: number; swing: number; twist: number;
  bunch: boolean; rise: number; heart: number; gone: number; fill: number; show: number; slack: number; ropes: number; wind: number; mist: number; haze: number; foggy: number; dim: number; moon: number; sunny: number; rain: number; bolt: [number, number, number];
  drop: number; chalk: number; /** a crack around the piece of earth */ crack: number; /** the eye stays this far down, with the ground */ low: number; garba: number; step: number; swarm: number; swarmUp: number; shake: number; deep: number; /** how much the far things melt */ soft: number; /** how bright the clouds are that fly past */ cloud: number; /** how much the eye follows her hand */ peek: number; /** 1: under the roof of the balcony, no drop falls between the eye and the window */ dry: number; /** at night there is a small light in every balloon */ lit: number;
};
export const TITLE: View = { az: -7, el: 1.5, x: 0, y: 9.4, z: 0, w: 12.4, h: 33.5, fov: 44, room: 1, roll: 0, fit: 1 };
export const still = (): Now => ({ a: "day", b: "day", t: 0, lamps: 1, view: { ...TITLE }, build: 99, palace: true, door: 0, bell: 0, swing: 0, twist: 0, bunch: true, rise: 1, heart: 0, gone: 0, fill: 1, show: 1, slack: 0, ropes: 1, wind: .4, mist: 0, haze: 0, foggy: 0, dim: 1, moon: 0, sunny: 1, rain: 0, bolt: [0, 0, 0], drop: 999, chalk: 0, crack: 0, low: 0, garba: 0, step: 0, swarm: 0, swarmUp: 0, shake: 0, deep: .62, soft: 0, cloud: 1, peek: 1, dry: 0, lit: 0 });

const RAD = Math.PI / 180;
/** how high the page is, in its own pixels; what the counter takes from above, and the title plate with the words under it from below */
const PAGE = { h: 844, top: 72, low: 316 };
/** where the eye has to be, so that this view fits onto this screen */
export function aim(v: View, aspect: number, out: Shot): Shot {
  const tall = aspect < .9, fov = v.fov + (tall ? 0 : v.dw ?? 0), T = Math.tan((fov * RAD) / 2), r = v.room, ph = tall ? mix(.90, .66, r) : mix(.92, .88, r), pw = tall ? .94 : mix(.92, .56, r), fit = tall ? v.fit ?? 0 : 0, px = Math.max(5, (PAGE.h - PAGE.top - PAGE.low) / 31.4), h = fit ? Math.exp(mix(Math.log(v.h), Math.log((ph * PAGE.h) / px), fit)) : v.h, y = fit ? mix(v.y, 10.25 + ((PAGE.top + PAGE.h - PAGE.low) / 2 - PAGE.h * (.5 - .075 * r)) / px, fit) : v.y, d = Math.max(h / (2 * T * ph), v.w / (2 * T * aspect * pw)), a = v.az * RAD, e = v.el * RAD;
  out.to.set(v.x, y, v.z); out.at.set(-Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d).add(out.to); out.fov = fov; out.roll = v.roll; out.shiftX = (tall ? 0 : .20 * r) + (v.sx ?? 0); out.shiftY = (tall ? .15 * r : 0) + (v.sy ?? 0); out.near = Math.max(.04, Math.min(.3, d * .03)); out.far = 700; return out;
}
export const between = (a: View, b: View, k: number): View => { const o = {} as View; for (const q of Object.keys({ ...a, ...b }) as (keyof View)[]) o[q] = q === "w" || q === "h" ? Math.exp(mix(Math.log(a[q]), Math.log(b[q]), k)) : mix(a[q] ?? 0, b[q] ?? 0, k); return o; };
export const FOOT = new Vector3(0, 13.73, 0);

export class Air implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(44, 1, .1, 700); readonly sky = new Sky(); readonly grain = grain(); readonly shot: Shot = { at: new Vector3(), to: new Vector3(), fov: 44 };
  palace!: Palace; ropes!: Ropes; bunch!: Bunch; loose!: Loose; stream!: Stream; threads = new Threads(); puffs!: Puffs; nears!: Nears; meadow!: Meadow; /** the grass around the palace */ island!: Grass; trail!: Trail; rain = new Rain(); fire = new Fireworks(); glows = new Glows(); garba!: Garba; swarm = new Swarm(); scraps = new Scraps();
  /** how she holds the phone, or where the mouse is */ lean: readonly number[] = [0, 0]; time = 0; private bolts = false;
  constructor(readonly stage: Stage) { this.scene.add(this.sky.mesh, this.threads.mesh, this.rain.mesh, this.fire.mesh, this.glows.mesh, this.swarm.group, this.scraps.mesh); this.rain.set(0, 0); this.swarm.set(0, 0); this.glows.mesh.visible = false; this.threads.mesh.visible = false; }
  /** what the very first balloon needs: the meadow in the morning */
  async first() { const { gl } = this.stage; const [env, trees, tufts] = await Promise.all([tex("/sky/env.webp"), tex("/art/trees.webp", { mips: true }), tex("/art/grass.webp", { mips: true, sharp: 4 }), document.fonts.load("40px Kalam").catch(() => {})]); U.uEnv.value = env; this.meadow = new Meadow(this.sky, this.grain, trees, tufts); this.scene.add(this.meadow.group); this.island = new Grass(tufts, { ...this.meadow.u, uStands: { value: 1 }, uRoom: { value: 0 }, uFoggy: { value: 0 } }, ring(), { misty: 0, drop: { value: 0 } }); this.nears = new Nears(write(["I love", "you"], "Kalam, cursive")); this.nears.u.uWhite.value = 3.1; const shot = photograph(gl), said = (this.said = tongues()); this.stream = new Stream(shot, said); this.loose = new Loose(shot, said, 160); this.scene.add(this.nears.mesh, this.stream.mesh, this.loose.mesh); for (const m of [this.nears.mesh, this.stream.mesh, this.threads.mesh]) m.layers.enable(1), m.layers.disable(0); this.cam.layers.enableAll(); }
  /** the meadow, the palace and all balloons */
  async start(on: (k: number) => void = () => {}) {
    const { gl } = this.stage; let k = 0; const all = 4, step = <T,>(p: Promise<T>) => p.then((x) => { on(++k / all); return x; }); const [palace, p, puffs] = await Promise.all([step(Palace.load(gl, this.grain)), step(packed()), step(tex("/sky/puffs.webp")), step(this.hour("day"))]);
    this.palace = palace; this.ropes = new Ropes(palace.s.info); this.puffs = new Puffs(gl, puffs); FOOT.set(0, palace.s.info.ring + 2.4, 0); this.bunch = new Bunch(gl, p, FOOT, this.said); this.scene.add(palace.group, this.ropes.mesh, this.island.mesh, this.puffs.mesh, this.bunch.group);
    const size = (w: number, h: number) => { this.bunch.strings.size(w, h); this.threads.u.uView.value = palace.roots.u.uView.value = h; this.fire.u.uPx.value = 1 / h; }; this.stage.sized.push(size); size(this.stage.width, this.stage.height);
  }
  private coming: Partial<Record<Name, Promise<void>>> = {};
  /** one more hour of the day. Whoever asks first brings it, everybody else waits for the same one */
  hour(n: Name) { return (this.coming[n] ??= tex(`/sky/${n}.webp`, light ? { wide: 2560 } : {}).then((t) => this.sky.add(n, t), (e) => { delete this.coming[n]; throw e; })); }
  /** what comes later on the way */
  async evening() { await this.hour("sunset"); if (this.trail) return; this.trail = new Trail(this.grain, us.sky); this.trail.group.visible = false; this.scene.add(this.trail.group); }
  async storm() { await this.hour("storm"); if (this.bolts) return; this.sky.u.uBolts.value = await tex("/sky/flash.webp"); this.bolts = true; }
  async night() { await this.hour("night"); if (this.garba) return; this.garba = new Garba(this.grain, this.sky.panos.night!); this.scene.add(this.garba.group); }
  async later() { await this.evening(); await this.storm(); await this.night(); await this.hour("sunrise"); }
  /** puts all numbers where the shaders look */
  apply(n: Now, dt: number) {
    const { sky, palace: P } = this, t = this.time; U.uTime.value = t; PAGE.h = this.stage.cssH; PAGE.low = PAGE.h <= 700 ? 266 : 316; this.soft = n.soft; setMood(n.a, n.b, n.t, n.lamps); lit(n.lit, t); sky.show(n.a, n.b, n.t); const u = sky.u; u.uMist.value = n.mist; u.uHaze.value = n.haze; u.uDim.value = n.dim; u.uSunny.value = n.sunny; (u.uMoon.value as Vector4).set(-.300, .438, -.847, n.moon); if (this.bolts) u.uBolt.value.set(...n.bolt); const f = n.bolt[0] + n.bolt[1] + n.bolt[2]; U.uFlash.value.set(.60 * f, .72 * f, .95 * f);
    U.uWind.value.set(n.wind, 0, n.wind * .25 * Math.sin(t * .21)); const q = aim(n.view, this.stage.aspect, this.shot); if (n.shake) { const s = n.shake * q.at.distanceTo(q.to) * .012; q.at.x += Math.sin(t * 61) * s; q.at.y += Math.sin(t * 73 + 1) * s; q.to.x += Math.sin(t * 57 + 2) * s; } q.at.y -= n.low; if (n.drop < 90) q.at.y = Math.max(q.at.y, .75 - n.drop); this.peek(q, n.peek); this.stage.shoot(this.cam, q);
    if (P) {
      const on = n.palace, b = this.bunch; P.group.visible = on; this.ropes.mesh.visible = on && n.ropes > .001; if (on) { P.u.uBuild.value = n.build; P.pose(n.door, n.bell, n.swing, n.twist); P.u.uHall.value.x = n.door; P.u.uFoggy.value = P.roots.u.uFoggy.value = n.foggy; this.ropes.u.uSlack.value = n.slack; this.ropes.u.uLong.value = n.ropes; this.ropes.u.uFoggy.value = n.foggy; }
      b.group.visible = n.bunch; if (n.bunch) { b.u.uRise.value = n.rise; b.u.uHeart.value = n.heart; b.u.uGone.value = n.gone; b.u.uFill.value = n.fill; b.u.uFoggy.value = n.foggy; b.strings.m.uniforms.uShow.value = n.show; b.strings.mesh.visible = n.show > .001; const deep = n.heart > .01 && n.heart < .99 ? 1.2 : n.rise < .99 ? 1.0 : n.gone > .01 ? n.deep + .5 : n.deep; if (Math.abs(deep - this.deep) > .02) { this.deep = deep; b.layers(deep); } }
      this.island.mesh.visible = on && n.build > .4; this.island.u.uMisty.value = n.drop < 90 ? 1 : 0; this.island.u.uFoggy.value = n.foggy; this.puffs.u.uGain.value = n.cloud; this.puffs.u.uFloor.value = n.drop < 90 ? -n.drop : -999; this.puffs.update(this.cam);
    }
    if (this.meadow) this.meadow.set(n.drop, n.chalk, n.build, n.crack);
    this.rain.set(n.rain, .30 + n.wind * .12, n.dry); if (this.garba) this.garba.set(n.garba, n.step); this.swarm.set(n.swarm, n.swarmUp); this.fire.tidy(t); this.scraps.tidy(t); this.bunch?.tick(dt); if (this.nears) this.nears.update(); if (this.loose) this.loose.update(); this.threads.update();
  }
  /** something of ours without the sky behind it. Two pictures are taken, on white and on black: what differs between them is the background */
  cut(n: Now, what: Object3D[], w: number, h: number): HTMLCanvasElement {
    const { stage, scene, cam } = this, gl = stage.gl, was = scene.children.map((o) => o.visible), size = w * h * 4, two = [new Uint8Array(size), new Uint8Array(size)], lean = this.lean; this.lean = [0, 0];
    stage.like(w, h, () => { this.apply(n, 0); for (const o of scene.children) o.visible = what.includes(o); const t = new WebGLRenderTarget(w, h, { samples: 4 }); two.forEach((p, i) => { gl.setClearColor(i ? 0x000000 : 0xffffff, 1); gl.setRenderTarget(t); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(t, 0, 0, w, h, p); }); gl.setRenderTarget(null); gl.setClearColor(0xffffff, 1); t.dispose(); });
    scene.children.forEach((o, i) => { o.visible = was[i]; }); this.lean = lean; const c = document.createElement("canvas"), g = c.getContext("2d")!, im = g.createImageData(w, h), d = im.data, [W, B] = two; c.width = w; c.height = h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, a = 255 - (W[i] - B[i] + W[i + 1] - B[i + 1] + W[i + 2] - B[i + 2]) / 3; if (a < 2) continue; const k = 255 / Math.min(255, a); d[o] = B[i] * k; d[o + 1] = B[i + 1] * k; d[o + 2] = B[i + 2] * k; d[o + 3] = a; } g.putImageData(im, 0, 0); return c;
  }
  /** a photo of a few of our things in front of the sky, w by h dots */
  snap(n: Now, what: Object3D[], w: number, h: number): HTMLCanvasElement {
    const { stage, scene, cam } = this, gl = stage.gl, was = scene.children.map((o) => o.visible), p = new Uint8Array(w * h * 4), lean = this.lean; this.lean = [0, 0];
    stage.like(w, h, () => { this.apply(n, 0); for (const o of scene.children) o.visible = o === this.sky.mesh || what.includes(o); const t = new WebGLRenderTarget(w, h, { samples: 4 }); gl.setRenderTarget(t); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(t, 0, 0, w, h, p); gl.setRenderTarget(null); t.dispose(); });
    scene.children.forEach((o, i) => { o.visible = was[i]; }); this.lean = lean; const c = document.createElement("canvas"), g = c.getContext("2d")!, im = g.createImageData(w, h); c.width = w; c.height = h; for (let y = 0; y < h; y++) im.data.set(p.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); return c;
  }
  private said!: Texture; private focus?: Focus; private soft = 0;
  /** onto the screen */
  draw() { const { gl } = this.stage; gl.info.reset(); gl.setRenderTarget(null); gl.clear(); if (this.soft > .0008) (this.focus ??= new Focus()).draw(this.stage, this.scene, this.cam, this.soft); else { if (this.focus) { this.focus.free(); this.focus = undefined; } gl.render(this.scene, this.cam); } }
  private deep = 0;
  /** looking around the thing in the middle a little */
  private peek(s: Shot, much: number) { const [x, y] = this.lean; if (!x && !y) return; const d = s.at.distanceTo(s.to), k = d * .045 * much, dx = s.at.x - s.to.x, dz = s.at.z - s.to.z, l = Math.hypot(dx, dz) || 1; s.at.x += (dz / l) * x * k; s.at.z -= (dx / l) * x * k; s.at.y -= y * k * .6; }
}
