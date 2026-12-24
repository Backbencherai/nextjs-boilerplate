import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, PerspectiveCamera, Points, Scene, Vector2, Vector3, Vector4, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { bitmap } from "../engine/assets";
import { tex } from "../engine/tex";
import { plot } from "../content";
import { ratio } from "../photos";
import { Meeting, STARS } from "./meeting";
import { cover, ease, mix, pixel, solid, span, type Uniforms } from "./view";

const HEART = /* glsl */ `
/* every star runs around on its own heart-shaped way, everywhere at the same speed */
uniform float uEven[65];
vec3 heart(vec4 k, float t) {
  float e = fract((k.x + t * (.030 + .16 * (1. - k.y))) / 6.2832) * 64.; int i = int(e); float a = mix(uEven[i], uEven[i + 1], e - float(i)), s = sin(a), r = k.y;
  vec2 h = vec2(16. * s * s * s, 13. * cos(a) - 5. * cos(2. * a) - 2. * cos(3. * a) - cos(4. * a) + 2.4) / 16.;
  float d = sqrt(max(0., 1. - r * r)); h += (fract(k.zw * vec2(17.3, 31.7)) - .5) * (.05 + .16 * d); return vec3(h * r, (k.z - .5) * .62 * (.12 + d) + sin(a * 2. + r * 5.) * .03);
}`;
const STAR_V = /* glsl */ `
in vec3 position, tone; in vec4 kind, way; in vec2 pic; uniform float uHeart, uPic, uTurn, uPx, uBeat, uScale, uSize, uDim, T; uniform vec4 uFrame; uniform vec2 uCell; out vec3 vC; out float vSoft;
${HEART}
void main() {
  float big = pow(kind.y, 11.), own = kind.x;
  float h = clamp(uHeart * 1.6 - own * .6, 0., 1.); h = h * h * (3. - 2. * h);
  float p = clamp(uPic * 1.7 - own * .7, 0., 1.); p = p * p * (3. - 2. * p);
  vec3 H = heart(way, T) * uScale * (1. + uBeat * .055 * (1. - way.y * .4)), g = position;
  // on the way to the heart they keep on turning
  float turn = (1. - h) * h * 2.2; vec3 m = mix(g, H, h); m.xy = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * m.xy;
  float arc = p * (1. - p); vec3 F = vec3(uFrame.xy + pic * uFrame.zw, 0.); vec3 q = mix(m, F, p); q.z += arc * (own - .3) * 9.; q.xy += arc * vec2(sin(own * 40.), cos(own * 53.)) * 2.2;
  vec4 v = viewMatrix * modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v;
  vec3 warm = mix(vec3(1., .42, .34), vec3(1., .80, .58), kind.z), cold = mix(vec3(.34, .52, 1.), vec3(.82, .92, 1.), kind.z);
  vec3 c = mix(warm, cold, kind.w); vec3 love = mix(vec3(1., .10, .26), vec3(1., .56, .42), kind.z * kind.z + big * .4); c = mix(c, love, h * .9);
  float tw = .72 + .28 * sin(T * (1. + kind.z * 2.5) + own * 60.); float l = (.10 + .32 * kind.z * kind.z + 5.5 * big) * tw * uDim;
  float lum = dot(tone, vec3(.3, .59, .11)); if (abs(pic.y) > .52 || abs(pic.x) > .505) tw *= 1.5; else tw = 1.;
  vC = mix(c * l * (1. + .35 * uBeat * h), tone * tw * mix(1.9, 1.3, smoothstep(.1, .6, lum)), p * p);
  float s = uPx * mix(1.3 + 3.2 * big, uCell.x * mix(.55, 1.75, sqrt(lum)), p * p) * mix(1., uSize, .5); gl_PointSize = clamp(s * mix(clamp(12. / -v.z, .6, 3.), 1., p), 1., 40.); vSoft = mix(3.4, 1.5, p * p);
}`;
const STAR_F = /* glsl */ `in vec3 vC; in float vSoft; uniform float uK; void main() { vec2 q = gl_PointCoord * 2. - 1.; float e = dot(q, q); if (e > 1.) discard; o = vec4(vC * exp(-e * vSoft) * uK, 0.); }`;

