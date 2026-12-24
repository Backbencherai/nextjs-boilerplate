import { BufferAttribute, BufferGeometry, GLSL3, Group, Matrix4, Mesh, PlaneGeometry, RawShaderMaterial, Texture, Vector2, Vector3 } from "three";
import { HEAD, NOISE, ROOM } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";
import type { Gallery } from "./gallery";
import { carvingMap, frame } from "./frames";

const SMOOTH = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** a picture on the wall */
export type Hang = {
  /** number of the photo */
  photo: string;
  /** which bay it hangs in */
  bay: number;
  /** size of the picture itself, in metres */
  w: number; h: number;
  /** its middle: along the wall (0 is the middle of the bay) and above the floor */
  x?: number; y?: number;
  /** width of the frame */
  f?: number;
  /** hung the wrong way round, in degrees */
  tilt?: number;
  /** with its own little brass lamp */
  lamp?: boolean;
};

const FRAME_VS = /* glsl */ `${HEAD}
in vec3 position, normal, along; in vec2 uv; in float carved;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vP, vN, vT; out vec2 vU; out float vC; out vec3 vO;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.);
  vP = p.xyz; vN = mat3(modelMatrix) * normal; vT = mat3(modelMatrix) * along; vU = uv; vC = carved; vO = position;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const FRAME = /* glsl */ `${HEAD}
