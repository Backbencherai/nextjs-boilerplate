/* A window for building single things: lab.html?act=hall */
import { DataTexture, PerspectiveCamera, RGBAFormat, Scene, Vector3 } from "three";
import { grain } from "./engine/grain";
import { glass } from "./engine/lens";
import { Stage } from "./engine/stage";
import { tex } from "./engine/tex";
import { Flames } from "./world/flame";
import { Hand, lettering } from "./world/hand";
import { Euler, Quaternion } from "three";
import { candlelight, Hall } from "./world/hall";

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d), list = (k: string, d: number[]) => (q.get(k)?.split(",").map(Number) ?? d), canvas = document.getElementById("c") as HTMLCanvasElement;
void (async () => {
  const t0 = performance.now(), say = (s: string) => console.log(Math.round(performance.now() - t0), s), stage = new Stage(canvas); stage.lock(num("res", 1)); stage.resize(innerWidth, innerHeight);
  const act = q.get("act") ?? "hall", scene = new Scene(), cam = new PerspectiveCamera(), g = glass(); cam.near = .02; cam.far = 60; g.glow = num("glow", .08); g.corners = num("corners", .3); g.grade.set(num("ev", 1), num("sat", 1.08), num("con", 1.06));
  const light = candlelight(), fire = list("fire", [0, 1.35, 3.3]); light.uFire.value[0].set(fire[0], fire[1], fire[2], num("power", 1));
  let before: (() => void) | undefined, after: (() => void) | undefined;
  if (act === "hall") {
    const flat = new DataTexture(new Uint8Array([128, 128, 150, 255]), 1, 1, RGBAFormat); flat.needsUpdate = true; let relief = flat as never; try { relief = await tex("/art/relief.webp", { mips: true, sharp: 8, repeat: true }) as never; } catch { say("no relief yet"); }
    const t = performance.now(), hall = new Hall(light, { relief, grain: grain() }); say(`${hall.pieces.count} mirrors in ${Math.round(performance.now() - t)} ms`); scene.add(hall.group); hall.mirror.photo(await tex(`/photos/${q.get("photo") ?? "014"}.webp`, { mips: true })); hall.mirror.u.uTurn.value.z = num("turn", -1); { const l = list("pic", []); if (l.length) hall.mirror.u.uPic.value.set(l[0], l[1], l[2], l[3]); const k = list("set", []); if (k.length) { hall.mirror.u.uSet.value.x = k[0]; hall.mirror.u.uSet.value.y = k[1]; hall.mirror.u.uSet.value.w = k[2]; } } hall.pieces.u.uCome.value.set(0, 1.5, 0, num("come", 99)); const l = list("look", []); if (l.length) hall.pieces.u.uLook.value.set(l[0], l[1], l[2], l[3]); before = () => hall.below(stage, scene, cam); let hand: Hand | undefined; after = () => { if (hand) hand.group.visible = false; hall.see(stage.gl, scene); if (hand) hand.group.visible = true; };
    if (q.has("hand")) { const h = list("hand", [0, 0, 0, 0, 0, 1]); hand = new Hand({ ...light, ...hall.probe.u, uSoft: { value: .6 } } as never, { back: await tex("/art/mirror.webp", { mips: true, sharp: 8 }), relief, grain: grain() }); document.fonts.add(await new FontFace("Deva", "url(/fonts/deva.woff2)").load()); hand.name(lettering("आदर्श", "Deva")); hand.write(lettering("देवांशी", "Deva")); const ph = q.get("in") ?? "039"; hand.photo(await tex(`/photos/${ph}.webp`, { mips: true }), [.52, .50, .30]); hand.at.compose(new Vector3(h[0], h[1], h[2]), new Quaternion().setFromEuler(new Euler(h[4], h[3], num("roll", 0))), new Vector3(h[5], h[5], h[5])); hand.u.uPic.value.w = num("show", 0); hand.u.uMore.value.y = num("words", 0); hand.u.uAge.value.set(.6, num("sky", 0), num("size", .06) * 1.0, 1); scene.add(hand.group); } hall.pieces.u.uSoft.value = num("soft2", .6); hall.lamps.on.fill(num("lamps", 0)); hall.tick(num("t", 2));
  }
  const at = list("at", [0, 1.5, 4.3]), to = list("to", [0, 1.85, 0]); stage.shoot(cam, { at: new Vector3(...at), to: new Vector3(...to), fov: num("fov", 62) }); light.uFocus.value.set(num("sharp", 4.2), num("soft", .5), 1, 1);
  const flame = new Flames(1, light.uFocus); flame.set(0, fire[0], fire[1], fire[2], num("size", .06), num("lean", 0), 0, num("tall", 1), 1); flame.u.uT.value = num("t", 2); if (!q.has("noflame")) scene.add(flame.mesh);
  flame.mesh.visible = false; after?.(); flame.mesh.visible = true; say("seen"); const paint = () => stage.draw({ scene, cam, before }, g); paint(); stage.gl.getContext().finish(); paint(); stage.gl.getContext().finish(); say(`${stage.gl.info.render.triangles} triangles`); Object.assign(window, { lab: { stage, cam, paint, light }, done: true });
})().catch((e) => { setTimeout(() => { throw e; }); });
