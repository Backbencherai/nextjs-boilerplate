import { BufferAttribute, BufferGeometry, GLSL3, Group, Matrix4, Mesh, NoBlending, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, type Texture } from "three";
import { now as enamel } from "../enamel";
import { CURVE, HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import { jewel, type Light } from "../engine/jewel";
import { Rig } from "../engine/rig";
import { PIC, type Size } from "../shape/frame";
import type { Model } from "../shape/pack";

/* The last picture. Golden wires grow out of the place where her hand lies, then colour fills the cells between them,
   and when it is done it is not a drawing any more but the photo. */
const VS = /* glsl */ `${HEAD}
in vec3 position; in vec2 aU; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP, vX, vY, vZ; out vec2 vU;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; mat3 m = mat3(modelMatrix); vX = normalize(m[0]); vY = normalize(m[1]); vZ = normalize(m[2]); vU = aU; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vX, vY, vZ; in vec2 vU; out vec4 o; uniform vec3 uEye; uniform sampler2D uWire, uWhen, uPhoto; uniform float uGrow, uFill, uGone, uPhotoK, uTime, uSeen, uBeat; uniform vec2 uHeart, uSize, uFit; uniform float uPlain; uniform vec4 uTone; uniform vec3 uBase; uniform sampler2D uDeep; uniform vec3 uAir; uniform vec2 uShift; uniform float uGlass, uGlad; ${NOISE}${LENS}${CURVE}${LIGHT}
vec3 part(float k, vec2 p) { return texture(uDeep, vec2((k + clamp(p.x, .003, .997)) / uAir.x, clamp(p.y, .002, .998))).rgb; }
/* the two stay exactly as they are. What is behind them moves when one looks from the side, and at night its lamps twinkle */
vec3 alive(vec2 p, out float lit) {
  lit = 0.; if (uAir.x < .5) return texture(uPhoto, p).rgb; vec2 q = abs(p + uShift); q = 1. - abs(1. - q); vec3 far = mix(texture(uPhoto, q).rgb, part(0., q), smoothstep(.03, .45, part(2., q).r)); float two = part(1., p).r;
  if (uAir.y > .5) { float h = (floor(part(4., q).r * 12.) + .5) / 12.; lit = part(3., q).r * (1. - two) * uAir.z; float w = .5 + .5 * sin(uTime * (1.1 + 1.7 * fract(h * 7.3)) + h * 61.); far = mix(far, far * vec3(.98, .84, .60), .62 * lit * (1. - w)); lit *= w * w * w; }
  return mix(far, texture(uPhoto, p).rgb, smoothstep(.04, .96, two));
}
void main() {
  vec3 v = normalize(uEye - vP), key = normalize(uKeyAt - vP), n = normalize(vZ); vec2 px = 1.2 / vec2(1080., 1533.), size = uSize, pu = (vU - .5) * uFit + .5; float in1 = step(0., pu.x) * step(pu.x, 1.) * step(0., pu.y) * step(pu.y, 1.);
  float h = texture(uWire, vU).r, t = texture(uWhen, vec2(vU.x * .498, vU.y)).r, f = texture(uWhen, vec2(.502 + vU.x * .498, vU.y)).r; vec2 g = vec2(texture(uWire, vU + vec2(px.x, 0.)).r - texture(uWire, vU - vec2(px.x, 0.)).r, texture(uWire, vU + vec2(0., px.y)).r - texture(uWire, vU - vec2(0., px.y)).r);
  if (uPlain > .5) f = clamp(length((vU - .5) * size) * .62 + .30 * (fbm(vU * vec2(5., 7.)) - .5) + .06, 0., 1.);
  // dark enamel, with the light of the heart in it
  vec2 q = (vU - uHeart) * size; float near = length(q), lamp = exp(-near * near * 5.) * uBeat; vec3 r = reflect(-v, n); vec3 ground = (uBase * .010 + .0012) * (1. + .8 * fbm(vU * vec2(40., 56.))) + (uBase * .55 + .03) * lamp * .55 + env(r, .22) * .010;
  // colour runs in from the heart: first it glows, then it is glass, then it is the photo
  float e = (uFill * 1.22 - f) / .20, p = smoothstep(0., 1., e), rim = exp(-sq(e - .30) * 14.) * step(.001, uFill) * step(uFill, .999); float lit; vec3 seen = alive(pu, lit); seen = mix(seen, dot(seen, vec3(.3, .59, .11)) * uTone.rgb, uTone.a); vec3 photo = uncurve(linear(seen)) * uPhotoK * in1 * (1. + (1.7 + 3. * uGlad) * lit) + vec3(1., .58, .20) * lit * (.55 + 1.6 * uGlad); p *= in1; rim *= in1; vec3 c = mix(ground, photo * (1. + 1.1 * rim), p) + (photo * 1.6 + vec3(.55, .22, .06)) * rim * .55;
  // the wire is round and polished
  vec3 m = normalize(n - (vX * g.x + vY * g.y) * 2.6), gold = vec3(1., .66, .29); vec3 w = env(reflect(-v, m), .15) * gold * 1.25 + gold * uKeyCol * (.05 * sat(dot(m, key)) + .55 * pw(sat(dot(m, normalize(key + v))), 60.)) + gold * .035;
  float edge = uGrow * 1.05, on = smoothstep(edge, edge - .012, t), tip = exp(-sq((edge - t) / .030)) * step(t, edge) * step(uGrow, .999), a = smoothstep(.30, .62, h) * on * (1. - uGone * smoothstep(0., .6, 1.2 * uGone - .5 * f)); w += vec3(1., .62, .26) * tip * 5.; c = mix(c, w, a); c += vec3(1., .5, .18) * tip * h * .5;
  // glass lies over it: from the side the lamps of the room shine in it
  float nv = sat(dot(n, v)); c += env(r, .06) * (.006 + .75 * pow(1. - nv, 4.)) * uGone * uGlass;
  o = vec4(c * uSeen, blur(length(uEye - vP)));
}`;
export class Portrait {
  readonly group = new Group(); readonly u; readonly on: boolean; private rig: Rig; readonly pic: Size; readonly picture: Mesh;
  constructor(light: Light, o: { frame: Model; pic?: Size; photo?: Texture; /** what is behind the two, and how many parts that file has */ deep?: Texture; parts?: number; wire?: Texture; when?: Texture; heart?: [number, number] }) {
    const PIC_ = (this.pic = o.pic ?? PIC), at = o.heart ?? [.5, .5];
    this.on = !!(o.photo && o.wire && o.when); const g = new BufferGeometry(), x = PIC_.w / 2, y = PIC_.h / 2; g.setAttribute("position", new BufferAttribute(new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]), 3)); g.setAttribute("aU", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.u = { ...light.u, uWire: { value: o.wire ?? null }, uWhen: { value: o.when ?? null }, uPhoto: { value: o.photo ?? null }, uGrow: { value: 0 }, uFill: { value: 0 }, uGone: { value: 0 }, uTime: { value: 0 }, uSeen: { value: 1 }, uBeat: { value: 0 }, uHeart: { value: new Vector2(at[0], 1 - at[1]) }, uSize: { value: new Vector2(PIC_.w, PIC_.h) }, uFit: { value: new Vector2(1, 1) }, uPlain: { value: 0 }, /** what is behind the two, how many parts it has (0: the picture is flat), whether there are lamps, how much of all that may be seen */ uDeep: { value: null as Texture | null }, uAir: { value: new Vector3() }, uShift: { value: new Vector2() }, /** how much one sees that there is glass over it */ uGlass: { value: 1 }, /** somebody has touched the photo: its lamps burn brighter */ uGlad: { value: 0 }, /** all colours are pulled towards one light: its colour, and how much */ uTone: { value: new Vector4(1, 1, 1, 0) }, /** the enamel behind the wires */ uBase: { value: new Vector3(...enamel.it.rgb).divideScalar(Math.max(...enamel.it.rgb)) } };
    const m = (this.picture = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, blending: NoBlending }))); m.frustumCulled = false; this.rig = new Rig(o.frame); this.rig.done(); const f = jewel(this.rig, light, { shadow: false }); f.frustumCulled = false; this.group.add(m, f); this.group.visible = false; this.air(o.deep ?? null, o.parts ?? 0);
  }
  private much = 0; private inv = new Matrix4(); private e = new Vector3();
  /** k: how much of it may already be seen (it comes softly) */
  air(t: Texture | null, parts: number, k = 1) { const n = t && parts > 2 ? parts : 0; this.much = n ? k : 0; this.u.uDeep.value = n ? t : null; this.u.uAir.value.set(n, n > 3 ? 1 : 0, k); }
  /** from where somebody looks at it. The world behind the two begins .16 behind the glass */
  side(eye: Vector3, t: number, still = false, k = 1) { const e = this.e.copy(eye).applyMatrix4(this.inv.copy(this.group.matrixWorld).invert()), f = this.u.uFit.value, z = Math.max(.5, e.z), go = still ? 0 : 1, s = (v: number, w: number) => Math.max(-.030, Math.min(.030, (-v * .16) / z / w)) * this.much * k; this.u.uShift.value.set(s(e.x + Math.sin(t * .47) * .62 * go, this.pic.w) * f.x, s(e.y + Math.sin(t * .39 + 1) * .34 * go, this.pic.h) * f.y); }
  /** where her hand lies, in the middle of the picture's own space */
  heart(): Vector3 { const h = this.u.uHeart.value; return new Vector3((h.x - .5) * this.pic.w, (h.y - .5) * this.pic.h, 0).applyMatrix4(this.group.matrixWorld); }
}
