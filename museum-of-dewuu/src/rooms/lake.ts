import { BufferAttribute, DataArrayTexture, DoubleSide, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, PlaneGeometry, RGBAFormat, RawShaderMaterial, Sphere, UnsignedByteType, Vector3, type Texture } from "three";
import { bitmap } from "../engine/assets";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import { crop, LYING, UPRIGHT } from "../photos";
import { GLOW } from "./dust";

/* The lake behind the empty frame: a palace in the water, a full moon, our photos on paper lanterns,
   and 22,000 small lanterns, one for every "I love you". */

export const LANTERNS = 22000;
const W = 288, H = 352;
type Paint = (x: CanvasRenderingContext2D, w: number, h: number) => void;

const SKY_VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const SKY = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o; uniform sampler2D tWide, tTall; uniform float uTall, uDawn, uTime; uniform vec3 uEye; ${NOISE}
void main() {
  // the painting stands on the far shore, the palace in the middle
  vec2 size = uTall > .5 ? vec2(58., 61.7) : vec2(214., 78.), mid = uTall > .5 ? vec2(.465, 0.) : vec2(.622, 0.);
  vec2 u = vec2(vP.x / size.x + mid.x, vP.y / size.y);
  u.x = abs(mod(u.x + 1., 2.) - 1.);
  float up = max(u.y - .97, 0.), lod = min(6., up * 90.); vec2 v = min(u, vec2(1., .985));
  vec3 c = up > .001 ? (uTall > .5 ? textureLod(tTall, v, lod).rgb : textureLod(tWide, v, lod).rgb) : uTall > .5 ? texture(tTall, v).rgb : texture(tWide, v).rgb;
  c = mix(c, vec3(.0012, .0045, .016), 1. - exp(-up * 1.6));
  // stars, more of them higher up
  vec2 g = vP.xy * .85, id = floor(g), f = fract(g) - .5; float h = hash(id);
  float star = step(.965, h) * exp(-dot(f, f) * 60.) * (.5 + .5 * sin(uTime * (1. + h * 3.) + h * 90.)) * smoothstep(20., 60., vP.y);
  c += vec3(.7, .82, 1.) * star * .55;
  float l = dot(c, vec3(.3, .6, .1));
  c += c * smoothstep(.35, .9, l) * 1.4;           // moon and lamps really shine
  c *= 1.15;
  o = vec4(c * uDawn, 0.);
}`;

const WATER = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o; uniform sampler2D tMirror; uniform mat4 uMirrorVP; uniform vec3 uEye; uniform float uTime, uDawn, uLamp; ${NOISE}
void main() {
  vec3 to = uEye - vP; float d = length(to); vec3 V = to / d;
  vec4 q = uMirrorVP * vec4(vP, 1.); vec2 s = q.xy / q.w * .5 + .5; vec3 c;
  if (vP.z > -.10) {
    // still inside: black polished stone
    s += (vec2(noise(vP.xz * 2.3), noise(vP.xz * 2.3 + 40.)) - .5) * .004;
    vec3 m = textureLod(tMirror, s, .8).rgb * .6 + (textureLod(tMirror, s + vec2(0., .005), 2.).rgb + textureLod(tMirror, s - vec2(0., .005), 2.).rgb) * .2;
    float k = .10 + .75 * pow(1. - V.y, 3.);
    float pool = exp(-dot(vP.xz - vec2(0., .5), vP.xz - vec2(0., .5)) * .34);
    c = m * k + vec3(.030, .022, .014) * uLamp * pool;
  } else {
    vec2 p = vP.xz; float t = uTime;
    vec2 a = p * vec2(.55, 1.1) + vec2(t * .22, t * .34), b = p * vec2(1.7, 3.1) + vec2(-t * .45, t * .30), e = p * vec2(4.6, 7.5) + vec2(t * .6, -t * .9);
    float n0 = noise(a), n1 = noise(b), n2 = noise(e);
    vec2 n = vec2(noise(a + vec2(.12, 0.)) - n0, noise(a + vec2(0., .12)) - n0) * 1.0 + vec2(noise(b + vec2(.12, 0.)) - n1, noise(b + vec2(0., .12)) - n1) * .60 + vec2(noise(e + vec2(.12, 0.)) - n2, noise(e + vec2(0., .12)) - n2) * .30 * smoothstep(26., 4., d);
    float calm = mix(1., .42, smoothstep(6., 60., d));
    s.x += n.x * .20 * calm; vec3 m = vec3(0.);
    // the light on water is drawn out towards us
    for (int i = 0; i < 6; i++) { float k = (float(i) - 2.5) * .0085; m += textureLod(tMirror, clamp(s + vec2(n.x * k * 6., n.y * .55 * calm + k * (1. + n0)), .002, .998), .6).rgb; }
    m /= 6.;
    float f = .16 + .80 * pow(1. - max(V.y, 0.), 4.);
    c = m * f * vec3(.86, .94, 1.) + vec3(.0016, .0058, .014) * uDawn;
    c += vec3(.70, .84, 1.) * pow(clamp(n1 * .55 + n2 * .62, 0., 1.), 20.) * .22 * f * uDawn * smoothstep(1.5, 8., d);
  }
  o = vec4(c, 0.);
}`;

