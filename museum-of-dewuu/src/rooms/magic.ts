import { AddEquation, BufferAttribute, CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Sphere, Texture, Vector4, ZeroFactor } from "three";
import type { Magic as Kind } from "../content";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import type { Work } from "./works";

const KINDS: Kind[] = ["none", "bulbs", "spangles", "flash", "snow", "feathers", "streaks", "hearts"];
const COUNT: Record<Kind, number> = { none: 0, bulbs: 64, spangles: 150, flash: 90, snow: 240, feathers: 16, streaks: 46, hearts: 46 };

/* What is in a picture does not always stay there: string lights, snow, feathers and light trails
   come out of the frame into the hall. Every piece follows from its number and the time alone. */
const VS = /* glsl */ `${HEAD}
in vec2 position; in vec4 seed;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec4 uBox; uniform float uT, uK, uKind, uPx;
#define uSize (uBox.zw * 2.)
out vec2 vQ; out vec4 vC; flat out float vS, vKind; out float vTurn;
// nothing ever covers a photo: whatever comes near is led around the frame
vec2 around(vec2 p, float size) {
  vec2 h = uBox.zw + size * .8, q = p / h; q += step(dot(abs(q), vec2(1.)), 1e-4) * .01;
  float r = pow(pow(abs(q.x), 5.) + pow(abs(q.y), 5.), .2);
  return p / max(r, 1e-3) * sqrt(1.02 + r * r);
}
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
void main() {
  float s = seed.w, k = uKind, life = mix(4.5, 7.5, seed.z), t = uT - s * 2.6, n = max(0., floor(t / life)), a = fract(t / life);
  vec4 r = fract(seed + n * vec4(.317, .719, .531, 0.));
  float grow = t < 0. ? 0. : smoothstep(0., .14, a) * smoothstep(1., .72, a);
  vec3 p = vec3((r.xy - .5) * uSize * .86, .02);
  vec2 q = position; float size = .03; vec4 c = vec4(1.); vTurn = 1.;
  float out1 = 1. - pow(1. - a, 2.); bool rest = false;
  if (k < 1.5) {            // string lights float into the room
    size = mix(.035, .15, r.z * r.z);
    p += vec3((r.x - .5) * 1.5 * out1 + sin(t * .7 + s * 40.) * .10, .25 * out1 + sin(t * .9 + s * 60.) * .10 + (r.y - .4) * .7 * out1, .1 + 2.0 * out1 * (.3 + r.w));
    c = vec4(mix(vec3(1., .50, .16), vec3(1., .82, .5), r.w) * mix(1.4, .5, r.z), 0.);
  } else if (k < 2.5) {     // little mirrors from her skirt
    size = mix(.008, .020, r.z);
    float an = s * 40. + t * (.7 + r.w), ra = .2 + out1 * (1. + r.x);
    p = vec3(p.x * .6 + cos(an) * ra * .8, p.y * .7 + sin(an * .8) * .35 + (r.y - .5) * out1, .1 + out1 * 1.5 + sin(an) * ra * .4);
    vTurn = cos(t * (3. + r.x * 5.) + s * 50.); q.x *= .15 + .85 * abs(vTurn);
    vec3 h = s < .4 ? vec3(1., .86, .55) : mix(vec3(1.), hue(floor(r.w * 5.) / 5. + .02), .8);
    c = vec4(h, 1.);
  } else if (k < 3.5) {     // the flash: one bright moment, then bright dust
    size = mix(.004, .013, r.z);
    float e = 1. - exp(-t * 1.6); vec3 d = normalize(vec3(r.xy - .5, .35 + r.z));
    p = vec3(p.xy * .5, .05) + d * e * (1.2 + r.w * 1.6) + vec3(0., -.03 * t, 0.);
    grow = t < 0. ? 0. : exp(-t * .30) * (.5 + .5 * sin(t * (6. + r.x * 8.) + s * 90.));
    c = vec4(vec3(.92, .96, 1.) * 1.6, 0.);
  } else if (k < 4.5) {     // snow from Kailash
    size = mix(.006, .021, r.z * r.z);
    p = vec3(p.x * 1.3 + sin(t * .8 + s * 50.) * .15, uSize.y * .55 - a * (uSize.y * 1.15) , .08 + r.w * 2.1 * smoothstep(0., .4, a) + sin(t * .6 + s * 20.) * .1);
    c = vec4(vec3(.80, .88, 1.) * .8, .55);
  } else if (k < 5.5) {     // peacock feathers
    size = mix(.15, .27, r.z);
    float sw = sin(t * 1.5 + s * 30.);
    p = vec3(p.x + sw * .22, uSize.y * .30 - a * uSize.y * .9 + abs(sw) * .05, .12 + out1 * (.4 + r.w * 1.3));
    float an = sw * .75 + (s - .5) * 1.4, cs = cos(an), sn = sin(an);
    q.x *= .37 * (.45 + .55 * abs(cos(t * .9 + s * 9.))); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
    c = vec4(1.);
    if (gl_InstanceID < 2) {  // one of them sways down beside the picture and stays lying on the lower edge of the frame; the other one is its shadow
      rest = true; float b = clamp((uT - .5) / 4.2, 0., 1.), e = 1. - pow(1. - b, 2.2), in1 = smoothstep(.58, 1., e), sway = sin(uT * 2.1) * (1. - e);
      size = min(.34, uBox.z * .52); grow = smoothstep(0., .10, b);
      p = vec3(mix(uBox.z + .16, uBox.z * .16, in1) + sway * .16, mix(uBox.w * .75, .082 - uBox.w, e) + abs(sway) * .05, mix(.60, .13, in1));
      an = mix(.35, -1.46, smoothstep(.35, 1., e)) + sway * .55; cs = cos(an); sn = sin(an);
      q = position; q.x *= .37 * mix(.55 + .45 * abs(cos(uT * 1.7)), 1., in1); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
      if (gl_InstanceID == 0) { p += vec3(.012, -.024, -.012) * vec3(1. + 5. * (1. - in1)); c = vec4(0., 0., 0., .55 * in1); }
    }
  } else if (k < 6.5) {     // light trails of a night drive
    size = mix(.006, .016, r.z);
    float sp = 1.2 + 2.2 * r.w, dir = r.x > .5 ? 1. : -1.;
    p = vec3(dir * (a * 2. - 1.) * sp * 1.6, (r.y > .5 ? 1. : -1.) * (uBox.w + .05 + fract(r.y * 2.) * .55), .10 + r.z * 1.3);
    q.x *= 26. + 40. * r.w; c = vec4((dir > 0. ? vec3(1., .13, .06) : mix(vec3(1., .78, .45), vec3(.75, .85, 1.), r.y)) * 1.25, 0.);
  } else {                  // small golden and red hearts
    size = mix(.016, .040, r.z);
    p += vec3((r.x - .5) * 1.1 * out1 + sin(t * 1.3 + s * 40.) * .09, (.30 + r.y * .8) * out1 - .1, .06 + out1 * 1.6 * (.3 + r.w));
    vTurn = cos(t * (1.2 + r.x) + s * 30.); q.x *= .25 + .75 * abs(vTurn);
    float an = sin(t * .9 + s * 20.) * .4; q = vec2(q.x * cos(an) - q.y * sin(an), q.x * sin(an) + q.y * cos(an));
    c = s > .5 ? vec4(1., .63, .22, 1.) : vec4(.86, .05, .10, 1.);
  }
  if (!rest && (k < 5.5 || k > 6.5)) p.xy = around(p.xy, size);
  p.xy += uBox.xy;
  vec4 v = viewMatrix * modelMatrix * vec4(p, 1.);
  v.xy += q * size;
  float near = smoothstep(.25, .7, -v.z);
  vC = c * grow * near * uK; vQ = position; vS = s; vKind = k;
  gl_Position = grow * uK <= .002 ? vec4(0., 0., -2., 1.) : projectionMatrix * v;
}`;

