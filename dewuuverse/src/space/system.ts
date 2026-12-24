import { BufferAttribute, BufferGeometry, Color, Group, Mesh, PerspectiveCamera, Quaternion, Scene, Vector3, Vector4, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { HUE } from "../engine/hue";
import { light } from "../engine/light";
import { earth, HERE, type EarthBall } from "./earth";
import { garbaMap, mailMap, photoMap } from "./maps";
import { ball, paintMap } from "./planets";
import { Sun } from "./sun";
import { Gas, clamp, cover, ease, mix, pixel, solid, turn, type Uniforms } from "./view";
import { wordRing, type Ring } from "./words";

/* The Dewuu system: one sun, and everything turns around it. */
export type Id = "sun" | "garba" | "moments" | "earth" | "moon" | "rings" | "letters" | "laws" | "yours";
type Orbit = { r: number; size: number; a: number; tilt: number; spin: number; from: number; /** for the home, seen from above: its place, its distance, its size. Chosen so that no world and no name ever comes to lie on another */ up: [number, number, number] };
export const ORBITS: Record<Id, Orbit> = {
  sun: { r: 0, size: 3, a: 0, tilt: .1, spin: .02, from: 0, up: [0, 0, 4.2] },
  garba: { r: 9, size: .95, a: 2.3, tilt: .35, spin: .10, from: .3, up: [3.92, 16.5, 3] },
  moments: { r: 14, size: 1.35, a: 5.2, tilt: .22, spin: .045, from: 2.1, up: [2.53, 24.5, 3.8] },
  earth: { r: 20, size: 1.3, a: .32, tilt: .41, spin: .030, from: 0, up: [.51, 33.5, 3.9] },
  moon: { r: 3.4, size: .42, a: 1.2, tilt: .1, spin: .05, from: 1, up: [5.11, 9, 1.6] },
  rings: { r: 31, size: 2.5, a: .82, tilt: .44, spin: .08, from: 0, up: [1.51, 44, 4.6] },
  letters: { r: 42, size: 1.5, a: 3.35, tilt: -.25, spin: .05, from: 1.5, up: [5.81, 52.5, 4.1] },
  laws: { r: 51, size: 1.45, a: 1.75, tilt: .3, spin: .04, from: 0, up: [2.67, 59, 4] },
  yours: { r: 60, size: 1.3, a: 4.4, tilt: .1, spin: .07, from: 0, up: [4.98, 65, 3.8] },
};
/** the side from which the home is seen */
export const FRONT = 1.15;
export const WORLDS = Object.keys(ORBITS) as Id[];
const Y = new Vector3(0, 1, 0), AX = new Vector3();

/* the cloud the planets are made of */
const DUST = /* glsl */ `
uniform float uAge, uHot; uniform float uOrb[7]; uniform mat3 uHue;
float dens(vec3 p, out float r) {
  r = length(p.xz); float h = .30 + .050 * r, y = p.y / h; if (abs(y) > 2.4 || r > 72.) return 0.; float a = uT * 3.4 / pow(max(r, 3.), 1.15) + r * .10, s = sin(a), c = cos(a); vec3 q = vec3(c * p.x - s * p.z, p.y * 1.6, s * p.x + c * p.z) * .021;
  vec4 n = texture(uN, q), m = texture(uN, q * 3.3 + n.rga * .12); float d = smoothstep(.36, .80, n.r * .55 + m.b * .33 + m.r * .22) * exp(-y * y * 1.6); float line = texture(uN, vec3(r * .034, .31, .62)).r; d *= .25 + 1.6 * smoothstep(.32, .68, line); d *= smoothstep(3.4, 7., r) * (1. - smoothstep(40., 72., r));
  for (int i = 0; i < 7; i++) { float w = .55 + uOrb[i] * .035; d *= 1. - .93 * smoothstep(.05, .42, uAge) * exp(-sq((r - uOrb[i]) / w)); } return d * (1. - smoothstep(.35, 1., uAge)) * 1.25;
}
void main() {
  vec3 rd = ray(), ro = uCam; float H = 9., t0 = 0., t1 = 220.; if (abs(rd.y) > 1e-4) { float a = (-H - ro.y) / rd.y, b = (H - ro.y) / rd.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } else if (abs(ro.y) > H) t1 = 0.;
  float B = dot(ro, rd), C = dot(ro, ro) - 72. * 72., D = B * B - C; if (D > 0.) { t0 = max(t0, -B - sqrt(D)); t1 = min(t1, -B + sqrt(D)); } else t1 = 0.; vec3 L = vec3(0.); float T = 1.;
  // the sun is in front of what lies behind it
  float bs = B, cs = dot(ro, ro) - 9., ds = bs * bs - cs; if (ds > 0. && -bs - sqrt(ds) > 0.) t1 = min(t1, -bs - sqrt(ds));
  if (t1 > t0) { float n = 44., dt = (t1 - t0) / n, t = t0 + dt * jitter(); for (int i = 0; i < 44; i++) { vec3 p = ro + rd * t; float r, d = dens(p, r); if (d > .003) { float s = d * dt * .34, a = 1. - exp(-s); float k = 26. / (r * 1.1 + 4.) ; vec3 c = mix(vec3(1., .60, .28), vec3(1., .24, .30), smoothstep(6., 24., r)); c = mix(c, vec3(.42, .20, .72), smoothstep(22., 52., r)); vec3 out_ = normalize(p); float fw = .6 + 1.1 * pow(max(dot(rd, -out_) * -1., 0.), 3.); L += T * a * c * k * fw * uHot * (.35 + .9 * exp(-d * 1.4)); T *= 1. - a; if (T < .02) break; } t += dt; } }
  o = vec4(max(uHue * L, 0.) * .42, T);
}`;

/* the ways of the planets: thin lines of light that are always one pixel wide */
const WAY_V = /* glsl */ `in vec3 position; in vec3 next; uniform vec2 uPx; uniform float uThick; uniform vec4 uGap; out float vS, vD, vG; void main() { vec4 w = modelMatrix * vec4(position.x, 0., position.y, 1.), n = modelMatrix * vec4(next.x, 0., next.y, 1.); vec4 a = projectionMatrix * viewMatrix * w, b = projectionMatrix * viewMatrix * n; vec2 d = b.xy / max(b.w, .01) - a.xy / max(a.w, .01); d.x *= uPx.y / uPx.x; d = normalize(d + 1e-6); vec2 m = vec2(-d.y, d.x) * position.z; vS = position.z; vD = distance(w.xyz, cameraPosition); vG = distance(w.xyz, uGap.xyz) / uGap.w; a.xy += m * uPx * uThick * a.w; gl_Position = a; }`;
const WAY_F = /* glsl */ `in float vS, vD, vG; uniform vec3 uCol; uniform float uK, uNearFade; void main() { float a = (1. - smoothstep(.2, 1., abs(vS))) * smoothstep(uNearFade * .3, uNearFade, vD) * smoothstep(1.05, 1.9, vG); o = vec4(uCol * a * uK, 0.); }`;
const WAY = (() => { const n = 256, p = new Float32Array((n + 1) * 6), q = new Float32Array((n + 1) * 6), ix: number[] = []; for (let i = 0; i <= n; i++) for (const s of [0, 1]) { const a = (i / n) * 6.283185, b = ((i + 1) / n) * 6.283185; p.set([Math.cos(a), Math.sin(a), s * 2 - 1], (i * 2 + s) * 3); q.set([Math.cos(b), Math.sin(b), 0], (i * 2 + s) * 3); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("next", new BufferAttribute(q, 3)); g.setIndex(ix); return g; })();

type Ball = { mesh: Mesh; u: Uniforms };
export class System implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(50, 1, .008, 900); readonly look = { exposure: 1, glow: .42, cut: .8, vignette: .38, fade: 1, grain: .02 };
  readonly balls = {} as Record<Id, Ball>; readonly at = {} as Record<Id, Vector3>; ring!: Ring; earth!: EarthBall; readonly sun: Sun; readonly groups = {} as Record<Id, Group>;
  readonly ready: Promise<void>; private sky; private gas: Gas; private ways: { mesh: Mesh; u: Uniforms; id: Id }[] = [];
  /** how old each world is: 0 not born, 1 finished */
  readonly age = Object.fromEntries(WORLDS.map((w) => [w, 1])) as Record<Id, number>;
  /** 0 a cloud of dust, 1 clean */
  dusty = 1; lines = 0; clock = 0; /** how far the worlds have turned around themselves */ turn = 0; bright = 1; /** the ringed world steps back when one reads what is written around it */ ringK = 1; /** how far the last world is: it is still warm until somebody finishes it */ made = .6; private madeNow = .6; /** the places of the home instead of those of the film */ homely = false; phase = 0; /** 1: seen from above, where the worlds are drawn bigger than they are */ far = 0; private marked: Id | null = null; private held = false;
  constructor(private stage: Stage, private noise: Data3DTexture) {
    this.sun = new Sun(noise, stage.time); this.scene.add(this.sun.group); this.sun.group.scale.setScalar(ORBITS.sun.size);
    this.sky = cover(`${SKY} uniform float uK; void main() { o = vec4(sky(normalize(vRay), uPix) * uK, 0.); }`, { uN: { value: noise }, uPix: { value: .001 }, uMilky: { value: new Vector3(.34, .84, -.42).normalize() }, uMilk: { value: 1.35 }, uStars: { value: .62 }, uK: { value: 1 } }, -20); this.scene.add(this.sky);
    this.gas = new Gas(stage, noise, DUST, { uAge: { value: 0 }, uHot: { value: 1 }, uHue: HUE, uOrb: { value: ["garba", "moments", "earth", "rings", "letters", "laws", "yours"].map((k) => ORBITS[k as Id].r) } }, 1 / 3, 1); this.scene.add(this.gas.mesh);
    for (const id of WORLDS) { this.at[id] = new Vector3(); this.groups[id] = new Group(); this.scene.add(this.groups[id]); if (id !== "sun" && id !== "moon") { const u: Uniforms = { uPx: { value: stage.post.film.uniforms.uTint.value }, uThick: { value: 1 }, uCol: { value: new Color(1, .72, .58) }, uK: { value: 0 }, uNearFade: { value: 6 }, uGap: { value: new Vector4(0, 0, 0, 1) } }; u.uPx.value = { x: 1, y: 1 }; const m = new Mesh(WAY, solid(WAY_V, WAY_F, u, { blend: "add", side: 2, depthWrite: false })); m.scale.setScalar(ORBITS[id].r); m.frustumCulled = false; m.renderOrder = 0; this.scene.add(m); this.ways.push({ mesh: m, u, id }); } }
    this.ready = this.make();
  }
  /** paints the worlds, one after another, so that the page never stands still for long */
  private async make() {
    const { noise, stage } = this, t = stage.time, gl = stage.gl, most = gl.capabilities.maxTextureSize, w = Math.min(light ? 1024 : 2048, most), rest = () => new Promise<void>((r) => setTimeout(r, 0));
    const add = async (id: Id, b: Ball) => { this.balls[id] = b; this.groups[id].add(b.mesh); b.mesh.scale.setScalar(ORBITS[id].size); await rest(); };
    this.earth = await earth(noise, t); await add("earth", this.earth);
    await add("rings", ball(paintMap(gl, noise, 0, w), noise, t, { bump: .5, air: [1, .62, .55], tex: w })); await add("moon", ball(paintMap(gl, noise, 1, w), noise, t, { bump: 6, airK: 0, tex: w }));
    await add("laws", ball(paintMap(gl, noise, 3, w), noise, t, { bump: 2.2, gloss: .5, air: [.4, .6, 1], tex: w })); await add("yours", ball(paintMap(gl, noise, 4, w), noise, t, { gloss: .30, air: [.66, .84, 1], tex: w }));
    await add("garba", ball(garbaMap(w), noise, t, { gloss: 1, air: [1, .5, .4], tex: w })); await add("letters", ball(mailMap(w), noise, t, { air: [.7, .8, 1], tex: w })); await add("moments", ball(await photoMap(Math.min(2048, most)), noise, t, { self: .42, air: [1, .7, .55], tex: w }));
    this.ring = wordRing(noise, t); const g = this.groups.rings; this.ring.words.scale.setScalar(ORBITS.rings.size); this.ring.ring.scale.setScalar(ORBITS.rings.size); g.add(this.ring.ring, this.ring.words);
  }
  /** where a world is at a time of the system's own clock */
  where(id: Id, clock = this.clock, to = new Vector3()): Vector3 {
    const o = ORBITS[id], far = this.far, r = mix(o.r, o.up[1], far); if (id === "moon") { this.where("earth", clock, to); let a = this.homely ? o.up[0] + FRONT + this.phase : o.a + clock * .012; if (this.homely) a += turn(a, FRONT + 1.5708) * far; return to.add(AX.set(Math.cos(a) * r, mix(.5 * Math.sin(a + 1), 2, far), Math.sin(a) * r)); }
    if (!o.r) return to.set(0, 0, 0); const a = this.homely ? o.up[0] + FRONT + this.phase : o.a + (clock * .16) / Math.pow(o.r, 1.5); return to.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
  /** a point of the ring (angle, distance in sizes of the world), and the direction away from its flat side */
  ringPoint(a: number, d: number, h = 0) { const o = ORBITS.rings, g = this.groups.rings; g.rotation.set(o.tilt * .55, 0, o.tilt); return new Vector3(Math.cos(a) * d * o.size, h * o.size, Math.sin(a) * d * o.size).applyEuler(g.rotation).add(this.where("rings")); }
  /** how big a world is drawn right now */
  size(id: Id) { return mix(ORBITS[id].size, ORBITS[id].up[2], this.far); }
  mark(id: Id | null) { this.marked = id; }
  /** puts everything where it belongs; the eye has to be set before */
  place() {
    this.madeNow += (this.made - this.madeNow) * .03;
    const { stage: s, cam } = this, right = AX.set(cam.matrixWorld.elements[0], cam.matrixWorld.elements[1], cam.matrixWorld.elements[2]).clone(), up = new Vector3(cam.matrixWorld.elements[4], cam.matrixWorld.elements[5], cam.matrixWorld.elements[6]);
    for (const id of WORLDS) {
      const o = ORBITS[id], p = this.where(id, this.clock, this.at[id]), g = this.groups[id], b = this.balls[id], age = this.age[id]; g.position.copy(p); if (!b) continue; const k = ease(age, 0, .35); g.visible = age > 0 && this.bright > 0;
      if (id !== "earth" || !this.held) g.rotation.set(o.tilt * .55, 0, o.tilt); if (id !== "earth" || !this.held) b.mesh.rotation.y = o.from + this.turn * o.spin; b.mesh.scale.setScalar(this.size(id) * Math.max(.001, k)); (b.u.uSun.value as Vector3).set(0, 0, 0); b.u.uBuild.value = id === "yours" && age >= 1 ? this.madeNow + .05 * (1 - this.madeNow) * 2.4 * Math.sin(s.time.value * .4) : clamp((age - .22) / .78); b.u.uK.value = this.bright * (id === "rings" ? this.ringK : 1);
    }
    if (this.ring) { const u = this.ring.u, z = this.size("rings"); this.ring.ring.scale.setScalar(z); this.ring.words.scale.setScalar(z); (u.uAt.value as Vector3).copy(this.at.rings); (u.uSun.value as Vector3).set(0, 0, 0); u.uBuild.value = clamp((this.age.rings - .45) / .55); u.uK.value = this.bright; this.ring.ring.visible = this.ring.words.visible = this.age.rings > .45; }
    (this.sun.u.uRight.value as Vector3).copy(right); (this.sun.u.uUp.value as Vector3).copy(up); this.sun.group.rotation.y = this.turn * .02; this.sun.u.uK.value = this.bright;
    this.sky.material.uniforms.uPix.value = pixel(s, cam.fov) * .9; this.sky.material.uniforms.uK.value = this.bright;
    for (const w of this.ways) { const v = w.u.uPx.value as { x: number; y: number }; v.x = 1 / s.width; v.y = 1 / s.height; w.u.uThick.value = 1.15 * s.dpr * (this.marked === w.id ? 1.7 : 1); (w.u.uGap.value as Vector4).set(this.at[w.id].x, this.at[w.id].y, this.at[w.id].z, this.size(w.id) * (w.id === "rings" ? 2 : 1)); w.mesh.scale.setScalar(mix(ORBITS[w.id].r, ORBITS[w.id].up[1], this.far)); w.u.uK.value = this.lines * (this.marked === w.id ? .95 : this.marked ? .16 : .30) * this.bright; w.mesh.visible = this.lines > .01; w.u.uNearFade.value = 5 + ORBITS[w.id].r * .12; }
    this.gas.u.uAge.value = this.dusty; this.gas.mesh.visible = this.dusty < .985;
  }
  before() { if (this.gas.mesh.visible) this.gas.run(this.cam); }
  warm() { return this.gas.warm(); }
  /** how much light falls on the dust */
  dust(hot: number) { this.gas.u.uHot.value = hot; }
  /** turns the earth so that a side of it looks into a direction */
  turnEarth(dir: Vector3 | null, k = 1) { this.held = !!dir; if (!dir) { this.balls.earth.mesh.rotation.set(0, 0, 0); return; } const m = this.balls.earth.mesh, g = this.groups.earth; g.rotation.set(0, 0, 0); g.updateMatrixWorld(); const q = new Quaternion().setFromUnitVectors(HERE.clone().normalize(), dir.clone().normalize()), north = Y.clone().applyQuaternion(q), side = dir.clone().normalize(), want = Y.clone().sub(side.clone().multiplyScalar(Y.dot(side))).normalize(), is = north.sub(side.clone().multiplyScalar(north.dot(side))).normalize(), a = Math.atan2(is.clone().cross(want).dot(side), is.dot(want)); m.quaternion.slerp(new Quaternion().setFromAxisAngle(side, a).multiply(q), k); }
}
