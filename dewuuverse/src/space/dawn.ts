import { BufferAttribute, BufferGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PerspectiveCamera, Points, Scene, Vector2, Vector3, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { universe } from "../content";
import { letterTexture, scatter } from "./letters";
import { Gas, clamp, cover, ease, mix, pixel, solid, type Uniforms } from "./view";

/* The first light. White fire that rushes past, then glowing gas that cools down,
   and one flies through it until there is room for stars. */

/** the name, and the second at which it comes together */
export const NAME_AT = 5.4;

const FIRE = /* glsl */ `
uniform sampler3D uN; uniform float X, uK, uAsp; uniform vec2 uMid;
vec4 n(vec3 p) { return texture(uN, p); }
vec3 burn(float t) { return vec3(1.55 * t, 1.25 * t * t * t, .95 * pw(t, 5.)) ; }
void main() {
  vec2 p = (vUv * 2. - 1. - uMid) * vec2(min(uAsp, 1.), min(1. / uAsp, 1.)) * vec2(1., 1.); p = (vUv * 2. - 1. - uMid) * (uAsp < 1. ? vec2(uAsp, 1.) : vec2(1., 1. / uAsp)) * 1.6;
  float r = length(p) + 1e-4, l = log(r); vec2 d = p / r;
  float go = 1.9 * (1. - exp(-X * 1.15)) + X * .34;
  float tw = .22 * sin(X * .6) + l * .10; d = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * d;
  vec3 q = vec3(d * .21, l * .17 - go * .30);
  vec3 w = n(q * 1.3 + .2).rga - .5;
  float a = n(q * 1.15 + w * .20).b, b = n(vec3(d * .40, l * .36 - go * .62) + w * .16 + .31).g, c = n(vec3(d * .92, l * .80 - go * 1.25) + w * .20 + .7).b, e = n(vec3(d * 1.9, l * 1.5 - go * 2.3) + w * .2 + .13).r;
  float big = smoothstep(.38, .86, a * .80 + w.y * .55 + .08), fil = b * b;
  float f = big * (.10 + 1.05 * c * c) + fil * .62 * (.15 + big) + (e - .5) * .30 * big;
  float cool = smoothstep(.4, 3.6, X);
  float t = f * mix(1.20, .98, cool) + mix(.26, .02, cool) - r * mix(.0, .10, cool) + mix(.34, .20, cool) * exp(-r * r * 4.);
  t = clamp(t, 0., 1.5);
  vec3 col = burn(min(t, 1.)) * mix(1.15, .80, cool) + vec3(1., .88, .70) * pow(max(t - .80, 0.), 2.) * 14.;
  vec3 late = vec3(1.25 * t * t, .10 * t, .62 * t * t + .10 * t) + vec3(1., .52, .42) * pow(max(t - .50, 0.), 2.) * 7.;
  col = mix(col, late, smoothstep(1.6, 4.2, X + (w.z + .1) * 2.4 + r * .7) * .92);
  col += vec3(1., .74, .48) * (.012 + .10 * exp(-X * .9)) / (r * r * 5. + .03 + X * .02) * (1. - .6 * cool);
  // the front of the first light: one thin ring that runs away
  float R = .06 + X * 1.55 + X * X * 1.4, th = .012 + X * .055; for (int i = 0; i < 3; i++) { float g = (r - R * (1. - float(i) * .012)) / th; col[i] += exp(-g * g) * 5. * exp(-X * 1.5); }
  col += vec3(1., .95, .88) * 14. * exp(-X * 6.5);
  o = vec4(col * uK, 0.);
}`;

const GAS = /* glsl */ `
uniform float uHot, uDens, uFar, uK; uniform vec3 uL[4], uLc[4];
/* mountains of dust on both sides of the way, and what glows above them */
float ground(vec2 q) {
  vec4 a = texture(uN, vec3(q * .0068, .13)), b = texture(uN, vec3(q * .0185 + a.ra * .12, .57));
  float side = smoothstep(2., 30., abs(q.x + 5. * sin(q.y * .031)));
  return -13. + 25. * smoothstep(.40, .74, a.r) * (.30 + .85 * side) + b.b * 7. + b.g * 5. * (.4 + side) + side * 5.;
}
float thick(vec3 p, out float up) {
  up = p.y - ground(p.xz); if (up > 11.) return 0.;
  vec3 w = texture(uN, p * .019).gra - .5; float n = texture(uN, p * .047 + w * .22).b, m = texture(uN, p * .13 + w * .30).b;
  return clamp(-up * .13 + (n - .46) * 1.25 + (m - .5) * .55, 0., 1.);
}
float rough(vec3 p) { float up = p.y - ground(p.xz); return clamp(-up * .13 + (texture(uN, p * .047).b - .46) * 1.25, 0., 1.); }
const vec3 SUN = vec3(.74, .58, -.34);
void main() {
  vec3 rd = ray(); const int N = 38; float near = 1.2, k = pow(uFar / near, 1. / float(N)), t = near * pow(k, jitter());
  vec3 L = vec3(0.); float T = 1.;
  for (int i = 0; i < N; i++) {
    vec3 p = uCam + rd * t; float dt = t * (k - 1.), up, d = thick(p, up);
    vec4 big = texture(uN, p * vec3(.0085, .012, .0085) + .7); float thr = texture(uN, p * .028 + big.rga * .20).g;
    vec3 v = uL[0] - p; float q = dot(v, v), sh = d > .01 ? rough(p + SUN * 1.8) + rough(p + SUN * 5.) * 1.2 : 0.;
    vec3 glow = uLc[0] / (1. + q * .0016), rest = vec3(0.);
    for (int j = 1; j < 4; j++) { vec3 u = uL[j] - p; rest += uLc[j] / (1. + dot(u, u) * .012); }
    float rim = exp(-d * 7.);                                          // the skin of the cloud, where the light eats it away
    vec3 dust = mix(vec3(.62, .17, .070), vec3(.11, .022, .040), smoothstep(.0, .7, d)), skin = vec3(1., .62, .34);
    float ext = smoothstep(.0, .42, d) * 1.5 * uDens * smoothstep(1., 14., t);
    vec3 lit = (glow * exp(-sh * 3.4) * 2.7 + rest * .12 + vec3(.010, .018, .062)) * (mix(dust, skin, rim) * (.40 + 1.9 * rim)) * ext;
    float low = exp(-max(up, 0.) * .10), veil = smoothstep(.34, .80, big.b * .5 + big.r * .6) * (.25 + 1.5 * thr * thr) * (1. - smoothstep(6., 30., up));
    vec3 air = mix(vec3(.05, .28, .62), vec3(.92, .13, .30), clamp(low * 1.25 + (big.a - .5) * 1.4, 0., 1.)) + vec3(1., .55, .22) * low * low * .35;
    vec3 em = lit * .85 + air * veil * (.0045 + .013 * glow + .010 * rest);
    float h = clamp(d * .7 + thr * .55, 0., 1.); vec3 fire = (vec3(1.5 * h * h, .78 * h * h * h, .16 * sq(h * h)) + vec3(.30, .015, .34) * h) * (ext * .62 + .0035 + .060 * thr * thr * thr);
    em = mix(em, fire, uHot);
    float a = exp(-(ext + veil * .010) * dt); L += T * em * dt * (a + 1.) * .5; T *= a; if (T < .012) break; t *= k;
  }
  o = vec4(L * uK, T);
}`;

const SPARK_V = /* glsl */ `
in vec3 position; in vec4 at; in vec3 kind; uniform float uGo, uLong, uDeepness, uThin, uAsp; out vec2 v; out vec3 vC; out float vK;
vec3 col(float t) { return t < .5 ? mix(vec3(1., .45, .22), vec3(1., .86, .66), t * 2.) : mix(vec3(1., .86, .66), vec3(.62, .76, 1.), t * 2. - 1.); }
void main() {
  float z = mod(at.z * uDeepness - uGo * (.8 + .4 * kind.y), uDeepness) ;
  vec3 c = vec3(at.xy, -z - .4); vec4 a = projectionMatrix * vec4(c, 1.), b = projectionMatrix * vec4(c - vec3(0., 0., uLong * (.5 + kind.y)), 1.);
  vec2 A = a.xy / a.w, B = b.xy / b.w, d = (A - B) * vec2(uAsp, 1.); float len = length(d); d = len > 1e-5 ? d / len : vec2(1., 0.);
  float w = uThin * (.7 + 1.6 * kind.x) * (1. + 3. / (1. + z * .35)); vec2 s = vec2(-d.y, d.x) * position.y * w + d * position.x * w;
  vec2 q = mix(B, A, position.z); v = position.xy; vC = col(kind.z) * (.25 + 2.4 * kind.x * kind.x);
  vK = (1. - smoothstep(uDeepness * .6, uDeepness, z)) * smoothstep(.0, 1.2, z) * w / (w + len * .16);
  gl_Position = vec4(q + s / vec2(uAsp, 1.), 0., 1.);
}`;
const SPARK_F = /* glsl */ `in vec2 v; in vec3 vC; in float vK; uniform float uK; void main() { float e = dot(v, v); o = vec4(vC * exp(-e * 3.2) * vK * uK * 5., 0.); }`;

/* the name of the universe: letters full of the first light, with stars along their edges */
const NAME_V = /* glsl */ `in vec3 position; uniform vec2 uSize; out vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position.xy * uSize * .5, 0., 1.); }`;
const NAME_F = /* glsl */ `
in vec2 v; uniform sampler2D tName; uniform sampler3D uN; uniform float uGrow, uK, T; uniform vec2 uSize;
void main() {
  vec2 q = v * uSize; vec4 n = texture(uN, vec3(q * .050, T * .010)), m = texture(uN, vec3(q * .16 + n.ra * .2, T * .018 + .4));
  float a = texture(tName, v, -.6).a, w1 = textureLod(tName, v, 3.6).a, w2 = textureLod(tName, v, 5.4).a;
  float wave = uGrow * 1.75 - v.x * .75 + (n.r - .5) * .9; float on = smoothstep(.0, .34, wave), fresh = exp(-sq((wave - .30) * 4.2));
  float rim = a * (1. - smoothstep(.45, 1., w1)) ;
  vec3 deep = mix(vec3(1., .30, .26), vec3(1., .70, .42), smoothstep(.25, .75, v.y + (n.b - .5) * .7)), c = deep * (.42 + .95 * m.g * m.g + .35 * m.b) + vec3(1., .88, .74) * rim * 1.35;
  c *= a; c += vec3(1., .42, .34) * w2 * .16 * (.6 + n.b) + vec3(1., .60, .42) * w1 * .10;
  c += (vec3(1., .80, .55) * a * 5. + vec3(1., .45, .3) * w1 * 1.2) * fresh;
  o = vec4(c * on * uK, 1. - a * on * uK * .82);
}`;
const DOT_V = /* glsl */ `in vec2 at; in vec4 kind; uniform vec2 uSize; uniform float uGrow, uPx, T; out vec3 vC; out float vK;
void main() {
  float g = clamp(uGrow * 1.9 - (at.x + .5) * .6 - kind.x * .55, 0., 1.); g = 1. - pw(1. - g, 3.);
  vec3 far = vec3((kind.yz - .5) * vec2(2.8, 1.6), kind.w * 1.6 - .6) * uSize.x; vec3 p = mix(far, vec3(at * uSize.x, (kind.w - .5) * .25), g);
  float a = (1. - g) * 2.2; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); float big = pow(kind.y, 7.);
  float tw = .6 + .4 * sin(T * (1.5 + kind.z * 3.) + kind.w * 40.); vC = mix(vec3(1., .66, .44), vec3(.86, .92, 1.), kind.z) * (.35 + 4.5 * big) * mix(1., tw, .7); vK = min(1., uGrow * 6.); gl_PointSize = uPx * (1.5 + 3.4 * big);
}`;
const DOT_F = /* glsl */ `in vec3 vC; in float vK; uniform float uK; void main() { vec2 q = gl_PointCoord * 2. - 1.; float e = dot(q, q); o = vec4(vC * exp(-e * 3.4) * vK * uK, 0.); }`;

export class Dawn implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(62, 1, .1, 400);
  readonly look = { exposure: 1, glow: .42, vignette: .35, fade: 1, fadeColor: [0, 0, 0] as [number, number, number], hue: 1 };
  private fire; private sky; private gas; private sparks; private name = new Group(); private nameU: Uniforms;
  readonly ready: Promise<void>; private wide = 1; private fill = 1;
  constructor(private stage: Stage, noise: Data3DTexture) {
    const u = { uN: { value: noise } };
    this.sky = cover(`${SKY} uniform float uK; void main() { o = vec4(sky(normalize(vRay), uPix) * uK, 0.); }`, { ...u, uPix: { value: .001 }, uMilky: { value: new Vector3(.32, .86, -.40).normalize() }, uMilk: { value: 1.2 }, uStars: { value: 1 }, uK: { value: 0 } }, -20);
    const L = [new Vector3(8, 46, -150), new Vector3(-10, 5, -62), new Vector3(13, 3, -96), new Vector3(-9, 9, -128)], C = [new Vector3(2.6, 2.3, 2.1), new Vector3(1.2, 2.0, 3.4), new Vector3(3.4, 1.5, 1.1), new Vector3(1.6, 2.2, 3.4)];
    this.gas = new Gas(stage, noise, GAS, { uHot: { value: 1 }, uDens: { value: 1 }, uFar: { value: 150 }, uK: { value: 1 }, uL: { value: L }, uLc: { value: C } });
    this.fire = cover(FIRE, { ...u, X: { value: 0 }, uK: { value: 1 }, uAsp: { value: 1 }, uMid: { value: [0, 0] } }, 10, "add");
    const g = new InstancedBufferGeometry(), n = 900, at = new Float32Array(n * 4), kind = new Float32Array(n * 3);
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { const a = r() * 6.2832, R = .5 + 13 * Math.sqrt(r()); at.set([Math.cos(a) * R, Math.sin(a) * R, r(), 0], i * 4); kind.set([r() ** 3, r(), r()], i * 3); }
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1.6, -1.6, 0, 1.6, -1.6, 1, 1.6, 1.6, 1, -1.6, 1.6, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("at", new InstancedBufferAttribute(at, 4)); g.setAttribute("kind", new InstancedBufferAttribute(kind, 3)); g.instanceCount = n;
    this.sparks = new Mesh(g, solid(SPARK_V, SPARK_F, { uGo: { value: 0 }, uLong: { value: 1 }, uDeepness: { value: 60 }, uThin: { value: .002 }, uAsp: { value: 1 }, uK: { value: 1 } }, { blend: "add", depthTest: false, side: 2 }));
    this.sparks.frustumCulled = false; this.sparks.renderOrder = 12;
    this.scene.add(this.sky, this.gas.mesh, this.fire, this.sparks, this.name);
    this.nameU = { tName: { value: null }, uN: { value: noise }, uGrow: { value: 0 }, uK: { value: 1 }, T: stage.time, uSize: { value: new Vector2(1, 1) }, uPx: { value: 1 } };
    this.ready = this.write();
  }
  private async write() {
    const tall = this.stage.aspect < .9, l = await letterTexture(universe.rows[tall ? 0 : 1], { weight: 820, gap: 1.06 }); this.nameU.tName.value = l.texture; this.wide = l.aspect; this.fill = l.fill;
    const q = new BufferGeometry(); q.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const plane = new Mesh(q, solid(NAME_V, NAME_F, this.nameU, { blend: "gas", depthTest: false, side: 2 })); plane.renderOrder = 6; plane.frustumCulled = false;
    const n = 5200, at = scatter(l.canvas, n, .72), kind = new Float32Array(n * 4); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n * 4; i++) kind[i] = r();
    const p = new BufferGeometry(); p.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); p.setAttribute("at", new BufferAttribute(at, 2)); p.setAttribute("kind", new BufferAttribute(kind, 4));
    const dots = new Points(p, solid(DOT_V, DOT_F, this.nameU, { blend: "add", depthTest: false })); dots.renderOrder = 7; dots.frustumCulled = false;
    this.name.add(plane, dots);
  }
  /** how far one has flown at second t */
  private way(t: number) { return t < 2 ? t * 2 : 4 + 26 * (1 - Math.exp(-(t - 2) * .55)) + (t - 2) * 5.2; }
  tick(t: number) {
    const { stage: s, cam } = this, tall = s.aspect < 1, z = this.way(t);
    const mid = mix(window.__first?.mid?.() ?? (tall ? .10 * s.aspect : .04), 0, ease(t, .5, 6));
    const sway = ease(t, 4, 12);
    s.shoot(cam, { at: new Vector3(Math.sin(t * .21) * 2.2 * sway, Math.sin(t * .17 + 1) * 1.4 * sway + 3 * sway, -z), to: new Vector3(Math.sin(t * .21 + .7) * 2.2 * sway, Math.sin(t * .17 + 1.6) * 1.4 * sway + 3.4 * sway, -z - 12), fov: tall ? 74 : 56, roll: .16 * Math.sin(t * .21), shiftY: mid });
    const f = this.fire.material.uniforms, k = 1 - ease(t, 3, 5.2);
    f.X.value = t; f.uAsp.value = s.aspect; f.uMid.value = [0, mid]; f.uK.value = k; this.fire.visible = k > .001;
    this.sky.material.uniforms.uK.value = ease(t, 5, 10); this.sky.material.uniforms.uPix.value = pixel(s, cam.fov); this.sky.visible = t > 5;
    const g = this.gas.u; g.uHot.value = 1 - ease(t, 3.2, 6.2); g.uDens.value = mix(1.1, .72, ease(t, 4, 11));
    this.gas.mesh.visible = t > 2.7; g.uK.value = ease(t, 2.7, 4);
    this.title(t);
    const p = this.sparks.material.uniforms, v = (this.way(t + .02) - this.way(t - .02)) / .04;
    p.uGo.value = z * 2.2; p.uLong.value = .02 + v * .085; p.uAsp.value = s.aspect; p.uThin.value = 1.5 / s.height * Math.max(1, s.dpr * .7); p.uK.value = ease(t, .35, 1.2) * mix(1, .30, ease(t, 3.5, 8)) * clamp(1 - ease(t, 12, 18));
  }
  private title(t: number) {
    const on = t > NAME_AT && t < NAME_AT + 6.4; this.name.visible = on; if (!on) return;
    const { cam, stage: s } = this, u = t - NAME_AT, tall = s.aspect < .9, tan = Math.tan((cam.fov * Math.PI) / 360) * s.aspect;
    const far = 40, d = far * (1 - .16 * ease(u, 0, 4.4)) * (1 - .93 * Math.pow(clamp((u - 4) / 2.2), 2.4)), W = ((tall ? .90 : Math.min(.62, 1.05 / s.aspect)) * 2 * far * .90 * tan) / this.fill;
    (this.nameU.uSize.value as Vector2).set(W, W / this.wide); this.nameU.uGrow.value = clamp(u / 2.4); this.nameU.uK.value = 1 - ease(u, 5.3, 6.2); this.nameU.uPx.value = Math.max(1, s.dpr) * (1 + 2 * ease(u, 4.4, 6));
    this.name.quaternion.copy(cam.quaternion); this.name.position.set(0, (tall ? .40 : .30) * far * .86 * Math.tan((cam.fov * Math.PI) / 360), -d).applyQuaternion(cam.quaternion).add(cam.position);
  }
  before() { if (this.gas.mesh.visible) this.gas.run(this.cam); }
  warm() { return this.gas.warm(); }
}