const FS = /* glsl */ `${HEAD}
in vec2 vQ; in vec4 vC; flat in float vS, vKind; in float vTurn; out vec4 o; uniform sampler2D tFeather; uniform float uFeather;
${NOISE}
void main() {
  float r = length(vQ), k = vKind;
  if (k < 1.5) {
    // out of focus lamps are discs with a bright edge
    float d = smoothstep(1., .88, r) * (.34 + .5 * smoothstep(.4, .92, r)) + exp(-r * r * 9.) * .5;
    o = vec4(vC.rgb * d * .55, 0.);
  } else if (k < 2.5) {
    if (r > 1.) discard;
    float rim = smoothstep(.72, .80, r), flash = pow(abs(vTurn), 18.);
    vec3 c = mix(vC.rgb * (.10 + 2.6 * flash), vec3(.9, .6, .2) * (.25 + flash), rim);
    o = vec4(c * vC.a, vC.a);
  } else if (k < 3.5) {
    float star = exp(-r * r * 14.) + max(0., 1. - abs(vQ.x) * 16.) * exp(-abs(vQ.y) * 3.5) * .6 + max(0., 1. - abs(vQ.y) * 16.) * exp(-abs(vQ.x) * 3.5) * .6;
    o = vec4(vC.rgb * star, 0.);
  } else if (k < 4.5) {
    float d = exp(-r * r * 3.2) * smoothstep(1., .7, r); o = vec4(vC.rgb * d, vC.a * d * .6);
  } else if (k < 5.5) {
    vec4 f = texture(tFeather, vQ * .5 + .5);
    if (uFeather < .5) {
      // the eye of a peacock feather
      vec2 p = (vQ - vec2(0., .46)) * vec2(1., 1.); float e = length(p * vec2(1., .82));
      float barbs = .75 + .25 * sin((abs(vQ.x) * 1.4 + vQ.y) * 95.);
      vec3 c = mix(vec3(.03, .16, .05), vec3(.32, .26, .05), smoothstep(-1., .6, vQ.y)) * barbs;
      c = mix(c, vec3(.42, .22, .04), smoothstep(.44, .40, e)); c = mix(c, vec3(.02, .36, .34), smoothstep(.34, .30, e)); c = mix(c, vec3(.01, .03, .20), smoothstep(.21, .18, length((p + vec2(0., .04)) * vec2(1., .9))));
      float body = smoothstep(1., .9, abs(vQ.x) * 2.1 / (.35 + .75 * smoothstep(-1., .3, vQ.y) * sqrt(max(0., 1. - pow(max(vQ.y - .2, 0.) / .8, 2.)))));
      f = vec4(c, body * (.75 + .25 * barbs)); f = mix(f, vec4(.55, .46, .28, 1.), smoothstep(.030, .012, abs(vQ.x)) * step(vQ.y, .3));
    }
    o = vec4(f.rgb * f.a * (vC.rgb / max(vC.a, 1e-3)), f.a) * vC.a * .95;
  } else if (k < 6.5) {
    float d = exp(-pow(vQ.y * 2.2, 2.)) * smoothstep(1., .1, abs(vQ.x)); o = vec4(vC.rgb * d, 0.);
  } else {
    vec2 q = vQ * 1.15; q.y = -q.y * -1. - .12; float a = abs(q.x);
    float h = a * a + pow(q.y * 1.12 - sqrt(a) * .72 + .06, 2.);
    if (h > .72) discard;
    float light = .35 + .75 * pow(abs(vTurn), 3.) + .4 * smoothstep(.5, .72, h);
    o = vec4(vC.rgb * light * vC.a, vC.a);
  }
}`;

