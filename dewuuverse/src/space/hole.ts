import { ClampToEdgeWrapping, DataTexture, DataUtils, FloatType, HalfFloatType, LinearFilter, PerspectiveCamera, RGFormat, Scene, Vector3, type Data3DTexture } from "three";
import type { Stage, World } from "../engine/stage";
import { SKY } from "../engine/glsl";
import { clamp, cover, ease, mix, pixel, type Uniforms } from "./view";

/* A black hole, and light that has to go around it. The ways of the light are worked out with Einstein's
   equation for every picture anew: for each angle at which we look past it, how far out the light is after
   each part of a turn. With that table every pixel knows at once where its light comes from. */
const COLS = 224, ROWS = 192, TURN = Math.PI * 3.2;

const FS = /* glsl */ `
${SKY}
uniform sampler2D tWay, tEnd; uniform vec3 uN2; uniform float T, uCrit, uSpan, uHot, uK, uIn, uOut;
vec2 way(float th, float ph) { float s = (th - uCrit) / uSpan; s = sign(s) * pow(min(abs(s), 1.), 1. / 3.) * .5 + .5; return texture(tWay, vec2((s * ${(COLS - 1).toFixed(1)} + .5) / ${COLS.toFixed(1)}, (ph / ${TURN.toFixed(5)} * ${(ROWS - 1).toFixed(1)} + .5) / ${ROWS.toFixed(1)})).rg; }
vec4 end(float th) { float s = (th - uCrit) / uSpan; s = sign(s) * pow(min(abs(s), 1.), 1. / 3.) * .5 + .5; return texture(tEnd, vec2((s * ${(COLS - 1).toFixed(1)} + .5) / ${COLS.toFixed(1)}, .5)); }
/* the glowing ring of gas; it turns, and the side that comes towards us is brighter */
vec4 disc(vec3 p, float r, vec3 rd) {
  float x = (r - uIn) / (uOut - uIn); if (x < 0. || x > 1.) return vec4(0.);
  vec3 a = normalize(cross(uN2, abs(uN2.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b = cross(uN2, a); float ph = atan(dot(p, b), dot(p, a));
  float w = 1.9 / pow(r, 1.5); vec3 q[2]; float t0 = fract(T * .05), t1 = fract(T * .05 + .5), m = abs(t0 * 2. - 1.); float c = 0., d = 0.;
  for (int i = 0; i < 2; i++) { float s = (i == 0 ? t0 : t1), an = ph - w * (s - .5) * 20.; vec3 z = vec3(cos(an) * .17, sin(an) * .17, r * .36 + float(i) * .37); vec4 n1 = texture(uN, z), n2 = texture(uN, vec3(cos(an) * .46, sin(an) * .46, r * 1.15 + float(i) * .2)); float k = i == 0 ? 1. - m : m; c += k * (n1.r * .55 + n2.r * .45); d += k * n2.g; }
  float ring = smoothstep(.0, .07, x) * pow(1. - x, 1.35), f = smoothstep(.30, .78, c + .16 * sin(r * 9. + c * 5.) * .6) * .9 + d * .5 + .10;
  vec3 go = normalize(cross(uN2, p)); float v = .62 / sqrt(r * .55), be = 1. / (1. + v * dot(go, rd)); be = clamp(be * be * be, .16, 2.9);
  float tmp = (1.15 - x * .95) * mix(.8, 1.18, clamp(be * .5, 0., 1.));
  vec3 col = mix(vec3(1., .13, .16), vec3(1., .52, .24), smoothstep(.05, .55, tmp)); col = mix(col, vec3(1., .90, .78), smoothstep(.55, 1.25, tmp));
  float l = ring * f * be * (.78 + 1.35 * exp(-x * 6.)); return vec4(col * l * uHot, clamp(ring * f * 1.35, 0., 1.));
}
void main() {
  vec3 rd = normalize(vRay), C = cameraPosition; float D = length(C); vec3 X = C / D; float ct = -dot(rd, X), th = acos(clamp(ct, -1., 1.)); vec3 Y = rd + X * ct; float yl = length(Y); Y = yl > 1e-5 ? Y / yl : normalize(cross(X, vec3(.3, 1., .2)));
  vec3 c = vec3(0.); float through = 1.; vec4 e = end(th);
  float a = dot(uN2, X), b = dot(uN2, Y), p1 = atan(-a, b); if (p1 < 0.) p1 += 3.14159265; if (p1 < 1e-4) p1 += 3.14159265;
  for (int i = 0; i < 3; i++) {
    float ph = p1 + float(i) * 3.14159265; if (ph > min(e.r, ${(TURN - .05).toFixed(4)})) break; float u = way(th, ph).r; if (u < .001 || u > .99) continue; float r = 1. / u; vec3 P = (X * cos(ph) + Y * sin(ph)) * r, back = normalize(-X * sin(ph) * -1. - Y * cos(ph) * -1. + 1e-4);
    vec4 g = disc(P, r, i == 0 ? rd : back); c += through * g.rgb; through *= 1. - g.a;
  }
  // light that got away: the stars behind it, bent into arcs
  float free = smoothstep(.45, .55, e.g); if (free > 0.) { float ph = e.r; vec3 out_ = normalize(X * cos(ph) + Y * sin(ph)); c += through * sky(out_, uPix) * free; }
  c += vec3(1., .50, .34) * .0022 / (abs(th - uCrit * 1.02) + .010) * smoothstep(uCrit * .985, uCrit * 1.03, th) * uHot;
  o = vec4(c * uK, 0.);
}`;

