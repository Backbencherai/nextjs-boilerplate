/* For tests: all worlds next to each other. */
import { PerspectiveCamera, Scene, Vector3, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { ball, paintMap } from "./planets";
import { garbaMap, mailMap, photoMap } from "./maps";
import { cover, pixel } from "./view";
export class Zoo implements World {
  scene = new Scene(); cam = new PerspectiveCamera(40, 1, .1, 200); ready: Promise<void>; all: ReturnType<typeof ball>[] = []; sky;
  constructor(private s: Stage, n: Data3DTexture) {
    this.sky = cover(`${SKY} void main() { o = vec4(sky(normalize(vRay), uPix), 0.); }`, { uN: { value: n }, uPix: { value: .001 }, uMilky: { value: new Vector3(.2, .9, .3).normalize() }, uMilk: { value: 1.2 }, uStars: { value: .6 } }, -20); this.scene.add(this.sky);
    this.ready = (async () => { const t = s.time, gl = s.gl;
      this.all = [ball(paintMap(gl, n, 0, 2048), n, t, { bump: .5, air: [1, .62, .55], tex: 2048 }), ball(paintMap(gl, n, 1, 2048), n, t, { bump: 6, airK: 0, tex: 2048 }), ball(paintMap(gl, n, 3), n, t, { bump: 1.2, gloss: .5, air: [.4, .6, 1] }), ball(garbaMap(), n, t, { gloss: 1, air: [1, .5, .4], tex: 2048 }), ball(mailMap(), n, t, { air: [.7, .8, 1], tex: 2048 }), ball(await photoMap(), n, t, { self: .5, air: [1, .7, .55], tex: 2048 })];
      this.all.forEach((b, i) => { b.mesh.position.set((i % 2 - .5) * 2.6, (1 - Math.floor(i / 2)) * 2.7, 0); b.mesh.rotation.set(.25, 1.2, 0); (b.u.uSun.value as Vector3).set(20, 12, 24); this.scene.add(b.mesh); }); })();
  }
  tick(t: number) { const far = this.s.aspect < .9 ? 12.6 : 12; this.s.shoot(this.cam, { at: new Vector3(0, 0, far), to: new Vector3(0, 0, 0), fov: 40 }); this.sky.material.uniforms.uPix.value = pixel(this.s, 40); this.all.forEach((b, i) => { b.mesh.rotation.y = 1.2 + t * .3 + (i === 5 ? .6 : 0); b.u.uBuild.value = t < 5 ? 1 : (t - 5); }); }
}
