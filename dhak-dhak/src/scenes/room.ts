import { BufferAttribute, BufferGeometry, BackSide, GLSL3, Mesh, NoBlending, PerspectiveCamera, RawShaderMaterial, Scene, Sphere, Vector2, Vector3, Vector4, type Texture, type WebGLRenderTarget } from "three";
import { chamberLight, PANO } from "../engine/env";
import { HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import { jewel, Light, type Mirror } from "../engine/jewel";
import { Rig } from "../engine/rig";
import type { Look, Stage } from "../engine/stage";
import { lathe, Geo, place, type V2 } from "../shape/kit";
import { bladeAt, WIDE } from "../shape/iris";
import type { Model } from "../shape/pack";
import { follow, type Act, type View } from "../film/act";
import { after } from "../shape/kit";
import { Motes } from "./motes";

/** what every chamber needs: the picture of its walls, and the door */
export type Hall = { pano: Texture; door: Model };

/* One chamber of the heart: a round hall with a dome. Its light was worked out in Blender from one point (studio/chamber.py);
   here the picture lies on the same walls, so that it moves like a room when she moves. */
export const FLOOR = -1.7, TABLE = -1.55, DOOR = { y: -.02, z: -3.93, r: .84 }, ENTRY = new Vector3(0, -.02, 4.3), EYE = new Vector3(0, .25, 2.5);
const soft = (p: V2[], n: number): V2[] => { const out: V2[] = [], c = p.length; for (let i = 0; i < c - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(c - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); out.push([f(0), f(1)]); } } out.push(p[c - 1]); return out; };
const WALL = soft([[3.55, -1.62], [3.66, -1.45], [3.98, -.9], [4.15, -.1], [4.06, .7], [3.86, 1.14]], 4), DOME = soft([[3.74, 1.44], [3.47, 2.0], [2.86, 2.75], [1.95, 3.3], [1.14, 3.56]], 5);

const VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uSun; out vec3 vP; out vec4 vS; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vS = uSun * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = /* glsl */ `${HEAD}
in vec3 vP; in vec4 vS; out vec4 o; uniform vec3 uEye, uPanoAt; uniform sampler2D uPano; uniform vec2 uPanoK; uniform vec4 uFoot; uniform float uTime, uSparkle, uTable; ${NOISE}${LENS}${LIGHT}${PANO}
void main() {
  vec3 d = normalize(vP - uPanoAt); vec3 c = light3(texture(uPano, panoAt(d)).rgb) * uPanoK.x; float dist = length(uEye - vP);
  if (uSparkle > 0.) { // hundreds of mirrors: every one of them sends its light somewhere else
    float l = max(c.r, c.b); vec2 q = vec2(atan(vP.x, -vP.z) * 38., vP.y * 10.2); vec2 id = floor(q); float h = hash(id), t = noise1(h * 90. + uEye.x * 5.5 + uEye.z * 3.2 + uTime * .22) * noise1(h * 47. + uEye.y * 6. - uTime * .17); c *= mix(1., .35 + 4.2 * t * t * 2.4, uSparkle * smoothstep(.05, .6, l));
  } else c *= 1. + .12 * sin(uTime * 7. + vP.x * 3.) * sin(uTime * 4.3 + vP.z * 2.) * smoothstep(1.5, 3., c.r) ;
  if (uTable > .5) { vec2 a = abs(vP.xz) - uFoot.xy; float e = length(max(a, 0.)) + min(max(a.x, a.y), 0.); float ao = 1. - uFoot.w * exp(-max(e, 0.) / uFoot.z); c *= ao * mix(.45, 1., shade(vS, 1.)); }
  o = vec4(c, blur(dist));
}`;
const WINDOW = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o; uniform sampler2D uNext; uniform vec2 uPx; uniform float uK; void main() { vec4 c = texture(uNext, gl_FragCoord.xy * uPx); o = vec4(c.rgb * uK, c.a); }`;

const solid = (profile: V2[][], seg = 72) => { const g = new Geo(); for (const p of profile) lathe(g, p, seg); const b = new BufferGeometry(); b.setAttribute("position", new BufferAttribute(new Float32Array(g.P), 3)); b.setIndex(g.F); b.boundingSphere = new Sphere(new Vector3(), 1e4); return b; };
/** a round window in a wall, through which one sees the next world */
export function pane(z: number, y: number, r: number) {
  const n = 48, P = [0, y, z], F: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; P.push(Math.cos(a) * r, y + Math.sin(a) * r, z); if (i) F.push(0, i, i + 1); } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(F); g.boundingSphere = new Sphere(new Vector3(), 1e4);
  const u = { uNext: { value: null as Texture | null }, uPx: { value: new Vector2(1, 1) }, uK: { value: 1 }, uSun: { value: null } }, m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS.replace(", uSun", "").replace("out vec4 vS;", "").replace("vS = uSun * w;", ""), fragmentShader: WINDOW, uniforms: u, blending: NoBlending })); m.frustumCulled = false;
  return { mesh: m, /** what is seen in it, and how much brighter it is there */ show(t: WebGLRenderTarget | null, k = 1) { m.visible = !!t; u.uK.value = k; if (t) { u.uNext.value = t.texture; u.uPx.value.set(1 / t.width, 1 / t.height); } } };
}

export abstract class Room implements Act {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(50, 1, .03, 40); look: Partial<Look> = { exposure: 1.0, glow: .16, cut: 1.5, vignette: .5, grain: .024 };
  readonly light: Light; readonly motes: Motes; readonly window = pane(DOOR.z - .06, DOOR.y, DOOR.r * 1.08); private door: Rig; private env; private shell: Mesh; private top: Mesh; protected mirror: Mirror; private rigs: Rig[] = [];
  readonly u;
  /** time runs, door: how far it is open */
  now: Record<string, number> = { time: 0, door: 0, p: 0 };
  /** where she comes in, and the door she leaves through */
  readonly entry = ENTRY; readonly exit = new Vector3(0, DOOR.y, DOOR.z); readonly opens: number = .76;
  constructor(readonly stage: Stage, { pano, door }: Hall, o: { gain?: number; env?: number; lamps?: number; pale?: number; key?: number; keyAt?: [number, number, number]; sparkle?: number; foot?: [number, number, number, number]; dust?: number } = {}) {
    const L = (this.light = new Light(stage)); this.env = chamberLight(stage.gl, stage.hdr, pano, { k: (o.env ?? .8) * (o.gain ?? 1), lamps: o.lamps, pale: o.pale }); L.u.uEnv.value = this.env.texture; L.u.uKeyAt.value.set(...(o.keyAt ?? [-1.5, 3.3, 2.2])); L.u.uKeyCol.value.set(3.1, 2.65, 2.1).multiplyScalar(o.key ?? 1); L.shadow(1024, 1.55, new Vector3(0, -.95, 0), 12);
    this.u = { ...L.u, uPano: { value: pano as Texture | null }, uPanoAt: { value: EYE.clone() }, uPanoK: { value: new Vector2(o.gain ?? 1, 0) }, uFoot: { value: new Vector4(...(o.foot ?? [.7, .4, .12, .8])) }, uTime: { value: 0 }, uSparkle: { value: o.sparkle ?? 0 }, uTable: { value: 0 } };
    const mat = (table: boolean) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { ...this.u, uTable: { value: table ? 1 : 0 } }, side: table ? 0 : BackSide, blending: NoBlending, depthWrite: false, depthTest: false });
    this.shell = new Mesh(solid([[[.001, FLOOR], [3.62, FLOOR], [3.55, -1.62]], WALL, [WALL[WALL.length - 1], [3.62, 1.2], [3.6, 1.4], DOME[0]], DOME, [DOME[DOME.length - 1], [1.02, 3.6], [1.0, 4.1], [.001, 4.1]]]), mat(false)); this.shell.renderOrder = -20;
    this.top = new Mesh(solid([[[1.37, FLOOR], [1.36, -1.57], [1.31, TABLE], [.001, TABLE]]]), mat(true)); this.top.renderOrder = -10; this.shell.frustumCulled = this.top.frustumCulled = false; this.scene.add(this.shell, this.top);
    this.mirror = { y: TABLE, r: 1.30, k: 1, pano: this.u.uPano, at: this.u.uPanoAt, gain: this.u.uPanoK };
    this.door = new Rig(door); L.u.uDoor.value.set(DOOR.r, 0, 0, DOOR.y); this.scene.add(jewel(this.door, L, { shadow: false }), this.window.mesh); this.window.mesh.visible = false;
    this.motes = new Motes(L.u.uLens, { dust: o.dust ?? 200, box: [6, 5, 8], mid: [0, .3, 0], seed: 8 }); this.scene.add(this.motes.mesh); this.rigs.push(this.door);
  }
  /** puts a machine on the table, together with its picture in the lacquer */
  protected stand(rig: Rig, o: { both?: boolean; reflect?: boolean } = {}) { this.rigs.push(rig); const m = jewel(rig, this.light, { both: o.both }); this.scene.add(m); if (o.reflect !== false) this.scene.add(jewel(rig, this.light, { mirror: this.mirror, both: o.both })); return m; }
  update() {
    const n = this.now; this.u.uTime.value = n.time; const L = this.light.u; L.uDoor.value.y = -WIDE * n.door; L.uPhotoK.value = 1 / (this.look.exposure ?? 1);
    this.door.parts.forEach((p, i) => this.door.set(i, after(place(0, DOOR.y, DOOR.z - .015), bladeAt(p.n, DOOR.r, n.door)))); this.door.done(); this.motes.u.uTime.value = n.time; this.motes.u.uPx.value = 1 / this.stage.height; this.motes.u.uDust.value = .35;
  }
  /** puts everything where it belongs at this moment, and tells from where it is seen */
  protected abstract moment(p: number, t: number): View;
  get sharp() { return this.light.u.uLens.value.x; }
  play(p: number, t: number) { const v = this.moment(p, t); this.update(); this.shoot(v); }
  through(from: PerspectiveCamera, door: Vector3, k: number, t: number) { const v = this.moment(0, t); this.update(); follow(this.cam, from, door, ENTRY, k); this.light.u.uLens.value.set((v.sharp ?? v.at.distanceTo(v.to)) + from.position.distanceTo(door) * k, v.lens ?? .9, 1, 0); }
  shoot(s: View) { this.stage.shoot(this.cam, s); this.light.u.uLens.value.set(s.sharp ?? s.at.distanceTo(s.to), s.lens ?? .9, 1, 0); }
  before() { this.light.before(this.cam.position); }
  dispose() { this.rigs.forEach((r) => r.dispose()); this.light.dispose(); this.env.dispose(); this.scene.traverse((m) => { const q = m as Mesh; q.geometry?.dispose(); (q.material as RawShaderMaterial | undefined)?.dispose?.(); }); }
}