/* one paper lantern: four sides, a photo on each */
const PAPER_VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec2 uv; in vec4 at; in vec4 way; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uGo, uAside; uniform vec3 uEye;
out vec3 vN, vP; out vec2 vU; flat out float vL; out float vY, vK;
void main() {
  float s = way.x, t = uTime + s * 40., size = way.y;
  vec3 c = at.xyz; float side = sign(c.x + 1e-4);
  float near = c.z - uEye.z;                        // negative while it is in front of us
  c.y += sin(t * .50) * .16 + way.w; c.x += sin(t * .37 + 2.) * .10;
  c.x += side * uAside * smoothstep(-3.4, -.4, near) * 1.5;   // it makes way
  float a = sin(t * .23) * .20 - side * .30 + way.z, ca = cos(a), sa = sin(a), l = sin(t * .61) * .045;
  mat3 r = mat3(ca, 0., -sa, 0., 1., 0., sa, 0., ca) * mat3(cos(l), sin(l), 0., -sin(l), cos(l), 0., 0., 0., 1.);
  vec3 p = c + r * position * size;
  vP = p; vN = r * normal; vU = uv; vL = at.w; vY = position.y; vK = uGo;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const PAPER = /* glsl */ `${HEAD}
in vec3 vN, vP; in vec2 vU; flat in float vL; in float vY, vK; out vec4 o; uniform sampler2DArray tFaces; uniform vec3 uEye; uniform float uTime; ${NOISE}
void main() {
  float flick = 1. + .05 * sin(uTime * 9. + vL * 3.) * sin(uTime * 5.3 + vL * 7.);
  vec3 N = normalize(vN), V = normalize(uEye - vP); float nv = abs(dot(N, V));
  float y = (vY + .62) / 1.24;                       // 0 at the opening below, 1 at the top
  float light = (mix(1.25, .42, smoothstep(.0, 1., y)) + .9 * exp(-y * 9.)) * flick;
  vec3 paper = mix(vec3(1., .56, .17), vec3(.95, .26, .05), smoothstep(.45, 1., y)) * (.80 + .16 * noise(vU * vec2(46., 60.) + vL) + .10 * noise(vU * 190.));
  // thin bamboo inside
  float rib = smoothstep(.022, .008, abs(abs(fract(vU.x) - .5) - .5)) + smoothstep(.014, .006, abs(y - .035));
  vec3 c = paper * light * .95;
  vec2 q = vec2(fract(vU.x), (y - .085) / .80);
  vec2 in2 = smoothstep(vec2(.012), vec2(.03), q) * smoothstep(vec2(.988), vec2(.97), q); float in1 = in2.x * in2.y;
  if (in1 > 0. && !(vL < 0.)) {
    vec4 f = texture(tFaces, vec3((q - .5) / vec2(.95, .95) + .5, vL));
    vec3 ph = f.rgb * mix(vec3(1.12, .92, .68), vec3(1.06, .97, .86), .55) * (.60 + .42 * light);
    c = mix(c, ph, in1 * f.a);
  }
  c *= 1. - .55 * rib; c *= .55 + .45 * nv;
  o = vec4(c * vK, 0.);
}`;

const SWARM_VS = /* glsl */ `${HEAD}
in vec2 position; in vec4 seed; in vec3 spot; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime, uLit, uLift, uBeat, uPx, uR, uTall, uK; uniform vec3 uAt, uEye;
out vec2 vQ; out vec4 vC;
float hs(float n) { return fract(sin(n * 91.7) * 43758.5453); }
void main() {
  float s = seed.w, s2 = hs(s * 7.3 + seed.x);
  // asleep on the water
  float z = -7. - pow(seed.y, .72) * 98.; float half_ = (uTall > .5 ? 7. : 11.) - z * (uTall > .5 ? .62 : .95); float x = (seed.x - .5) * 2. * half_;
  x += sign(x) * 1.5 * smoothstep(-60., -8., z);
  vec3 p0 = vec3(x, .07 + .03 * sin(uTime * 1.3 + s * 40.), z);
  // its place in the heart: x, y, and how near the edge
  vec2 h = spot.xy; float k = spot.z, deep = (s2 - .5) * .62 * sqrt(max(0., 1. - k * k * .9));
  float beat = 1. + .040 * uBeat;
  vec3 p2 = uAt + vec3(h * uR * beat, deep * uR) + vec3(sin(uTime * .6 + s * 50.), cos(uTime * .5 + s * 30.), 0.) * .10;
  // first the far ones, and those that go to the bottom of the heart
  float wait = .10 + .52 * clamp(.5 + .5 * h.y, 0., 1.) * .8 + .12 * s2, t = clamp((uLift - wait) / .42, 0., 1.), e = t * t * t * (t * (t * 6. - 15.) + 10.);
  vec3 p = mix(p0, p2, e); float arc = sin(e * 3.14159);
  p.x += arc * (sin(s * 60. + e * 5.) * 5. + (seed.x - .5) * 6.); p.y += arc * (s2 - .35) * 7.; p.z += arc * (hs(s + 2.) - .5) * 18.;
  float on = smoothstep(0., .06, uLit - (seed.y * .75 + s * .25));
  float d = max(.5, distance(p, uEye)), size = mix(.16, .25, s2) * (1. - .25 * e), px = d / uPx;
  float w = max(size, 1.15 * px); float dim = (size / w); 
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += position * w * vec2(.80, 1.);
  vec3 warm = mix(vec3(1., .46, .13), vec3(1., .66, .30), hs(s * 3.3)); warm = mix(warm, vec3(1., .30, .16), step(.86, s2) * .7);
  // red inside, golden at the edge
  warm = mix(warm, mix(vec3(1., .085, .060), vec3(1., .50, .17), smoothstep(.62, .95, k)), e * .92);
  // thousands far away must not burn a hole into the night
  float many = mix(mix(.80, .085, smoothstep(6., 50., d)), .36, e);
  float tw = .84 + .16 * sin(uTime * (2. + 3. * s) + s * 100.);
  vC = vec4(warm * tw * on * many * (.50 + .95 * dim) * mix(1., 1. + .42 * uBeat, e), smoothstep(3., 9., uPx * size / d * .5)) * vec4(vec3(uK), 1.);
  vQ = position;
  gl_Position = on * uK <= .001 ? vec4(0., 0., -2., 1.) : projectionMatrix * v;
}`;
const SWARM = /* glsl */ `${HEAD}
in vec2 vQ; in vec4 vC; out vec4 o;
void main() {
  float r = length(vQ), dot1 = exp(-r * r * 3.4) * smoothstep(1., .75, r);
  // close to us you can see what it is: a small paper lantern
  float w = mix(.40, .52, smoothstep(-.6, .3, vQ.y)), box = smoothstep(w, w - .07, abs(vQ.x)) * smoothstep(-.70, -.64, vQ.y) * smoothstep(.72, .60, vQ.y + vQ.x * vQ.x * .3);
  float lan = box * (mix(1.35, .55, smoothstep(-.6, .6, vQ.y))) + exp(-r * r * 2.6) * .16;
  o = vec4(vC.rgb * mix(dot1 * 1.5, lan, vC.a), 0.);
}`;

/** 22,000 places in a heart, even inside and closer together along the edge */
function heartSpots(n: number, rnd: () => number) {
  const M = 720, R = new Float32Array(M), px: number[] = [], py: number[] = [];
  for (let i = 0; i < 2400; i++) { const a = (i / 2400) * Math.PI * 2; px.push((16 * Math.sin(a) ** 3) / 17); py.push((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.2) / 17); }
  // how far the edge is in every direction, seen from the middle
  for (let i = 0; i < px.length; i++) { const j = (i + 1) % px.length; for (let s = 0; s < 6; s++) { const x = px[i] + ((px[j] - px[i]) * s) / 6, y = py[i] + ((py[j] - py[i]) * s) / 6, k = Math.floor((((Math.atan2(y, x) / Math.PI / 2 + 1) % 1) * M)); R[k] = Math.max(R[k], Math.hypot(x, y)); } }
  for (let k = 0; k < M; k++) if (!R[k]) R[k] = R[(k + M - 1) % M];
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; ) {
    const edge = i % 10 < 3, x = rnd() * 2 - 1, y = rnd() * 2 - 1, r = Math.hypot(x, y), b = R[Math.floor(((Math.atan2(y, x) / Math.PI / 2 + 1) % 1) * M)];
    let k = r / b; if (k > 1) continue;
    const to = edge ? 0.955 + 0.045 * rnd() : k; out[i * 3] = (x / k) * to; out[i * 3 + 1] = (y / k) * to; k = to; out[i * 3 + 2] = k; i++;
  }
  return out;
}

