/* A workbench: dev.html?m=heart&az=18 looks at one machine, dev.html?w=jewel&out=.5 at a whole scene */
import { PerspectiveCamera, Scene, Vector3 } from "three";
import { studio } from "./engine/env";
import { jewel, Light } from "./engine/jewel";
import { Rig } from "./engine/rig";
import { Stage } from "./engine/stage";
import { bladeAt, WIDE } from "./shape/iris";
import { models } from "./shape/models";
import { flat } from "./shape/pack";
const q = new URLSearchParams(location.search), num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
const stage = new Stage(document.getElementById("c") as HTMLCanvasElement); stage.lock(num("res", 1)); stage.resize(innerWidth, innerHeight);
const shade = (name: string) => fetch(`/art/${name}.shade`).then(async (r) => (r.ok && !/html/.test(r.headers.get("content-type") ?? "") ? new Uint8Array(await r.arrayBuffer()) : undefined)).catch(() => undefined);
const end = () => { stage.gl.getContext().finish(); console.log("calls", stage.gl.info.render.calls, "triangles", stage.gl.info.render.triangles, "hdr", stage.hdr); document.title = "ready"; };
const eye = (q: URLSearchParams) => { const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d), a = (num("az", 18) * Math.PI) / 180, d = num("d", 5.6), to = new Vector3(num("tx", 0), num("ty", .1), num("tz", 0)); return { at: new Vector3(to.x + d * Math.sin(a), num("h", .35), to.z + d * Math.cos(a)), to, fov: num("fov", 28), sharp: num("f", d - .4), lens: num("ap", 1.2), free: q.has("d"), d }; };
const { at, to: look, d } = eye(q);
if (q.has("w")) {
  const dev = await (await import("./dev-worlds")).worlds(q.get("w")!, stage);
  const show = (s: string) => { const q = new URLSearchParams(s); dev.at(q, eye(q)); if (q.has("time")) stage.time.value = Number(q.get("time")); const t = performance.now(); stage.draw(dev.world); end(); console.log("drawn in", Math.round(performance.now() - t)); }; (window as unknown as { show: typeof show }).show = show; show(location.search);
} else {
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, .05, 60), light = new Light(stage), env = studio(stage.gl, stage.hdr); light.u.uEnv.value = env.texture; light.turnEnv(num("et", 0));
  const name = q.get("m") ?? "heart", dark = await shade(name);
  const t0 = performance.now(), box = flat(models[name](), dark), rig = new Rig(box); console.log("made in", Math.round(performance.now() - t0), "ms", box.F.length / 3, "triangles");
  const no = new Set((q.get("no") ?? "").split(",")); rig.parts.forEach((p, i) => { if (no.has(p.tag)) rig.more(i, 0, 0); else rig.more(i, 0, 1, num("dark", 1)); }); if (name === "iris") light.u.uDoor.value.set(.84, -WIDE * num("open", 0), 0, 0); if (name === "iris") rig.parts.forEach((p, i) => { if (p.tag === "blade") rig.set(i, bladeAt(p.n, .84, num("open", 0))); }); rig.done();
  const mesh = jewel(rig, light); scene.add(mesh); light.shadow(1024, num("sw", 1.7));
  light.u.uEnvK.value = num("ek", .44); light.u.uKeyCol.value.multiplyScalar(num("kk", .72)); if (q.has("en")) light.u.uEnamel.value.set(...(q.get("en")!.split(",").map(Number) as [number, number, number])); light.u.uLens.value.set(num("f", d - .4), num("ap", 1.2), 1, 0);
  stage.shoot(cam, { at, to: look, fov: num("fov", 28) });
  stage.draw({ scene, cam, before: () => light.before(cam.position), look: { exposure: num("ex", 1.12), glow: num("gl", .12), cut: num("cut", 1.6), blur: num("ap", 1.2) > 0 } }); end();
}
