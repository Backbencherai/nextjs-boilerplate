import { BufferAttribute, BufferGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, PerspectiveCamera, Scene, Vector3, type Data3DTexture, type Texture, type WebGLRenderTarget } from "three";
import { LinearFilter, LinearMipmapLinearFilter } from "three";
import { bitmap, json, shapes, type Shape } from "../engine/assets";
import { light } from "../engine/light";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { fit, fromBitmap, layers, tex } from "../engine/tex";
import { ratio } from "../photos";
import { City, HAZE } from "./city";
import { clamp, cover, ease, pixel, solid, type Uniforms } from "../space/view";

/* Our roof: a cloth, a projector, two cups of tea, and every photo of the two as a film. */
export type Plan = { top: [number, number]; tops: [number, number]; screen: { at: V3; w: number; h: number }; bulbs: V3[]; door: V3; flames: V3[]; kandils: { at: V3; c: number; s: number }[]; wires: V3[][]; spots: Record<string, V3> };
type V3 = [number, number, number];
const MATS = ["plaster", "concrete", "metal", "wood", "tin", "tile", "cloth", "brick", "road", "pave", "fan", "metal", "wall"];

const SET_V = /* glsl */ `in vec3 position, normal; in vec2 uv, luv; in float layer; in vec4 tint, la, lb; out vec3 vP, vN, vC, vA, vB; out vec2 vU, vL; flat out int vM;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vU = uv / 2.56; vL = luv; vM = int(layer + .5); vC = tint.rgb * tint.rgb * 2.; vA = la.rgb; vB = lb.rgb; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SET_F = /* glsl */ `in vec3 vP, vN, vC, vA, vB; in vec2 vU, vL; flat in int vM; uniform sampler2DArray tArt; uniform sampler2D tRug, tA, tB, tMirror; uniform mat4 uMirror; uniform vec2 uTop, uTops; uniform vec3 uFilm, uLamps; uniform float T, uK, uFlat, uWet; ${HAZE}
vec3 sq(vec3 c) { return c * c; }
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; vec3 alb = (vM == 13 ? texture(tRug, vU).rgb : vM == 11 ? vec3(.04) : texture(tArt, vec3(vU, float(vM))).rgb) * vC;
  vec3 A = uFlat > .5 ? sq(texture(tA, vL).rgb) * uTop.x : sq(vA) * uTops.x, B = uFlat > .5 ? sq(texture(tB, vL).rgb) * uTop.y : sq(vB) * uTops.y;
  vec3 E = A * uLamps + B * uFilm; float wet = 0.; vec3 c;
  if (vM == 9 && N.y > .9) {
    float n = noise(vP.xz * .62 + 3.7) * .62 + noise(vP.xz * 1.9) * .26 + noise(vP.xz * 5.) * .12; wet = smoothstep(.50, .60, n) * uWet; float damp = smoothstep(.34, .56, n) * uWet; alb *= mix(1., .52, damp); c = alb * E;
    vec4 m = uMirror * vec4(vP, 1.); vec2 u = m.xy / m.w * .5 + .5; vec2 bump = (vec2(noise(vP.xz * 26.), noise(vP.xz * 26. + 40.)) - .5) * mix(.030, .0035, wet) + (vec2(noise(vP.xz * 7. + T * .35), noise(vP.xz * 7. - T * .3)) - .5) * .004 * wet; float f = pw(1. - max(dot(N, V), 0.), 5.), k = mix(.045 + .22 * damp, .10 + .55 * wet, wet) * (.35 + 1.4 * f) + .5 * f * damp;
    vec3 r = textureLod(tMirror, u + bump, mix(4.2, .6, wet)).rgb; c += r * min(k, .85);
  } else c = alb * E;
  if (vM == 2) { vec3 R = reflect(-V, N); c += E * .10 * pow(clamp(R.y * .5 + .5, 0., 1.), 2.) * (.4 + pw(1. - max(dot(N, V), 0.), 3.) * 2.); }
  o = vec4(haze(c, vP, cameraPosition) * uK, 0.);
}`;

const CLOTH_V = /* glsl */ `in vec3 position; uniform vec3 uAt; uniform vec2 uHalf; uniform float T, uWind; out vec2 vU; out vec3 vN, vP;
float wave(vec2 p) { float pin = (1. - pow(abs(p.y), 6.)) * .8 + .2; return (sin(p.x * 3.1 + T * .9 + p.y * 1.3) * .030 + sin(p.x * 6.7 - T * 1.3 + p.y * 2.) * .012 + sin(p.y * 4. + T * .7) * .014) * pin * uWind; }
void main() { vec2 p = position.xy; vU = p * .5 + .5; float e = .02, z = wave(p); vN = normalize(vec3(-(wave(p + vec2(e, 0.)) - z) / (e * uHalf.x), -(wave(p + vec2(0., e)) - z) / (e * uHalf.y), 1.)); vec3 q = uAt + vec3(p * uHalf, z); vP = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
const PICTURE = /* glsl */ `
uniform sampler2D tPic, tOld, tLead; uniform vec4 uShape; uniform float uMix, uLead, uOn, uRoll; uniform vec2 uHalf;
/* a photo inside the frame of light of the projector, w: how much of it is picture. What a tall photo leaves free is filled with its own colours, out of focus */
vec4 one(sampler2D t, float r, vec2 q, float lod) {
  vec2 f = uHalf * .975; bool wide = r > f.x / f.y; vec2 h = wide ? vec2(f.x, f.x / r) : vec2(f.y * r, f.y), a = abs(q) - h, b = abs(q) - f; float d = max(a.x, a.y), in_ = (1. - smoothstep(-.012, .012, d)); vec3 c = textureLod(t, clamp(q / h * .5 + .5, .002, .998), lod).rgb;
  if (in_ < 1.) { vec2 u = q / (wide ? vec2(f.y * r, f.y) : vec2(f.x, f.x / r)) * .5 + .5; vec3 s = textureLod(t, u, 6.).rgb; if (lod < 1.) { for (int i = 0; i < 6; i++) { float n = float(i) * 1.0472; s += textureLod(t, u + vec2(cos(n), sin(n)) * .05, 6.).rgb; } s /= 7.; } c = mix(s * .34 * (1. - .5 * exp(-max(d, 0.) * 6.)), c, in_); }
  return vec4(c, (1. - smoothstep(-.012, .012, max(b.x, b.y))));
}
vec4 film(vec2 u, float lod) {
  vec2 q = (u * 2. - 1.) * uHalf; q.y += uRoll; vec4 a = one(tOld, uShape.y, q, lod), b = one(tPic, uShape.x, q, lod); vec4 c = mix(a, b, uMix); c.rgb *= c.a; 
  if (uLead > 0.) { vec4 l = texture(tLead, u); float an = atan(q.x, q.y) / 6.2831853 + .5, sw = step(fract(uLead), an); float r = length(q); vec3 k = vec3(.80, .72, .58) * mix(.62, .84, sw); k *= 1. - .75 * (1. - smoothstep(.004, .010, abs(r - 1.10))) - .75 * (1. - smoothstep(.004, .010, abs(r - .92))); k *= 1. - .6 * (1. - smoothstep(.002, .006, min(abs(q.x), abs(q.y)))); k = mix(k, vec3(.05, .035, .03), l.a); c = mix(c, vec4(k, 1.), step(.001, uLead)); }
  return c * uOn;
}`;
const CLOTH_F = /* glsl */ `in vec2 vU; in vec3 vN, vP; uniform float T, uK; uniform vec3 uLamps; ${PICTURE} void main() {
  vec4 f = film(vU, 0.); vec3 N = normalize(vN); float fold = 1. + N.x * .55 + N.y * .30; float weave = 1. + .025 * (hash(floor(vU * vec2(900., 600.))) - .5); vec2 e = min(vU, 1. - vU) * uHalf * 2.; float hem = smoothstep(.0, .02, min(e.x, e.y)); vec3 bare = vec3(.105, .072, .046) * uLamps * fold * (.75 + .25 * hem) + vec3(.05, .042, .032) * uOn * (1. - f.a);
  if (!gl_FrontFacing) { o = vec4((bare + f.rgb * .35) * uK, 0.); return; }
  float a = max(f.a, 0.); vec3 pic = f.rgb * clamp(fold, .86, 1.12) * weave + vec3(.012, .009, .006) * uOn; o = vec4(mix(bare, pic, a) * uK, a * uK * .92);
}`;
const BEAM_F = /* glsl */ `uniform vec3 uLens, uAt; uniform float T, uK, uBeam; ${PICTURE}
void main() {
  vec3 rd = normalize(vRay), ro = cameraPosition; float L = uLens.z - uAt.z; float t0 = (uLens.z - .04 - ro.z) / rd.z, t1 = (uAt.z + .06 - ro.z) / rd.z; if (abs(rd.z) < 1e-3) discard; if (t0 > t1) { float q = t0; t0 = t1; t1 = q; } t0 = max(t0, 0.); if (t1 <= t0) discard;
  // cut the way of the eye down to the piece inside the pyramid of light
  for (int i = 0; i < 4; i++) { float s = i < 2 ? 1. : -1.; bool h = i % 2 == 0; float o0 = h ? ro.x - uLens.x : ro.y - uLens.y, d0 = h ? rd.x : rd.y, c1 = h ? uAt.x - uLens.x : uAt.y - uLens.y, w = h ? uHalf.x : uHalf.y; float a = o0 * s - (c1 * s + w) * (uLens.z - ro.z) / L, b = d0 * s + (c1 * s + w) * rd.z / L; if (abs(b) < 1e-5) { if (a > 0.) discard; continue; } float t = -a / b; if (b > 0.) t1 = min(t1, t); else t0 = max(t0, t); }
  if (t1 <= t0) discard; float n = 7., dt = (t1 - t0) / n, t = t0 + dt * ign(gl_FragCoord.xy); vec3 c = vec3(0.);
  for (int i = 0; i < 7; i++) { vec3 p = ro + rd * t; float s = clamp((uLens.z - p.z) / L, .02, 1.); vec2 m = mix(uLens.xy, uAt.xy, s), q = (p.xy - m) / (s * uHalf); vec3 f = film(q * .5 + .5, 5.).rgb + .02; float d = .35 + .9 * noise(p.xz * 1.1 + vec2(T * .10, p.y * 1.7 - T * .06)); float mote = smoothstep(.986, 1., noise(p.xy * 60. + p.z * 41. + T * .4)) * 3.; c += f * (d + mote) * dt / (s * s * 16. + .35) * (1. - .75 * smoothstep(.55, 1., s)); t += dt; }
  o = vec4(c * .16 * uBeam * uK, 0.);
}`;

const DOT_V = /* glsl */ `in vec3 position; in vec4 at; in vec4 col; uniform float T, uSize, uDots; out vec2 vQ; out vec4 vC; flat out float vR; void main() { vec4 v = viewMatrix * vec4(at.xyz, 1.); float s = uSize * at.w; float px = -v.z * uDots; vR = max(1., 1.6 * px / (s * .16)); v.xy += position.xy * s; vQ = position.xy; vC = col; gl_Position = projectionMatrix * v; gl_Position.z -= .0006 * gl_Position.w; }`;
const BULB_F = /* glsl */ `in vec2 vQ; in vec4 vC; flat in float vR; uniform float T, uK, uLit; void main() { float r = length(vQ); if (r > 1.) discard; float core = exp(-sq(r / (.16 * vR)) * 1.6) / (vR * vR); float tw = .94 + .06 * sin(T * 2. + vC.a * 60.); vec3 c = vC.rgb * (core * 6.5 + .055 * sq(1. - r) / (r + .22)) + vec3(1., .9, .7) * core * 2.; o = vec4(c * tw * uK * uLit, 0.); }`;
const FLAME_F = /* glsl */ `in vec2 vQ; in vec4 vC; flat in float vR; uniform float T, uK; void main() { vec2 q = vQ; float s = vC.a * 40.; q.x += (noise(vec2(T * 2.1 + s, 1.)) - .5) * .10 * (q.y + .2); vec2 p = vec2(q.x, q.y - .02) / vec2(.12, .34 * (.92 + .16 * noise(vec2(T * 5. + s, 3.)))); p.x /= max(.12, 1. - pow(clamp(p.y * .5 + .5, 0., 1.), 1.6)); float d = length(p), f = (1. - smoothstep(.35, 1., d)); vec3 c = mix(vec3(1., .38, .06), vec3(1., .88, .55), smoothstep(.2, .9, f + .3 * (.5 - p.y))) * f * 3.4; float r = length(vQ); c += vec3(1., .42, .12) * .06 * pow(max(1. - r, 0.), 2.) / (r + .16) * (.85 + .3 * noise(vec2(T * 6. + s, 0.))); if (r > 1.) discard; o = vec4(c * uK, 0.); }`;
const LAN_V = /* glsl */ `in vec3 position; in vec3 col; in float part; in vec4 hang; uniform float T; out vec3 vC, vQ; void main() { float s = sin(T * .8 + hang.x * 3.) * .05, s2 = sin(T * 1.4 + hang.z * 2. + position.y * 3.) * .06 * max(0., -.22 - position.y); vec3 q = position * hang.w; q.xz += vec2(s, s * .4) * (position.y - .4) * -1. + vec2(s2, s2 * .5); vC = col * (part > .5 ? .5 : 1.); vQ = position; gl_Position = projectionMatrix * viewMatrix * vec4(q + hang.xyz, 1.); }`;
const LAN_F = /* glsl */ `in vec3 vC, vQ; uniform float uK, uLit; void main() { float g = exp(-sq((vQ.y + .02) * 5.)); o = vec4(vC * (.16 + 1.25 * g) * uK * uLit, 0.); }`;
const WIRE_V = /* glsl */ `in vec3 position, next; in float side; uniform vec2 uPx; uniform float uThick; void main() { vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.), b = projectionMatrix * viewMatrix * vec4(next, 1.); vec2 d = b.xy / max(b.w, .01) - a.xy / max(a.w, .01); d.x *= uPx.y / uPx.x; d = normalize(d + 1e-6); a.xy += vec2(-d.y, d.x) * side * max(uPx * uThick, vec2(.0)) * a.w; gl_Position = a; }`;

function geometry(s: Shape) { const g = new BufferGeometry(), a = (n: string, v: ArrayLike<number> | undefined, k: number, norm = false) => v && g.setAttribute(n, new BufferAttribute(v as Float32Array, k, norm)); a("position", s.P, 3); a("normal", s.N, 3, true); a("uv", s.U, 2); a("luv", s.L ?? new Uint16Array(s.count * 2), 2, true); a("layer", s.M, 1); a("tint", s.C, 4, true); a("la", s.A ?? new Uint8Array(s.count * 4), 4, true); a("lb", s.B ?? new Uint8Array(s.count * 4), 4, true); g.setIndex(new BufferAttribute(s.F, 1)); return g; }
const quads = (at: number[], col: number[]) => { const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("at", new InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("col", new InstancedBufferAttribute(new Float32Array(col), 4)); g.instanceCount = at.length / 4; return g; };
const PAPER = [[1, .42, .08], [1, .14, .38], [1, .70, .10], [.24, 1, .32], [.30, .50, 1], [1, .20, .09]];

/** the colour a photo throws into the night */
async function average(b: ImageBitmap | HTMLCanvasElement) { const c = document.createElement("canvas"); c.width = c.height = 8; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(b, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, q = 0, l = 0; for (let i = 0; i < 256; i += 4) { r += (d[i] / 255) ** 2.2; q += (d[i + 1] / 255) ** 2.2; l += (d[i + 2] / 255) ** 2.2; } return new Vector3(r / 64, q / 64, l / 64); }

export class Roof implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(56, 1, .05, 9000); readonly look = { exposure: 1.05, glow: .34, cut: .8, vignette: .34, fade: 1, grain: .022, fadeColor: [0, 0, 0] as [number, number, number] };
  plan!: Plan; readonly city: City; readonly set = new Group(); readonly ready: Promise<void>; readonly sky; private k = { value: 1 }; private u!: Uniforms; private film: Uniforms; private lit = { value: 1 }; private dots = { value: .001 }; private reels: Mesh[] = []; private wire!: Uniforms;
  private mirror: WebGLRenderTarget | null = null; private mcam = new PerspectiveCamera(); private floor: Mesh[] = []; private beam; private now: Vector3 = new Vector3(); private was: Vector3 = new Vector3(); private changed = -9; private pics = new Map<string, { t: Texture; c: Vector3 }>(); private lead: { t: Texture; n: number }[] = [];
  /** 1 all lamps on, 0 only the film */
  lamps = 1; on = 1; clear = 1; beamK = 1;
  constructor(private stage: Stage, noise: Data3DTexture) {
    this.city = new City(noise, stage.time, this.k);
    this.sky = cover(`${SKY} uniform float uK, uClear; ${HAZE} void main() { vec3 d = normalize(vRay); vec3 s = sky(d, uPix) * smoothstep(.02, .30, d.y) * uClear; o = vec4((s + hazeCol(d)) * uK, 0.); }`, { uN: { value: noise }, uPix: { value: .001 }, uMilky: { value: new Vector3(.86, .33, .25).normalize() }, uMilk: { value: 1.9 }, uStars: { value: .95 }, uK: this.k, uClear: { value: 1 }, uHaze: { value: 1 } }, -20);
    this.film = { tPic: { value: null }, tOld: { value: null }, tLead: { value: null }, uShape: { value: { x: 1, y: 1, z: 0, w: 0 } }, uMix: { value: 1 }, uLead: { value: 0 }, uOn: { value: 1 }, uRoll: { value: 0 }, uHalf: { value: { x: 2.22, y: 1.47 } }, uAt: { value: new Vector3() }, uLens: { value: new Vector3() }, T: stage.time, uK: this.k, uWind: { value: 1 }, uLamps: { value: new Vector3(1, 1, 1) }, uBeam: { value: 1 } };
    this.beam = cover(BEAM_F, this.film, 8, "add"); this.scene.add(this.sky, this.city.group, this.set); this.set.add(this.beam); this.ready = this.make(); stage.sized.push(() => { this.mirror?.dispose(); this.mirror = null; });
  }
  private async make() {
    const { stage, k } = this, gl = stage.gl, [plan, s, a, b, art, rug] = await Promise.all([json("/roof/roof.json") as Promise<Plan>, shapes("/roof/roof.bin"), tex("/roof/light-a.webp", { color: false, mips: false }), tex("/roof/light-b.webp", { color: false, mips: false }), layers(MATS.map((m) => `/roof/m-${m}.webp`), light ? 384 : 512), tex("/roof/m-rug.webp", { wrap: "repeat", sharp: 4 }), this.city.ready]); this.plan = plan;
    const u = (this.u = { tArt: { value: art }, tRug: { value: rug }, tA: { value: a }, tB: { value: b }, tMirror: { value: null }, uMirror: { value: new Matrix4() }, uTop: { value: { x: plan.top[0], y: plan.top[1] } }, uTops: { value: { x: plan.tops[0], y: plan.tops[1] } }, uFilm: { value: new Vector3() }, uLamps: this.film.uLamps, T: stage.time, uK: k, uHaze: { value: 1 }, uWet: { value: 1 } }) as Uniforms;
    for (const n of ["big", "small"]) { const m = new Mesh(geometry(s[n]), solid(SET_V, SET_F, { ...u, uFlat: { value: n === "big" ? 1 : 0 } }, { side: n === "big" ? 0 : 2 })); m.frustumCulled = false; if (n === "big") this.floor.push(m); this.set.add(m); }
    if (s.reel) for (const n of ["reel1", "reel2"]) { const g = geometry(s.reel), one = (v: number[]) => new Uint8Array(Array.from({ length: s.reel.count * 4 }, (_, i) => v[i % 4])); g.setAttribute("la", new BufferAttribute(one([30, 22, 14, 0]), 4, true)); g.setAttribute("lb", new BufferAttribute(one([16, 16, 16, 0]), 4, true)); const m = new Mesh(g, solid(SET_V, SET_F, { ...u, uFlat: { value: 0 } }, { side: 2 })); m.position.set(...plan.spots[n]); this.reels.push(m); this.set.add(m); }
    // the cloth
    const nx = 44, ny = 28, P: number[] = [], ix: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push((i / nx) * 2 - 1, (j / ny) * 2 - 1, 0); if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix); (this.film.uAt.value as Vector3).set(...plan.screen.at); (this.film.uLens.value as Vector3).set(...plan.spots.lens); this.film.uHalf.value = { x: plan.screen.w / 2, y: plan.screen.h / 2 }; const cloth = new Mesh(g, solid(CLOTH_V, CLOTH_F, this.film, { side: 2 })); cloth.frustumCulled = false; this.set.add(cloth);
    // lamps, flames, paper lanterns, wires
    const seed = (i: number) => (i * .6180339) % 1, dot = (at: number[], col: number[], size: number, fs: string) => { const m = new Mesh(quads(at, col), solid(DOT_V, fs, { T: stage.time, uK: k, uLit: this.lit, uDots: this.dots, uSize: { value: size } }, { blend: "add", depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; this.set.add(m); };
    dot(plan.bulbs.flatMap((p) => [...p, 1]), plan.bulbs.flatMap((_, i) => [1, .60, .25, seed(i)]), .19, BULB_F); dot([...plan.door, 1.7], [1, .72, .40, .3], .19, BULB_F); dot(plan.flames.flatMap((p) => [p[0], p[1] + .035, p[2], 1]), plan.flames.flatMap((_, i) => [1, .6, .2, seed(i)]), .13, FLAME_F);
    const lp: number[] = [], lc: number[] = [], la: number[] = [], lh: number[] = [], li: number[] = []; for (const q of plan.kandils) { const c1 = PAPER[q.c], c2 = PAPER[(q.c + 2) % 6], ring = [[.06, .24], [.19, .11], [.19, -.11], [.06, -.24]], tri = (v: number[][], c: number[], part: number) => { const b0 = lp.length / 3; v.forEach((p) => { lp.push(...p); lc.push(...c); la.push(part); lh.push(...q.at, q.s); }); for (let i = 2; i < v.length; i++) li.push(b0, b0 + i - 1, b0 + i); }; for (let i = 0; i < 8; i++) { const an = (i / 8) * 6.2832, bn = ((i + 1) / 8) * 6.2832, at = (r: number, y: number, z: number) => [Math.cos(z) * r, y, Math.sin(z) * r]; for (let j = 0; j < 3; j++) tri([at(ring[j][0], ring[j][1], an), at(ring[j][0], ring[j][1], bn), at(ring[j + 1][0], ring[j + 1][1], bn), at(ring[j + 1][0], ring[j + 1][1], an)], (i + j) % 2 ? c1 : c2, 0); for (let j = 0; j < 4; j++) tri([at(.062, -.24 - j * .13, an + .1), at(.062, -.24 - j * .13, bn - .1), at(.062, -.37 - j * .13, bn - .1), at(.062, -.37 - j * .13, an + .1)], i % 2 ? c1 : c2, 1); } }
    const lg = new BufferGeometry(); lg.setAttribute("position", new BufferAttribute(new Float32Array(lp), 3)); lg.setAttribute("col", new BufferAttribute(new Float32Array(lc), 3)); lg.setAttribute("part", new BufferAttribute(new Float32Array(la), 1)); lg.setAttribute("hang", new BufferAttribute(new Float32Array(lh), 4)); lg.setIndex(li); const lan = new Mesh(lg, solid(LAN_V, LAN_F, { T: stage.time, uK: k, uLit: this.lit }, { side: 2 })); lan.frustumCulled = false; this.set.add(lan);
    const wp: number[] = [], wn: number[] = [], ws: number[] = [], wi: number[] = []; for (const w of plan.wires) w.forEach((p, i) => { const q = w[i + 1] ?? p.map((v, j) => v * 2 - w[i - 1][j]); const b0 = wp.length / 3; for (const sd of [-1, 1]) { wp.push(...p); wn.push(...q); ws.push(sd); } if (i < w.length - 1) wi.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); });
    const wg = new BufferGeometry(); wg.setAttribute("position", new BufferAttribute(new Float32Array(wp), 3)); wg.setAttribute("next", new BufferAttribute(new Float32Array(wn), 3)); wg.setAttribute("side", new BufferAttribute(new Float32Array(ws), 1)); wg.setIndex(wi); this.wire = { uPx: { value: { x: 1, y: 1 } }, uThick: { value: 1 }, uK: k }; const wm = new Mesh(wg, solid(WIRE_V, `uniform float uK; void main() { o = vec4(vec3(.020, .013, .010) * uK, 0.); }`, this.wire, { side: 2 })); wm.frustumCulled = false; this.set.add(wm);
    // the numbers before the film
    for (const n of [3, 2, 1]) { const c = document.createElement("canvas"); c.width = 768; c.height = 508; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 300px "Unbounded", sans-serif`; x.translate(384, 254); x.scale(1, -1); x.fillText(String(n), 0, 14); this.lead.push({ t: fromBitmap(c, { color: false }), n }); } gl.initTexture(this.lead[0].t);
    this.film.tLead.value = this.lead[0].t;
  }
  async photo(id: string) { let p = this.pics.get(id); if (!p) { const b = await fit(await bitmap(`/photos/${id}.webp`)), t = fromBitmap(b); this.stage.gl.initTexture(t); p = { t, c: await average(b) }; this.pics.set(id, p); } return p; }
  /** the next picture of the film; at: the time of the change */
  show(id: string, t = this.stage.time.value) { const p = this.pics.get(id); if (!p) return void this.photo(id).then(() => this.show(id)); const f = this.film; if (f.tPic.value === p.t) return; f.tOld.value = f.tPic.value ?? p.t; (f.uShape.value as { x: number; y: number }).y = (f.uShape.value as { x: number }).x; f.tPic.value = p.t; (f.uShape.value as { x: number }).x = ratio(id); this.was.copy(this.now); this.now.copy(p.c); this.changed = t; }
  /** 3, 2, 1: how long until the film starts; 0 = it runs */
  leader(left: number) { const f = this.film; if (left <= 0 || left >= 3) { f.uLead.value = 0; return; } const i = 2 - Math.floor(left); f.tLead.value = this.lead[i]?.t ?? null; f.uLead.value = Math.max(.002, 1 - (left % 1)) + .0; }
  tick(t: number) {
    const { film: f, stage: s, cam } = this, since = t - this.changed, m = ease(since, 0, .55), flick = .94 + .06 * Math.sin(t * 31) * Math.sin(t * 17.3); f.uMix.value = m; f.uOn.value = this.on; f.uBeam.value = this.beamK * flick; f.uRoll.value = (Number(f.uLead.value) > 0 ? .012 * Math.sin(t * 40) * Math.sin(t * 7) : 0) + .0015 * Math.sin(t * 23);
    const c = this.was.clone().lerp(this.now, m); if (Number(f.uLead.value) > 0) c.set(.45, .38, .27); (this.u.uFilm.value as Vector3).copy(c).multiplyScalar(2.6 * this.on * flick); const l = this.lamps; (this.film.uLamps.value as Vector3).set(.10 + .90 * l, .12 + .88 * l, .22 + .78 * l); this.lit.value = l; this.sky.material.uniforms.uClear.value = this.clear;
    this.reels.forEach((r, i) => (r.rotation.x = -t * (2.1 + i * .5) * (this.on > .02 ? 1 : 0))); this.sky.material.uniforms.uPix.value = pixel(s, cam.fov) * .9; this.dots.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / s.height; const w = this.wire.uPx.value as { x: number; y: number }; w.x = 1 / s.width; w.y = 1 / s.height; this.wire.uThick.value = 1.1 * Math.max(1, s.dpr * .75);
  }
  /** what the wet floor sees */
  before(s: Stage) {
    if (this.cam.position.y > 60) return; const { cam, mcam: m, scene } = this, gl = s.gl; if (!this.mirror) { const r = s.target(s.width * .5, s.height * .5, { depth: true }); r.texture.generateMipmaps = true; r.texture.minFilter = LinearMipmapLinearFilter; r.texture.magFilter = LinearFilter; this.mirror = r; this.u.tMirror.value = r.texture; }
    const e = cam.matrixWorld.elements; m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(e[4], -e[5], e[6]); m.lookAt(m.position.x - e[8], m.position.y + e[9], m.position.z - e[10]); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrix.elements[8] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); m.updateMatrixWorld(true); (this.u.uMirror.value as Matrix4).multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
    this.floor.forEach((f) => (f.visible = false)); this.beam.visible = false; this.city.group.visible = false; this.u.tMirror.value = null; gl.setRenderTarget(this.mirror); gl.clear(); gl.render(scene, m); this.u.tMirror.value = this.mirror.texture; this.floor.forEach((f) => (f.visible = true)); this.beam.visible = true; this.city.group.visible = true;
  }
  place(at: Vector3, to: Vector3, fov: number, sy = 0, roll = 0, sx = 0) { this.stage.shoot(this.cam, { at, to, fov, shiftY: sy, shiftX: sx, roll }); }
}
void clamp;