/** a soft square lantern, open below */
function paperShape() {
  const P: number[] = [], N: number[] = [], U: number[] = [], F: number[] = [], n = 48;
  const rows: [number, number][] = [[-0.62, 0.36], [-0.60, 0.372], [-0.40, 0.408], [-0.15, 0.440], [0.12, 0.460], [0.34, 0.458], [0.47, 0.430], [0.55, 0.370], [0.60, 0.270], [0.62, 0.0]];
  const at = (i: number, r: number): [number, number, number, number] => {
    // corner to corner, so that every side is one picture wide
    const a = (i / n) * Math.PI * 2 - Math.PI * 0.75, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -1 / 5);
    const nx = Math.sign(c) * Math.abs(c * k) ** 4, nz = Math.sign(s) * Math.abs(s * k) ** 4, l = Math.hypot(nx, nz) || 1;
    return [-c * k * r, -s * k * r, -nx / l, -nz / l];
  };
  rows.forEach(([y, r], j) => {
    const [y0, r0] = rows[Math.max(0, j - 1)], [y1, r1] = rows[Math.min(rows.length - 1, j + 1)], ny = -(r1 - r0) / (Math.hypot(r1 - r0, y1 - y0) || 1);
    for (let i = 0; i <= n; i++) { const [x, z, nx, nz] = at(i, r), h = Math.sqrt(Math.max(0, 1 - ny * ny)); P.push(x, y, z); N.push(nx * h, ny, nz * h); U.push(4 - (i / n) * 4, 0); }
  });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; F.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2)); g.setIndex(F);
  return g;
}