export class Magic {
  readonly mesh: Mesh;
  private u = { uBox: { value: new Vector4(0, 0, 1, 1) }, uT: { value: -9 }, uK: { value: 0 }, uKind: { value: 0 }, uPx: { value: 1 }, tFeather: { value: null as Texture | null }, uFeather: { value: 0 } };
  private work: Work | null = null;
  private g: InstancedBufferGeometry;
  constructor(stage: Stage) {
    const g = (this.g = new InstancedBufferGeometry()), n = 240, s = new Float32Array(n * 4);
    for (let i = 0; i < s.length; i++) s[i] = Math.random();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.boundingSphere = new Sphere();
    g.setAttribute("seed", new InstancedBufferAttribute(s, 4));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 15; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false;
    stage.scene.add(this.mesh);
    stage.noMirror.push(this.mesh);
  }
  feather(t: Texture) { this.u.tFeather.value = t; this.u.uFeather.value = 1; }

  /** let the magic of this picture begin. box: middle and half size of everything that hangs there, seen from the picture */
  from(work: Work, kind: Kind, box: [number, number, number, number]) {
    if (this.work === work) return;
    this.work = work; this.u.uT.value = 0; this.u.uKind.value = KINDS.indexOf(kind);
    this.u.uBox.value.set(...box);
    this.g.instanceCount = COUNT[kind];
    this.mesh.visible = kind !== "none";
  }
  get at() { return this.work; }
  tick(dt: number, k: number) {
    if (!this.work) return;
    this.u.uT.value += dt; this.u.uK.value = k;
    this.mesh.matrix.copy(this.work.group.matrixWorld); this.mesh.matrixWorld.copy(this.mesh.matrix);
    this.mesh.visible = k > 0.002 && this.u.uKind.value > 0;
  }
}