/* the hearts of light in the middle of each galaxy, and the real photo that shines through at the end */
const CORE_V = /* glsl */ `in vec3 position; uniform vec3 uAt; uniform float uR; out vec2 v; void main() { v = position.xy; vec4 p = viewMatrix * modelMatrix * vec4(uAt, 1.); p.xy += position.xy * uR; gl_Position = projectionMatrix * p; }`;
const CORE_F = /* glsl */ `in vec2 v; uniform vec3 uC; uniform float uK; void main() { float e = dot(v, v); float a = max(0., 1. - e); o = vec4(uC * (.020 / (e + .012) + .10 * exp(-e * 7.)) * a * a * uK, 0.); }`;
const REAL_V = /* glsl */ `in vec3 position; uniform vec4 uFrame; out vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(uFrame.xy + position.xy * .5 * uFrame.zw, -.02, 1.); }`;
const REAL_F = /* glsl */ `in vec2 v; uniform sampler2D tPic; uniform float uReal; void main() { vec2 e = min(v, 1. - v); float a = smoothstep(0., .07, e.x) * smoothstep(0., .08, e.y); vec3 c = texture(tPic, v).rgb; o = vec4(c, 1.) * a * uReal; }`;

export const QUAD = new BufferGeometry(); QUAD.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); QUAD.setIndex([0, 1, 2, 0, 2, 3]);

