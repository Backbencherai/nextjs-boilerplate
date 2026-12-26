import { ENAMELS, wear } from "./enamel";
import type { Stage, World } from "./engine/stage";
import type { View } from "./film/act";
import { Set, type Name } from "./film/load";
import { Jewel } from "./scenes/jewel";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { studio } from "./engine/env";
import { jewel, Light } from "./engine/jewel";
import { Rig } from "./engine/rig";
import { charm, TINTS } from "./shape/charm";
import { Box } from "./shape/parts";
import { flat } from "./shape/pack";
/** a scene, and what to do when the address asks for another moment of it: ?w=count&p=.4 */
type Dev = { world: World; at(q: URLSearchParams, v: View & { free: boolean }): void };
const num = (q: URLSearchParams, k: string, d: number) => Number(q.get(k) ?? d);
export const worlds = async (name: string, stage: Stage): Promise<Dev> => {
  wear(Number(new URLSearchParams(location.search).get("look") ?? 0)); const set = new Set(stage);
  if (name === "jewel") { const j = await set.heart(); return { world: j, at(q, v) { for (const k in j.now) if (q.has(k)) (j.now as Record<string, number>)[k] = Number(q.get(k)); j.update(); j.shoot(v.free ? v : Jewel.first(stage.aspect)); } }; }
  if (name === "still") { const h = await set.all(); return { world: h.j, at(q) { const e = ENAMELS[num(q, "look", 0)], b = h.j.back.u; h.j.light.u.uEnamel.value.set(...e.rgb); b.uWarm.value.set(...e.warm); b.uDeep.value.set(...e.deep); const lo = -1.65, hi = 2.3, half = (hi - lo) / 2; h.wait(0, 0, 0, 1); const f = Jewel.first(.45); h.j.shoot({ ...f, fov: (Math.atan(half / f.at.z) * 360) / Math.PI, shiftY: -((hi + lo) / 2 - f.at.y) / half }); h.j.motes.mesh.visible = false; h.j.look = { ...h.j.look, vignette: 0, grain: 0 }; } }; }
  if (name === "charm") return charms(stage);
  if (["make", "wait", "burst", "into", "back", "last"].includes(name)) { const h = await set.all(); if (name === "last") h.night = await set.night(); return { world: h.j, at(q) { const name = q.get("w")!, t = num(q, "time", 3), s = num(q, "s", 0), p = num(q, "p", .5); if (name === "make") h.make(s, t); else if (name === "wait") h.wait(t, num(q, "hold", 0), num(q, "beat", 0), 1); else if (name === "burst") h.burst(s, t, 1, 0); else if (name === "last") h.last(s, t, num(q, "beat", 0), 1, [num(q, "lx", 0), num(q, "ly", 0)]); else h[name as "into" | "back"].play(p, t); } }; }
  const a = await set.acts[name as Name](); return { world: a, at(q) { a.play(num(q, "p", .5), num(q, "time", 3)); } };
};

/** the medallions for the buttons at home, one at a time: ?w=charm&n=0 */
function charms(stage: Stage): Dev {
  const scene = new Scene(), cam = new PerspectiveCamera(20, 1, .1, 60), light = new Light(stage), env = studio(stage.gl, stage.hdr); light.u.uEnv.value = env.texture; light.u.uEnvK.value = .52; light.u.uKeyCol.value.multiplyScalar(.8);
  const all = TINTS.map((_, i) => { const b = new Box(); charm(b, i); const r = new Rig(flat(b)); r.done(); const m = jewel(r, light); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }); light.shadow(1024, 1.3);
  return { world: { scene, cam, look: { exposure: 1.18, glow: .06, cut: 1.8, vignette: 0, grain: 0, blur: false }, before() { light.before(cam.position); } }, at(q) { const n = num(q, "n", 0); all.forEach((m, i) => (m.visible = i === n)); light.u.uEnamel.value.set(...TINTS[n]); light.turnEnv(.1); stage.shoot(cam, { at: new Vector3(0, .0, 9), to: new Vector3(0, 0, 0), fov: (Math.atan(1.003 / 9) * 360) / Math.PI }); light.u.uLens.value.set(9, 0, 1, 0); } };
}