in vec3 vP, vN, vT, vO; in vec2 vU; in float vC; out vec4 o;
uniform sampler2D tCarve; uniform vec3 uEye; uniform float uMoon, uLampHere, uPictHere, uHalfH;
${NOISE}${ROOM}
void main() {
  vec3 N = normalize(vN), T = normalize(vT), V = normalize(uEye - vP);
  float hollow = 1.;
  if (vC > .5) {
    vec4 m = texture(tCarve, vU);
    vec2 s = (m.rg - .502) * 2.;
    N = normalize(N * sqrt(max(.08, 1. - dot(s, s))) + T * s.x + normalize(cross(T, N)) * s.y);
    hollow = m.a;
  }
  float old = noise(vP.xy * 23. + vP.z * 31.) * .5 + noise(vP.yz * 61.) * .5;
  float rough = .20 + old * .16 + (1. - hollow) * .3;
  vec3 gold = mix(vec3(.95, .60, .24), vec3(.70, .36, .11), (1. - hollow) * .8 + old * .22);
  // the little lamp above the picture
  vec3 L = normalize(vec3(0., uHalfH + .42, .60) - vO);
  vec3 Lw = normalize(vec3(L.z * sign(-vP.x), L.y, L.x * sign(vP.x)));
  float fall = 1. / (1. + .55 * (uHalfH - vO.y + .4));
  vec3 pict = vec3(1., .80, .56) * uPictHere * fall;
  float spec = pow(max(dot(N, normalize(Lw + V)), 0.), 38.) * 3.2 + pow(max(dot(N, normalize(Lw + V)), 0.), 9.) * .34;
  vec3 E = vec3(.050, .075, .13) * uMoon * .30 + vec3(.34, .235, .145) * uLampHere * .8 + pict * .55 * max(dot(N, Lw), 0.);
  vec3 c = gold * (room(vP, reflect(-V, N), rough) * 1.15 * hollow + E * .55 * hollow + pict * spec * hollow);
  o = vec4(c, 0.);
}`;

const PHOTO_VS = /* glsl */ `${HEAD}
in vec3 position; in vec2 uv; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec2 uSize;
out vec3 vP; out vec2 vO;
void main() { vO = position.xy * uSize; vec4 p = modelMatrix * vec4(vO, .006, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;

/* A photo is a window: what is close in it stays at the glass, what is far away lies up to half a metre
   behind the wall. The eye decides which point it sees, so walking past moves the picture like a real room. */
const PHOTO = /* glsl */ `${HEAD}
in vec3 vP; in vec2 vO; out vec4 o;
uniform sampler2D tPhoto, tDepth, tNext; uniform float uNext; uniform vec2 uSize; uniform vec3 uEyeHere; uniform float uDepth, uFar, uLit, uMoon, uZoom, uFresh; uniform vec3 uEye; uniform float uFlat;
${NOISE}
vec2 at(vec2 p, float d) { return p / (1. + d / uFar) / uSize * uZoom + .5; }
void main() {
  vec2 p = vO, uv = at(p, 0.);
  if (uFlat < .5 && uDepth > .001) {
    vec3 r = vec3(vO, 0.) - uEyeHere;
    vec2 s = r.xy / max(-r.z, .2);
    s = clamp(s, -1.6, 1.6);
    float d = 0., st = uDepth / 14., last = 0.;
    for (int i = 0; i < 14; i++) {
      uv = at(p + s * d, d);
      float here = uDepth * (1. - textureLod(tDepth, uv, 0.).r);
      if (d >= here) { 
        float a = d - st, b = d;
        for (int j = 0; j < 4; j++) { float m = (a + b) * .5; if (m >= uDepth * (1. - textureLod(tDepth, at(p + s * m, m), 0.).r)) b = m; else a = m; }
        d = b; break;
      }
      d += st;
    }
    uv = at(p + s * d, d);
  }
  uv = clamp(uv, .002, .998);
  vec3 c = texture(tPhoto, uv).rgb;
  if (uNext > .001) c = mix(c, texture(tNext, uv).rgb, uNext);
  // first an empty canvas; then the picture comes up, dark colours first, from the middle outwards
  if (uFresh < .999) {
    vec2 q = vO / uSize; float dark = 1. - dot(c, vec3(.3, .55, .15));
    float brush = noise(vec2(vO.x * 3.2 + vO.y * 1.1, vO.y * 9.)) * .6 + noise(vO * 26.) * .22;
    float up = smoothstep(0., .42, uFresh * 1.72 - length(q) * .62 - brush * .34 - (1. - dark) * .22);
    float weave = .92 + .08 * sin(vO.x * 900.) * sin(vO.y * 900.) + (noise(vO * 60.) - .5) * .05;
    c = mix(vec3(.50, .455, .375) * weave, c, up) + vec3(1., .72, .36) * up * (1. - up) * .55;
  }
  vec2 e = (uSize * .5 - abs(vO));
  float shade = smoothstep(0., .05, min(e.x, e.y + .01)) * .35 + .65;   // the frame throws a little shadow
  vec3 lit = c * uLit * shade;
  vec3 dark = c * vec3(.040, .055, .085) * uMoon;
  o = vec4(lit + dark, clamp(uLit * 1.4, 0., 1.));
}`;

const SHADE = /* glsl */ `${HEAD}
in vec2 vO; in vec3 vP; out vec4 o; uniform vec2 uSize; uniform float uK;
void main() {
  vec2 q = abs(vO + vec2(0., .05)) - uSize * .5 + .16;
  float d = length(max(q, 0.)) - .16;
  o = vec4(0., 0., 0., uK * .62 * (1. - smoothstep(-.10, .20, d)));
}`;

const LAMP = /* glsl */ `${HEAD}
in vec3 vP, vN; out vec4 o; uniform vec3 uEye; uniform float uPictHere, uMoon;
${ROOM}
void main() { vec3 N = normalize(vN), V = normalize(uEye - vP); vec3 r = room(vP, reflect(-V, N), .18);
  o = vec4(vec3(.95, .62, .28) * (r + vec3(.012, .018, .03) * uMoon) + vec3(1., .72, .42) * uPictHere * smoothstep(-.4, -.95, N.y) * 5., 0.); }`;
const LAMP_VS = /* glsl */ `${HEAD}
in vec3 position, normal; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP, vN;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`;

/** a small brass picture lamp */
function lampShape(w: number) {
  const P: number[] = [], N: number[] = [], F: number[] = [];
  const rod = (a: Vector3, b: Vector3, r: number, seg = 10) => {
    const d = b.clone().sub(a).normalize(), u = Math.abs(d.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    const s = d.clone().cross(u).normalize(), t = s.clone().cross(d);
    const k = P.length / 3;
    for (const q of [a, b]) for (let i = 0; i <= seg; i++) {
      const c = Math.cos((i / seg) * Math.PI * 2), z = Math.sin((i / seg) * Math.PI * 2), n = s.clone().multiplyScalar(c).addScaledVector(t, z);
      P.push(q.x + n.x * r, q.y + n.y * r, q.z + n.z * r); N.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < seg; i++) F.push(k + i, k + i + 1, k + i + seg + 2, k + i, k + i + seg + 2, k + i + seg + 1);
  };
  const y = 0.16, z = 0.36;
  rod(new Vector3(-w / 2, y, z), new Vector3(w / 2, y, z), 0.026, 12);
  let last = new Vector3(0, -0.02, 0.02);
  for (let i = 1; i <= 7; i++) { const t = i / 7; const q = new Vector3(0, -0.02 + 0.24 * Math.sin(t * Math.PI * 0.62), 0.02 + (z - 0.02) * t); rod(last, q, 0.009, 7); last = q; }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3));
  g.setIndex(F);
  return g;
}

/** one picture: frame, photo, its shadow on the wall and its lamp */
export class Work {
  readonly group = new Group();
  readonly at = new Vector3();
  readonly out = new Vector3();
  /** 0 asleep, 1 awake: the photo gets its depth */
  wake = 0;
  /** 0 an empty black sheet, 1 the finished photo */
  fresh = 1;
  /** 1 on the wall; before that it comes flying down the hall */
  fly = 1;
  /** turned on its nail, in radians */
  spin = 0;
  readonly side: 1 | -1;
  private frameMat: RawShaderMaterial; private photoMat: RawShaderMaterial; private shadeMat: RawShaderMaterial; private lampMat: RawShaderMaterial;
  private inv = new Matrix4();
  private lamp: Mesh; private shade: Mesh;
  private loaded = false;
  private still = false;
  /** its own brightness, if it does not follow the lamps of the hall */
  own: number | null = null;
  private spun = 0;
  private rest: number; private tilt: number;

  constructor(readonly hang: Hang, private hall: Gallery, private stage: Stage) {
    const { B, W } = hall.hall, { w, h } = hang;
    const f = hang.f ?? 0.15;
    this.side = hang.bay % 2 ? 1 : -1;                    // first picture on the left
    this.at.set(this.side * (W + 0.09 - 0.006), hang.y ?? 2.42, -(hang.bay + 0.5) * B + this.side * (hang.x ?? 0));
    this.out.set(-this.side, 0, 0);
    this.group.position.copy(this.at);
    this.rest = this.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    this.tilt = ((hang.tilt ?? 0) * Math.PI) / 180;
    const base = { uEye: stage.eye, uMoon: hall.moon, uLampHere: { value: 0 }, uPictHere: { value: 0 } };
    this.frameMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FRAME_VS, fragmentShader: FRAME, uniforms: { ...base, ...hall.room, tCarve: { value: carvingMap() }, uHalfH: { value: h / 2 } } });
    const size = new Vector2(w, h);
    this.photoMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: PHOTO_VS, fragmentShader: PHOTO, uniforms: { ...base, tPhoto: { value: null }, tDepth: { value: null }, uSize: { value: size }, uEyeHere: { value: new Vector3(0, 0, 3) }, uDepth: { value: 0 }, uFar: { value: 3 }, uLit: { value: 0 }, uZoom: { value: 1 }, uFresh: { value: 0 }, uFlat: stage.inMirror, tNext: { value: null }, uNext: { value: 0 } } });
    this.shadeMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: PHOTO_VS.replace(", .006,", ", .0035,"), fragmentShader: SHADE, uniforms: { uSize: { value: new Vector2(w + f * 2 + 0.7, h + f * 2 + 0.7) }, uK: { value: 1 } }, transparent: true, depthWrite: false });
    this.lampMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: LAMP_VS, fragmentShader: LAMP, uniforms: { ...base, ...hall.room } });
    const plane = new PlaneGeometry(1, 1);
    this.shade = new Mesh(plane, this.shadeMat); this.shade.renderOrder = 1;
    const picture = new Mesh(plane, this.photoMat); picture.renderOrder = 2; picture.visible = false;
    const fr = new Mesh(frame(w, h, f), this.frameMat); fr.renderOrder = 2;
    this.lamp = new Mesh(lampShape(Math.min(0.9, w * 0.62)), this.lampMat);
    this.lamp.position.y = h / 2 + f; this.lamp.visible = !!hang.lamp;
    for (const m of [this.shade, picture, fr, this.lamp]) { m.frustumCulled = false; this.group.add(m); }
  }

  /** the photo itself comes when it is needed */
  async load() {
    if (this.loaded) return;
    this.loaded = true;
    const p = this.hang.photo;
    const [photo, depth] = await Promise.all([tex(`/photos/${p}.webp`, { sharp: 4 }), tex(`/photos/${p}-d.webp`, { color: false, mips: false })]);
    this.set(photo, depth);
  }
  set(photo: Texture, depth: Texture | null) {
    this.photoMat.uniforms.tPhoto.value = photo; this.photoMat.uniforms.tDepth.value = depth;
    this.group.children[1].visible = true;
  }

  private turns: Texture[] = [];
  /** more photos for the same frame; turn() moves through them */
  async album(ids: string[]) { this.turns = await Promise.all(ids.map((id) => tex(`/photos/${id}.webp`, { sharp: 2 }))); }
  /** which photo is in the frame: 1.3 is the second one with a little of the third */
  turn(k: number) {
    const n = this.turns.length; if (!n) return;
    const i = Math.min(n - 1, Math.floor(k)), f = Math.min(1, Math.max(0, (k - i - 0.72) / 0.28)), u = this.photoMat.uniforms;
    u.tPhoto.value = this.turns[i]; u.tNext.value = this.turns[Math.min(n - 1, i + 1)]; u.uNext.value = i + 1 < n ? f * f * (3 - 2 * f) : 0;
  }

  /** on its way to the wall: past us, over the letters, turning, down the hall, and it finds its nail */
  private place() {
    const f = Math.min(1, this.fly), g = this.group, s = (this.hang.bay * 0.618 + (this.hang.x ?? 0) * 0.37 + 0.31) % 1;
    const e = f < 0.5 ? 2.4 * f * f : 1 - (1 - f) ** 2 * 1.6, k = Math.min(1, Math.max(0, e));
    const from = 15 + s * 3, x0 = (s > 0.5 ? 1 : -1) * (0.5 + s * 1.2), y0 = 2.7 + ((s * 7) % 1) * 1.3;
    const late = SMOOTH(0.55, 1, f), sw = Math.sin(f * 7 + s * 6) * (1 - late);
    g.position.set((x0 + sw * 0.5) * (1 - late) + this.at.x * late, (y0 + sw * 0.25) * (1 - late) + this.at.y * late, from + (this.at.z - from) * k);
    const turn = 1 - late;
    g.rotation.set(turn * Math.sin(f * 5 + s * 9) * 0.9, this.rest * late + turn * (f * 9 + s * 6), this.tilt + this.spin + turn * Math.sin(f * 4 + s * 4) * 0.8);
    g.visible = f > 0.02;
    this.lamp.visible = !!this.hang.lamp && f >= 1;
    this.shade.visible = f >= 0.98;
  }

  update() {
    const { hall, hang } = this;
    if (this.fly < 1 || !this.still || this.spin !== this.spun) { this.still = this.fly >= 1; this.spun = this.spin; this.place(); this.group.updateMatrixWorld(true); }
    const bay = Math.max(0, hang.bay), lamp = hall.lamp[bay], pict = this.own ?? hall.pict[bay];
    for (const m of [this.frameMat, this.lampMat]) { m.uniforms.uLampHere.value = lamp; m.uniforms.uPictHere.value = pict; }
    const u = this.photoMat.uniforms;
    u.uLit.value = Math.min(1, lamp * 0.62 + pict * 0.42);
    u.uDepth.value = 0.02 + 0.46 * this.wake * Math.min(1.2, hang.h / 1.6);
    u.uZoom.value = 0.985 - 0.055 * this.wake;
    u.uFresh.value = this.fresh;
    this.inv.copy(this.group.matrixWorld).invert();
    const e = (u.uEyeHere.value as Vector3).copy(this.stage.cam.position).applyMatrix4(this.inv);
    u.uFar.value = Math.max(1.2, e.z);
  }
}
