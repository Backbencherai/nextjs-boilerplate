import { PerspectiveCamera, Scene, Vector3, type Texture } from "three";
import { grain } from "../engine/grain";
import { Lens, lens } from "../engine/lens";
import { light } from "../engine/light";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import { setMood, U, type Name } from "../sky/mood";
import { Sky } from "../sky/sky";
import { Dust } from "../world/dust";
import { Glare } from "../world/glare";
import { Ground } from "../world/ground";
import { salt } from "../world/kitchen";
import { Mirror } from "../world/mirror";
import { shade } from "../world/shade";
import type { Look } from "./look";

/* The desert itself: ground, sky, light, water, and the lens in front of the eye. Whoever wants to show something puts it
   into `scene` and says how it is to be seen. */
const X = new Vector3(), Y = new Vector3(), D = new Vector3();
export class Air {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(34, 1, .02, 9000); readonly sky = new Sky(); readonly dust = new Dust(); ground!: Ground; grain!: Texture; time = 0; lean: number[] = [0, 0]; readonly glare = new Glare(); private mirror = new Mirror(); private lens = new Lens(); private coming = new Map<Name, Promise<void>>();
  constructor(readonly stage: Stage) {}
  /** what the first picture needs. fine: how much of the salt is worked out (tests take less) */
  async first(at: Name = "dawn", fine = light ? .5 : 1) { this.grain = grain(); const s = salt(this.stage.gl, fine), [env] = await Promise.all([tex("/sky/env.webp"), this.hour(at)]); U.uEnv.value = env; this.ground = new Ground(s, this.grain, this.sky.u); this.sky.show(at); this.scene.add(this.sky.mesh, this.ground.mesh, this.dust.mesh, this.glare.mesh); }
  /** another time of day; it comes when it is needed */
  hour(n: Name) { let p = this.coming.get(n); if (!p) { p = tex(`/sky/${n}.webp`, light ? { wide: 2560 } : {}).then((t) => { this.sky.add(n, t); this.stage.gl.initTexture(t); if (n === "night") return tex("/sky/moon.webp").then((m) => this.sky.moon(m)); }).catch(() => { this.coming.delete(n); }); this.coming.set(n, p); } return p; }
  draw(l: Look) {
    const { stage, cam, sky, ground } = this, { gl } = stage, s = l.shot; void this.hour(l.a); void this.hour(l.b); const t = l.a === l.b ? 0 : l.t; U.uTime.value = this.time; setMood(l.a, l.b, t, l.sun); sky.show(l.a, l.b, t);
    // a phone that is tilted moves the eye a little
    D.subVectors(s.to, s.at); const far = D.length(); X.set(-D.z, 0, D.x); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(X, D).normalize(); s.at.addScaledVector(X, this.lean[0] * l.sway * far * .3).addScaledVector(Y, -this.lean[1] * l.sway * far * .18);
    const u = sky.u; u.uDim.value = l.dim; u.uSunny.value = l.sunny; U.uStars.value *= l.stars; if (l.moon > 0) { u.uSunAt.value.set(0, -1, 0); u.uMoon.value.set(U.uSunDir.value.x, U.uSunDir.value.y, U.uSunDir.value.z, l.moon); } else { u.uSunAt.value.copy(U.uSunDir.value); u.uMoon.value.w = 0; }
    const q = this.glare; q.mesh.visible = l.glare > .003; q.u.uMuch.value = l.glare; q.u.uWide.value = stage.aspect; const g = ground.u; g.uScale.value = l.scale; g.uWet.value = l.wet; g.uGlit.value = l.glit; stage.shoot(cam, s); stage.gl.info.reset(); shade.take(gl, l.mid, l.reach, l.deep, l.shadow, l.wide);
    this.mirror.take(stage, this.scene, cam, [sky.mesh, ground.mesh, this.dust.mesh, this.glare.mesh], l.wet > .02 ? l.mirror : 0, light ? .35 : .5);
    const soft = l.soft > .03; lens.value.set(l.focus, l.soft * 1.7, 1, soft ? 1 : 0); if (soft) this.lens.draw(stage, this.scene, cam, l.blur * Math.min(1, l.soft * 1.4)); else { gl.setRenderTarget(null); gl.clear(); gl.render(this.scene, cam); }
  }
}
