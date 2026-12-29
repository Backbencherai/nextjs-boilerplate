import { Scene, Vector3, type PerspectiveCamera, type Texture } from "three";
import { grain } from "../engine/grain";
import { light as small } from "../engine/light";
import { Probe } from "../engine/probe";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { HALL, Hall } from "../world/hall";
import { shafts } from "../world/shafts";

/* The great hall. It is there at the beginning and once more at the end. */
export class HallAct implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [HALL.w, HALL.top, HALL.d, .05]; hall!: Hall; relief!: Texture; readonly grain = grain(); sun!: ReturnType<typeof shafts>;
  async load(e: Eye) { this.relief = await tex("/art/relief.webp", { mips: true, sharp: 8, repeat: true }); this.hall = new Hall(e.light, { relief: this.relief, grain: this.grain }); this.scene.add(this.hall.group); this.sun = shafts(e.light as never, this.grain); this.sun.mesh.visible = false; this.scene.add(this.sun.mesh); }
  /** the same room by day, as the mirrors see it */ private noon?: Probe;
  dawn(e: Eye) { if (this.noon) return; const h = this.hall, p = (this.noon = new Probe(small ? 128 : 256)), d = e.light.uDay.value, f = e.light.uFire.value.map((v) => v.w), u = h.probe.u, env = u.uEnv.value, at = u.uEnvAt.value.clone(), on = [...h.lamps.on]; h.come(99); h.lamps.on.fill(0); h.tick(1); d.set(.02, .5, .2, .4); this.bounce(e.light.uFire.value, .2, 1); e.light.uFire.value[0].w = 0; u.uEnvAt.value.set(0, 1.6, 2.4, 0); h.floor.visible = false; p.take(e.stage.gl, this.scene, new Vector3(0, 1.6, 2.4), e.light.uFire.value.reduce((a, b) => a + b.w, 0), false); h.floor.visible = true; d.set(0, 0, 0, 0); e.light.uFire.value.forEach((v, i) => (v.w = f[i])); u.uEnv.value = env; u.uEnvAt.value.copy(at); on.forEach((v, i) => (h.lamps.on[i] = v)); }
  /** where the sun lands it is so bright that the room gets its light from there. low: how the sun stands, k: how much of it there is */
  private bounce(f: { set(x: number, y: number, z: number, w: number): unknown }[], low: number, k: number) { f[1].set(-1.35, 2.1 - low * 4.0, .55, .62 * k); f[2].set(-1.9, 2.1 - low * 4.5, 1.7, .50 * k); f[3].set(.9, .5, 2.6, .30 * k); }
  /** all mirrors look around once, in full light */
  look(e: Eye) { const h = this.hall, on = [...h.lamps.on], f = e.light.uFire.value[0], was = f.clone(); f.set(0, 1.4, 1.6, .8); h.come(99); h.lamps.on.fill(1); h.tick(1); e.light.uRoom.value.set(...this.room); h.see(e.stage.gl, this.scene, new Vector3(0, 1.6, 2.4)); f.copy(was); on.forEach((v, i) => (h.lamps.on[i] = v)); h.tick(1); }
  /** the lacquer has another colour now, so the mirrors have to look around again */
  recolour(e: Eye) { this.look(e); if (this.noon) { this.noon.rt.dispose(); this.noon = undefined; this.dawn(e); } }
  /** the mirrors show the room by day, or the room by night */
  sees(l: Look) { const p = this.hall.probe, day = l.sun > .001 && l.moonlit < .5 ? this.noon : undefined; p.u.uEnv.value = (day ?? p).rt.texture; p.u.uEnvAt.value.set(0, 1.6, 2.4, (day ?? p).full / Math.max(.01, l.seen)); return !!day; }
  tick(t: number, _dt: number, l: Look) { const m = this.hall.mirror.mesh; if (m.parent !== this.hall.group) this.hall.group.add(m); const day = this.sees(l); this.sun.mesh.visible = day; this.hall.tick(t, l.wind); if (day) this.bounce(this.hall.light.uFire.value, l.low, l.sun); }
  before(stage: Stage, cam: PerspectiveCamera) { this.hall.below(stage, this.scene, cam); }
}
