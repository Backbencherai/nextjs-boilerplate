import { BufferAttribute, BufferGeometry, GLSL3, Group, Mesh, NoBlending, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, type Texture } from "three";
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
in vec3 vP, vX, vY, vZ; in vec2 vU; out vec4 o; uniform vec3 uEye; uniform sampler2D uWire, uWhen, uPhoto; uniform float uGrow, uFill, uGone, uPhotoK, uTime, uSeen, uBeat; uniform vec2 uHeart, uSize, uFit; uniform float uPlain; uniform vec4 uTone; uniform vec3 uBase; ${NOISE}${LENS}${CURVE}${LIGHT}
void main() {
  vec3 v = normalize(uEye - vP), key = normalize(uKeyAt - vP), n = normalize(vZ); vec2 px = 1.2 / vec2(1080., 1533.), size = uSize, pu = (vU - .5) * uFit + .5; float in1 = step(0., pu.x) * step(pu.x, 1.) * step(0., pu.y) * step(pu.y, 1.);
  float h = texture(uWire, vU).r, t = texture(uWhen, vec2(vU.x * .498, vU.y)).r, f = texture(uWhen, vec2(.502 + vU.x * .498, vU.y)).r; vec2 g = vec2(texture(uWire, vU + vec2(px.x, 0.)).r - texture(uWire, vU - vec2(px.x, 0.)).r, texture(uWire, vU + vec2(0., px.y)).r - texture(uWire, vU - vec2(0., px.y)).r);
  if (uPlain > .5) f = clamp(length((vU - .5) * size) * .62 + .30 * (fbm(vU * vec2(5., 7.)) - .5) + .06, 0., 1.);
  // dark enamel, with the light of the heart in it
  vec2 q = (vU - uHeart) * size; float near = length(q), lamp = exp(-near * near * 5.) * uBeat; vec3 r = reflect(-v, n); vec3 ground = (uBase * .010 + .0012) * (1. + .8 * fbm(vU * vec2(40., 56.))) + (uBase * .55 + .03) * lamp * .55 + env(r, .22) * .010;
  // colour runs in from the heart: first it glows, then it is glass, then it is the photo
  float e = (uFill * 1.22 - f) / .20, p = smoothstep(0., 1., e), rim = exp(-sq(e - .30) * 14.) * step(.001, uFill) * step(uFill, .999); vec3 seen = texture(uPhoto, pu).rgb; seen = mix(seen, dot(seen, vec3(.3, .59, .11)) * uTone.rgb, uTone.a); vec3 photo = uncurve(linear(seen)) * uPhotoK * in1; p *= in1; rim *= in1; vec3 c = mix(ground, photo * (1. + 1.1 * rim), p) + (photo * 1.6 + vec3(.55, .22, .06)) * rim * .55;
  // the wire is round and polished
  vec3 m = normalize(n - (vX * g.x + vY * g.y) * 2.6), gold = vec3(1., .66, .29); vec3 w = env(reflect(-v, m), .15) * gold * 1.25 + gold * uKeyCol * (.05 * sat(dot(m, key)) + .55 * pw(sat(dot(m, normalize(key + v))), 60.)) + gold * .035;
  float edge = uGrow * 1.05, on = smoothstep(edge, edge - .012, t), tip = exp(-sq((edge - t) / .030)) * step(t, edge) * step(uGrow, .999), a = smoothstep(.30, .62, h) * on * (1. - uGone * smoothstep(0., .6, 1.2 * uGone - .5 * f)); w += vec3(1., .62, .26) * tip * 5.; c = mix(c, w, a); c += vec3(1., .5, .18) * tip * h * .5;
  // glass lies over it: from the side the lamps of the room shine in it
  float nv = sat(dot(n, v)); c += env(r, .06) * (.006 + .75 * pow(1. - nv, 4.)) * uGone;
  o = vec4(c * uSeen, blur(length(uEye - vP)));
}`;
export class Portrait {
  readonly group = new Group(); readonly u; readonly on: boolean; private rig: Rig; readonly pic: Size;
  constructor(light: Light, o: { frame: Model; pic?: Size; photo?: Texture; wire?: Texture; when?: Texture; heart?: [number, number] }) {
    const PIC_ = (this.pic = o.pic ?? PIC), at = o.heart ?? [.5, .5];
    this.on = !!(o.photo && o.wire && o.when); const g = new BufferGeometry(), x = PIC_.w / 2, y = PIC_.h / 2; g.setAttribute("position", new BufferAttribute(new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]), 3)); g.setAttribute("aU", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.u = { ...light.u, uWire: { value: o.wire ?? null }, uWhen: { value: o.when ?? null }, uPhoto: { value: o.photo ?? null }, uGrow: { value: 0 }, uFill: { value: 0 }, uGone: { value: 0 }, uTime: { value: 0 }, uSeen: { value: 1 }, uBeat: { value: 0 }, uHeart: { value: new Vector2(at[0], 1 - at[1]) }, uSize: { value: new Vector2(PIC_.w, PIC_.h) }, uFit: { value: new Vector2(1, 1) }, uPlain: { value: 0 }, /** all colours are pulled towards one light: its colour, and how much */ uTone: { value: new Vector4(1, 1, 1, 0) }, /** the enamel behind the wires */ uBase: { value: new Vector3(...enamel.it.rgb).divideScalar(Math.max(...enamel.it.rgb)) } };
    const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, blending: NoBlending })); m.frustumCulled = false; this.rig = new Rig(o.frame); this.rig.done(); const f = jewel(this.rig, light, { shadow: false }); f.frustumCulled = false; this.group.add(m, f); this.group.visible = false;
  }
  /** where her hand lies, in the middle of the picture's own space */
  heart(): Vector3 { const h = this.u.uHeart.value; return new Vector3((h.x - .5) * this.pic.w, (h.y - .5) * this.pic.h, 0).applyMatrix4(this.group.matrixWorld); }
}