export class Lake {
  readonly group = new Group();
  readonly u = {
    uDawn: { value: 0 }, uLamp: { value: 0 }, uTall: { value: 0 }, uGo: { value: 0 }, uAside: { value: 1 },
    uLit: { value: 0 }, uLift: { value: 0 }, uBeat: { value: 0 }, uPx: { value: 900 }, uR: { value: 12 }, uAt: { value: new Vector3(0, 26, -92) }, uK: { value: 1 },
  };
  /** place of every big lantern: x, y, z and which picture; way: number, size, turn, how far it has risen */
  at!: InstancedBufferAttribute; way!: InstancedBufferAttribute;
  count = 0;
  shore!: Mesh;
  /** the pictures have arrived on the graphics chip */
  private up = false;
  private faces!: DataArrayTexture;
  private data!: Uint8Array;
  private x!: CanvasRenderingContext2D;
  constructor(private stage: Stage) { this.group.visible = false; stage.scene.add(this.group); }

  async load(photos: string[]) {
    const [wide, tall] = await Promise.all([tex("/art/lake.webp"), tex("/art/laketall.webp")]);
    const st = this.stage, n = (this.count = photos.length), all = { ...this.u, uEye: st.eye, uTime: st.time };
    const mat = (vs: string, fs: string, own = {}, o = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vs, fragmentShader: fs, side: DoubleSide, uniforms: { ...all, ...own }, ...o });
    const sky = new PlaneGeometry(620, 330); sky.translate(0, 165, 0);
    const s = (this.shore = new Mesh(sky, mat(SKY_VS, SKY, { tWide: { value: wide as Texture }, tTall: { value: tall as Texture } })));
    const wg = new PlaneGeometry(620, 172); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, -74);
    const water = new Mesh(wg, mat(SKY_VS, WATER, { tMirror: st.mirrorMap, uMirrorVP: st.mirrorVP })); st.noMirror.push(water);

    // the photos; the last place is for her wish
    this.data = new Uint8Array(W * H * 4 * (n + 1));
    const c = document.createElement("canvas"); c.width = W; c.height = H; this.x = c.getContext("2d", { willReadFrequently: true })!;
    for (let i = 0; i < n; i++) {
      const lying = photos[i] === LYING, b = await bitmap(`/photos/${photos[i]}.webp`), [u, v, w, h] = crop(lying ? UPRIGHT : photos[i], W / H);
      if (lying) { this.x.setTransform(0, H / (h * b.width), -W / (w * b.height), 0, (W * (1 - u)) / w, (-H * (1 - v - h)) / h); this.x.drawImage(b, 0, 0); this.x.setTransform(1, 0, 0, 1, 0, 0); }
      else this.x.drawImage(b, u * b.width, (1 - v - h) * b.height, w * b.width, h * b.height, 0, 0, W, H);
      b.close();
      this.data.set(this.x.getImageData(0, 0, W, H).data, i * W * H * 4);
      if (i % 5 === 4) await new Promise((r) => setTimeout(r));
    }
    const t = (this.faces = new DataArrayTexture(this.data, W, H, n + 1));
    t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = "srgb"; t.minFilter = t.magFilter = LinearFilter; t.onUpdate = () => { this.up = true; }; t.needsUpdate = true;
    const g = paperShape();
    this.at = new InstancedBufferAttribute(new Float32Array((n + 1) * 4), 4); this.way = new InstancedBufferAttribute(new Float32Array((n + 1) * 4), 4);
    g.setAttribute("at", this.at); g.setAttribute("way", this.way); g.instanceCount = n + 1;
    const paper = new Mesh(g, mat(PAPER_VS, PAPER, { tFaces: { value: t } }));

    const sg = new InstancedBufferGeometry(), seed = new Float32Array(LANTERNS * 4); let r = 12345;
    const rnd = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < seed.length; i++) seed[i] = rnd();
    sg.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); sg.setIndex([0, 1, 2, 0, 2, 3]);
    sg.setAttribute("seed", new InstancedBufferAttribute(seed, 4)); sg.setAttribute("spot", new InstancedBufferAttribute(heartSpots(LANTERNS, rnd), 3)); sg.instanceCount = LANTERNS; sg.boundingSphere = new Sphere();
    const swarm = new Mesh(sg, mat(SWARM_VS, SWARM, {}, GLOW)); swarm.renderOrder = 10;
    this.group.add(s, water, paper, swarm);
    for (const m of [s, water, paper, swarm]) m.frustumCulled = false;
    this.wish(null);
  }

  /** her words on the last lantern (drawn on a canvas of 288 by 352) */
  wish(paint: Paint | null) { this.face(this.count, paint); }
  /** another picture on lantern i */
  face(i: number, paint: Paint | null) {
    const { x } = this; x.save(); x.setTransform(1, 0, 0, -1, 0, H);   // the first row is the bottom one
    x.fillStyle = "#ffcf8f"; x.fillRect(0, 0, W, H); paint?.(x, W, H); x.restore();
    this.data.set(x.getImageData(0, 0, W, H).data, i * W * H * 4);
    if (this.up) this.faces.addLayerUpdate(i);      // once all of them are on the graphics chip, only this one travels there
    this.faces.needsUpdate = true;
  }

  /** the far shore stays far away while we float towards it */
  update() { this.shore.position.z = -112 + Math.min(0, this.stage.cam.position.z) * 0.6; this.u.uPx.value = this.stage.height / Math.tan((this.stage.cam.fov * Math.PI) / 360) / 2; }
}