export class Hole implements World {
  readonly scene = new Scene(); readonly cam = new PerspectiveCamera(60, 1, .01, 1000); readonly look = { exposure: 1, glow: .55, cut: .5, vignette: .4, fade: 1, hue: 1 };
  private way: DataTexture; private end: DataTexture; private W: Float32Array | Uint16Array; private E: Float32Array | Uint16Array; private u: Uniforms; private half: boolean;
  constructor(private stage: Stage, noise: Data3DTexture) {
    this.half = !stage.gl.getContext().getExtension("OES_texture_float_linear"); const type = this.half ? HalfFloatType : FloatType;
    this.W = this.half ? new Uint16Array(COLS * ROWS * 2) : new Float32Array(COLS * ROWS * 2); this.E = this.half ? new Uint16Array(COLS * 2) : new Float32Array(COLS * 2);
    const make = (d: Float32Array | Uint16Array, w: number, h: number) => { const t = new DataTexture(d as Float32Array, w, h, RGFormat, type); t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.generateMipmaps = false; return t; };
    this.way = make(this.W, COLS, ROWS); this.end = make(this.E, COLS, 1);
    this.u = { uN: { value: noise }, uPix: { value: .001 }, uMilky: { value: new Vector3(.25, .92, .30).normalize() }, uMilk: { value: 1.5 }, uStars: { value: .75 }, tWay: { value: this.way }, tEnd: { value: this.end }, uN2: { value: new Vector3(0, 1, 0) }, T: stage.time, uCrit: { value: .2 }, uSpan: { value: 1 }, uHot: { value: 1 }, uK: { value: 1 }, uIn: { value: 2.55 }, uOut: { value: 9.5 } };
    this.scene.add(cover(FS, this.u));
  }
  /** the ways of the light for an eye at distance D (the hole has size 1) */
  private bend(D: number) {
    const crit = D > 1.5 ? Math.asin(Math.min(1, (2.5980762 / D) * Math.sqrt(Math.max(0, 1 - 1 / D)))) : Math.PI - Math.asin(Math.min(1, (2.5980762 / D) * Math.sqrt(Math.max(0, 1 - 1 / D)))), span = Math.max(crit, Math.PI - crit), h = TURN / (ROWS - 1), put = this.half ? DataUtils.toHalfFloat : (v: number) => v;
    for (let i = 0; i < COLS; i++) {
      const s = (i / (COLS - 1)) * 2 - 1, th = clamp(crit + span * s * s * s, 1e-3, Math.PI - 1e-3); let u = 1 / D, v = (u * Math.cos(th)) / Math.sin(th) * Math.sqrt(Math.max(.02, 1 - 1 / D)), end = -1, free = 0;
      for (let j = 0; j < ROWS; j++) {
        this.W[(j * COLS + i) * 2] = put(end < 0 ? Math.min(u, 1) : free ? 0 : 1); if (end >= 0) continue;
        const f = (x: number) => -x + 1.5 * x * x, k1 = f(u), k2 = f(u + (h / 2) * v), k3 = f(u + (h / 2) * v + ((h * h) / 4) * k1), k4 = f(u + h * v + ((h * h) / 2) * k2), nu = u + h * v + ((h * h) / 6) * (k1 + k2 + k3), nv = v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        if (nu <= 0) { end = j * h + h * (u / (u - nu)); free = 1; } else if (nu >= 1) { end = j * h + h * ((1 - u) / (nu - u)); }
        u = nu; v = nv;
      }
      this.E[i * 2] = put(end < 0 ? TURN : end); this.E[i * 2 + 1] = put(free);
    }
    this.u.uCrit.value = crit; this.u.uSpan.value = span; this.way.needsUpdate = this.end.needsUpdate = true;
  }
  tick(t: number) {
    const { stage: s, cam, u } = this, tall = s.aspect < .9, fall = ease(t, 4.6, 9.2), D = mix(tall ? 27 : 19, 1.02, Math.pow(fall, .62)) + (1 - ease(t, 0, 4)) * 9, a = .35 + t * .055 + fall * 1.7, up = mix(.155, .05, fall);
    this.bend(D); (u.uN2.value as Vector3).set(Math.sin(.42) * Math.cos(.3), Math.cos(.42), Math.sin(.42) * Math.sin(.3)).normalize();
    const n = u.uN2.value as Vector3, e = new Vector3(0, 0, 1).cross(n).normalize(), f = n.clone().cross(e), at = e.multiplyScalar(Math.cos(a) * Math.cos(up)).add(f.multiplyScalar(Math.sin(a) * Math.cos(up))).add(n.clone().multiplyScalar(Math.sin(up))).multiplyScalar(D);
    s.shoot(cam, { at, to: new Vector3(0, 0, 0), fov: tall ? 66 : 50, roll: 0, shiftY: (tall ? .16 : .04) * (1 - fall) }); u.uPix.value = pixel(s, cam.fov) * .9; u.uK.value = ease(t, 0, 1.4) * (1 - ease(t, 8.4, 9.2)); u.uHot.value = 1;
  }
}