export class Galaxies implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(50, 1, .05, 400);
  readonly look = { exposure: 1, glow: 1, cut: 0, vignette: .32, fade: 1, hue: 1 };
  readonly ready: Promise<void>; readonly u: Uniforms; readonly sim = new Meeting();
  private stars!: Points; private geo = new BufferGeometry(); private sky; private cores: Mesh[] = []; private real: Mesh; private cell = 1; private pic = "";
  constructor(private stage: Stage, noise: Data3DTexture) {
    this.u = { uHeart: { value: 0 }, uPic: { value: 0 }, uTurn: { value: 0 }, uPx: { value: 1 }, uBeat: { value: 0 }, uScale: { value: 3.4 }, uSize: { value: 1 }, uDim: { value: 1 }, T: stage.time, uFrame: { value: new Vector4(0, 0, 6, 4) }, uCell: { value: new Vector2(2, 0) }, uK: { value: 1 }, tPic: { value: null }, uReal: { value: 0 }, uEven: { value: even() } };
    this.sky = cover(`${SKY} uniform float uK; void main() { o = vec4(sky(normalize(vRay), uPix) * uK, 0.); }`, { uN: { value: noise }, uPix: { value: .001 }, uMilky: { value: new Vector3(.55, .30, -.78).normalize() }, uMilk: { value: .7 }, uStars: { value: .42 }, uK: { value: 1 } }, -20);
    const n = STARS, kind = new Float32Array(n * 4), way = new Float32Array(n * 4); let s = 21; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { const a = r() * 6.2832, edge = r() < .55; kind.set([r(), r(), r(), this.sim.side[i]], i * 4); way.set([a, edge ? .80 + .20 * Math.sqrt(r()) : Math.sqrt(r()) * .92, r(), r()], i * 4); }
    const g = this.geo; g.setAttribute("position", new BufferAttribute(this.sim.P, 3).setUsage(DynamicDrawUsage)); g.setAttribute("kind", new BufferAttribute(kind, 4)); g.setAttribute("way", new BufferAttribute(way, 4));
    g.setAttribute("pic", new BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("tone", new BufferAttribute(new Float32Array(n * 3), 3));
    this.stars = new Points(g, solid(STAR_V, STAR_F, this.u, { blend: "add", depthTest: false })); this.stars.frustumCulled = false; this.stars.renderOrder = 4;
    for (const c of [new Vector3(1, .60, .40), new Vector3(.55, .74, 1)]) { const m = new Mesh(QUAD, solid(CORE_V, CORE_F, { uAt: { value: new Vector3() }, uR: { value: 1.6 }, uC: { value: c }, uK: { value: 1 } }, { blend: "add", depthTest: false })); m.frustumCulled = false; m.renderOrder = 5; this.cores.push(m); }
    this.real = new Mesh(QUAD, solid(REAL_V, REAL_F, this.u, { blend: "over", depthTest: false })); this.real.frustumCulled = false; this.real.renderOrder = 6;
    this.scene.add(this.sky, this.stars, ...this.cores, this.real);
    this.ready = this.paint(plot.drawn);
  }
  /** the stars learn a photo: one star for every spot, in its colour */
  async paint(id: string) {
    if (this.pic === id) return; this.pic = id;
    const b = await bitmap(`/photos/${id}.webp`, false), R = ratio(id), rows = Math.sqrt(STARS / R / 1.1547), h = Math.floor(rows), w = Math.floor(STARS / h), c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, pic = this.geo.getAttribute("pic") as BufferAttribute, tone = this.geo.getAttribute("tone") as BufferAttribute;
    const lin = (v: number) => Math.pow(v / 255, 2.2), order = Array.from({ length: STARS }, (_, i) => i); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = STARS - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < STARS; i++) { const k = order[i], y = Math.min(h - 1, Math.floor(i / w)), x = i % w, o = (y * w + x) * 4, e = Math.min(1, Math.min(x + .5, w - x - .5) / (w * .06)) * Math.min(1, Math.min(y + .5, h - y - .5) / (h * .06)); const c3 = [lin(d[o]) * e, lin(d[o + 1]) * e, lin(d[o + 2]) * e];
      // where the photo is dark no star is needed: those make a wreath around the two
      if (i >= w * h || (Math.max(...c3) < .022 && r() < .8)) { const a = r() * 6.2832, m = 1 + .20 * Math.pow(r(), 1.7) * (r() < .3 ? -.35 : 1), l = .02 + .9 * Math.pow(r(), 7); pic.setXY(k, Math.cos(a) * .515 * m, Math.sin(a) * .80 * m); tone.setXYZ(k, l, l * (.30 + .5 * r()), l * (.34 + .3 * r())); continue; }
      pic.setXY(k, (x + .5 + (y % 2 ? .25 : -.25) + (r() - .5) * .5) / w - .5, .5 - (y + .5 + (r() - .5) * .5) / h); tone.setXYZ(k, c3[0], c3[1], c3[2]); }
    pic.needsUpdate = tone.needsUpdate = true; this.cell = 1 / w;
    const old = this.u.tPic.value as { dispose(): void } | null; this.u.tPic.value = await tex(`/photos/${id}.webp`); old?.dispose(); b.close();
  }
  /** t: seconds since the two are in sight */
  tick(t: number) {
    const { stage: s, u, cam } = this, tall = s.aspect < .9, sim = Math.min(24, t * 3.05); if (this.sim.to(sim)) this.geo.getAttribute("position").needsUpdate = true;
    const heart = ease(t, 7.4, 10.2), pic = ease(t, 11.6, 13.6) * (1 - ease(t, 17.2, 18.9)); u.uHeart.value = heart; u.uPic.value = pic; u.uReal.value = span(t, 13.6, 15.2, 16.7, 17.5) * .9;
    const beat = heart * Math.max(0, Math.sin((t - 9.6) * 4.2)) ** 6 + heart * .6 * Math.max(0, Math.sin((t - 9.6) * 4.2 - .75)) ** 6; u.uBeat.value = beat;
    // the eye: from far, half around the two, then in front of the heart
    const tan = Math.tan((50 * Math.PI) / 360), flat = s.cssH < 520, need = tall ? Math.max(4.1 / s.aspect, 6.6) / tan : (flat ? 4.8 : s.aspect < 1.2 ? 5.3 : 4.5) / tan, words = tall ? 0 : ease(t, 1.6, 3.6) * (1 - ease(t, 7, 9.4)), far = mix(need * 1.55, need, ease(t, 0, 7.5)) * (1 + .10 * words), a = mix(-.85, 0, ease(t, 0, 9.6)), into = Math.pow(ease(t, 18.2, 21.2), 2.2);
    const R = far * (1 - into * .985), up = mix(.42, 0, ease(t, 1, 9.6));
    this.stars.rotation.z = tall ? mix(-1.05, 0, ease(t, 5.5, 9.6)) : mix(.12, 0, ease(t, 5.5, 9.6)); this.stars.updateMatrixWorld();
    s.shoot(cam, { at: new Vector3(Math.sin(a) * Math.cos(up) * R, Math.sin(up) * R, Math.cos(a) * Math.cos(up) * R), to: new Vector3(0, 0, 0), fov: 50, roll: into * .6, shiftY: (tall ? .16 : flat ? .10 : s.aspect < 1.2 ? .13 : .075 + .10 * words) * (1 - into) });
    const H = tan * far, W = H * s.aspect, room = tall ? [W * 1.80, H * 1.42] : [W * 1.5, H * (flat ? 1.20 : 1.34)], R0 = ratio(this.pic || plot.drawn), w = Math.min(room[0], room[1] * R0), f = u.uFrame.value as Vector4; f.set(0, 0, w, w / R0);
    const px = s.height / (2 * tan * far); (u.uCell.value as Vector2).set(this.cell * w * px / Math.max(1, s.dpr) , 0); u.uPx.value = Math.max(1, s.dpr); u.uSize.value = 1; u.uDim.value = mix(1, .8, heart); u.uScale.value = tall ? 3.5 : 3.3;
    this.cores.forEach((m, i) => { const c = i ? this.sim.b : this.sim.a, v = m.material as unknown as { uniforms: Uniforms }; (v.uniforms.uAt.value as Vector3).set(c[0], c[1], c[2]).applyAxisAngle(Z, this.stars.rotation.z).multiplyScalar(1 - heart); v.uniforms.uK.value = (.9 - .62 * heart) * (1 - pic); });
    this.sky.material.uniforms.uPix.value = pixel(s, 50); this.sky.material.uniforms.uK.value = (1 - pic * .75);
    this.look.glow = mix(mix(1, .75, heart), .10, pic); this.look.cut = pic * .6; this.look.hue = 1 - ease(t, 11.2, 12.6) * (1 - ease(t, 18.2, 19.4));
    this.real.visible = (u.uReal.value as number) > .001;
  }
  /** where a galaxy is on the screen, from 0 to 1: its middle, and the box its stars fill (left, right, top, bottom), for the two names */
  place(i: number) {
    const { P, side, a, b } = this.sim, v = new Vector3(), at = (p: ArrayLike<number>, k: number) => v.set(p[k], p[k + 1], p[k + 2]).applyAxisAngle(Z, this.stars.rotation.z).project(this.cam), xs: number[] = [], ys: number[] = [];
    for (let k = i; k < STARS; k += 23) if (side[k] === i) { at(P, k * 3); xs.push(v.x * .5 + .5); ys.push(.5 - v.y * .5); }
    const up = (x: number, y: number) => x - y, n = xs.length; xs.sort(up); ys.sort(up); at(i ? b : a, 0);
    return { x: v.x * .5 + .5, y: .5 - v.y * .5, box: [xs[1] ?? .5, xs[n - 2] ?? .5, ys[1] ?? .5, ys[n - 2] ?? .5] as const };
  }
}
const Z = new Vector3(0, 0, 1);
/** the way around a heart in 64 steps of the same length */
function even() {
  const n = 2048, at = (a: number) => [16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)], long = [0]; let p = at(0);
  for (let i = 1; i <= n; i++) { const q = at((i / n) * Math.PI * 2); long.push(long[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
  const out = new Float32Array(65); for (let k = 0, i = 0; k <= 64; k++) { const want = (long[n] * k) / 64; while (i < n && long[i] < want) i++; out[k] = (i / n) * Math.PI * 2; } return out;
}
