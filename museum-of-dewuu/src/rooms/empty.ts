import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, Group, Mesh, PlaneGeometry, RawShaderMaterial, Vector3 } from "three";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { tex } from "../engine/tex";

/* The last room: one wall, one lamp, one golden frame with two peacocks, and a cloth over it.
   The frame is empty. Behind it is not a wall but a lake. */

/** the frame in metres; the opening is where it was painted */
export const FRAME = { w: 2.2, h: 2.2 / 0.67961, y: 0 };
const OPEN = { x: 0.2107, y: 0.2621, w: 0.5821, h: 0.5922 };
export const HOLE = { w: OPEN.w * FRAME.w, h: OPEN.h * FRAME.h, x: (OPEN.x + OPEN.w / 2 - 0.5) * FRAME.w, y: 1.76 };
FRAME.y = HOLE.y + (OPEN.y + OPEN.h / 2 - 0.5) * FRAME.h;

const WALL = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o; uniform sampler2D tSilk, tDado, tMarble; uniform vec3 uEye; uniform float uLamp, uTime; uniform vec4 uHole; uniform vec2 uFrame; ${NOISE}
/** light of the brass lamp above the frame */
vec3 lamp(vec3 p) {
  vec3 L = vec3(0., uFrame.y + .55, .85) - p; float d = length(L); L /= d;
  float cone = smoothstep(.10, .80, dot(-L, normalize(vec3(0., -1., -.42))));
  return vec3(1., .74, .44) * uLamp * (cone * 1.25 * L.z / (.30 + d * d * .34) + .010);
}
void main() {
  vec2 q = abs(vP.xy - uHole.xy); if (q.x < uHole.z && q.y < uHole.w) discard;
  vec3 V = normalize(uEye - vP), E = lamp(vP); float nv = max(V.z, 0.);
  vec3 c;
  if (vP.y > 1.02) {
    vec3 s = texture(tSilk, vP.xy / 1.9 + vec2(.5, .12)).rgb; float t = dot(s, vec3(.3, .6, .1));
    c = s * (1. + 1.3 * pow(1. - nv, 2.) + t * 2.6) * E * 1.25;
  } else if (vP.y > .94) { float r = (vP.y - .94) / .08, k = .35 + .75 * sin(3.14159 * r); c = texture(tMarble, vP.xy * .8).rgb * E * k * 1.5; }
  else if (vP.y > .16) {
    vec2 g = vec2(vP.x / .82 + .5, (vP.y - .16) / .78); vec2 f = vec2(fract(g.x), g.y);
    vec2 e = min(f, 1. - f) * vec2(.82, .78); float m = min(e.x, e.y);
    c = m < .055 ? texture(tMarble, vP.xy * .8).rgb : texture(tDado, (f - .5) * vec2(1.12, 1.18) + .5).rgb;
    c *= .82 + .3 * smoothstep(.040, .060, m) - .45 * smoothstep(.012, .0, abs(m - .055)); c *= E * 1.35;
  } else c = vec3(.012, .015, .014) * E * 2.;
  // the frame throws a soft shadow downwards
  vec2 b = abs(vP.xy - vec2(0., uFrame.x - .10)) - vec2(1.02, 1.46); float sh = length(max(b, 0.)) + min(max(b.x, b.y), 0.);
  c *= 1. - .62 * smoothstep(.20, -.04, sh);
  o = vec4(c, 0.);
}`;
const PLAIN_VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;

const FRAME_VS = /* glsl */ `${HEAD}
in vec3 position; in vec2 uv; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform sampler2D tHigh; out vec3 vP; out vec2 vU;
void main() { vU = uv; float h = textureLod(tHigh, uv, 0.).r; vec4 p = modelMatrix * vec4(position.xy, .015 + h * .135, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const GOLD = /* glsl */ `${HEAD}
in vec3 vP; in vec2 vU; out vec4 o; uniform sampler2D tFrame, tHigh; uniform vec3 uEye; uniform vec2 uFrame; uniform float uLamp, uDawn; ${NOISE}
void main() {
  vec4 a = texture(tFrame, vU); if (a.a < .5) discard;
  vec2 px = vec2(1. / 280., 1. / 412.);
  float hx = texture(tHigh, vU + vec2(px.x, 0.)).r - texture(tHigh, vU - vec2(px.x, 0.)).r, hy = texture(tHigh, vU + vec2(0., px.y)).r - texture(tHigh, vU - vec2(0., px.y)).r;
  vec3 N = normalize(vec3(-hx * 2.2, -hy * 2.2, 1.)), V = normalize(uEye - vP), L = vec3(0., uFrame.y + .55, .85) - vP; float d = length(L); L /= d;
  float E = uLamp * 1.5 / (.35 + d * d * .30), s = max(dot(N, normalize(L + V)), 0.);
  vec3 g = a.rgb;
  vec3 c = g * (vec3(1., .80, .54) * E * (.35 + .75 * max(dot(N, L), 0.))) + vec3(1., .70, .34) * E * (pow(s, 40.) * .9 + pow(s, 9.) * .10) * smoothstep(.02, .3, g.r);
  // moonlight from the lake on the inner edge
  vec2 q = (vU - .5) * vec2(2.2, 3.24); c += g * vec3(.30, .50, 1.) * uDawn * .35 * smoothstep(1.5, .5, length(q));
  o = vec4(c, 0.);
}`;

const CLOTH_VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec2 uv; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP, vN; out vec2 vU;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * p; }`;
const CLOTH = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU; out vec4 o; uniform vec3 uEye; uniform vec2 uFrame; uniform float uLamp; ${NOISE}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), L = vec3(0., uFrame.y + .55, .95) - vP; float d = length(L); L /= d;
  float nl = dot(N, L); float two = nl > 0. ? nl : -nl * .45; if (dot(N, V) < 0.) N = -N;
  float nv = max(dot(N, V), 0.), E = uLamp * 1.5 / (.40 + d * d * .32);
  float cone = smoothstep(.0, .75, dot(-L, normalize(vec3(0., -1., -.42))));
  vec3 silk = vec3(.62, .56, .47) * (.95 + .1 * noise(vU * vec2(300., 14.)));
  vec3 H = normalize(L + V); float hh = max(dot(N, H), 0.);
  vec3 c = silk * vec3(1., .78, .52) * E * (two * 1.05 + .10) * (.25 + .75 * cone);
  c += vec3(1., .86, .66) * E * (pow(hh, 22.) * .30 + pow(1. - nv, 3.) * .16) * cone;
  o = vec4(c, 0.);
}`;

const NX = 26, NY = 36;
/** a cloth of 26 by 36 points that hangs, falls and folds */
class Cloth {
  readonly mesh: Mesh;
  private p = new Float32Array(NX * NY * 3); private q = new Float32Array(NX * NY * 3); private calm = new Float32Array(NX * NY * 3);
  private n = new Float32Array(NX * NY * 3); private s = new Float32Array(NX * NY * 3); private s2 = new Float32Array(NX * NY * 3);
  private pin = new Float32Array(NX);
  private links: number[] = []; private len: number[] = [];
  private g = new BufferGeometry();
  private rest = 0;
  hand: { i: number; to: Vector3 } | null = null;
  constructor(mat: RawShaderMaterial, top: number, W: number, H: number) {
    const { p, g } = this, u = new Float32Array(NX * NY * 2), f: number[] = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = (i / (NX - 1) - 0.5) * W;
      p[k * 3] = x * 0.90; p[k * 3 + 1] = top - (j / (NY - 1)) * H; p[k * 3 + 2] = 0.24 + Math.sin(i * 1.55 + 0.4) * 0.05 + (j === 0 ? -0.07 : 0);
      u[k * 2] = i / (NX - 1); u[k * 2 + 1] = 1 - j / (NY - 1);
      if (i < NX - 1 && j < NY - 1) f.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1);
    }
    const dx = W / (NX - 1), dy = H / (NY - 1), add = (a: number, b: number, l: number) => { this.links.push(a, b); this.len.push(l); };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      if (i < NX - 1) add(k, k + 1, dx);
      if (j < NY - 1) add(k, k + NX, dy);
      if (i < NX - 1 && j < NY - 1) { add(k, k + NX + 1, Math.hypot(dx, dy)); add(k + 1, k + NX, Math.hypot(dx, dy)); }
      if (i < NX - 2) add(k, k + 2, dx * 2 * 0.97);
      if (j < NY - 2) add(k, k + NX * 2, dy * 2 * 0.985);
    }
    this.q.set(p); this.pin.fill(1);
    g.setAttribute("position", new BufferAttribute(this.s, 3)); g.setAttribute("normal", new BufferAttribute(this.n, 3)); g.setAttribute("uv", new BufferAttribute(u, 2)); g.setIndex(f);
    this.mesh = new Mesh(g, mat); this.mesh.frustumCulled = false;
    for (let i = 0; i < 150; i++) this.step(1 / 60);
    this.calm.set(p); this.shape();
  }
  /** how the cloth hung at the beginning */
  reset() { if (!this.rest) return; this.p.set(this.calm); this.q.set(this.calm); this.pin.fill(1); this.rest = 0; this.hand = null; this.away = null; this.mesh.visible = true; this.shape(); }
  /** the cloth is pulled away: first the pins on one side, then everything follows the hand. s: seconds since then */
  pull(s: number) {
    for (let i = 0; i < NX; i++) if (i / NX < s / 0.30) this.pin[NX - 1 - i] = 0;
    if (!this.away) { const i = this.hand?.i ?? NX * 23 - 3; this.away = { i, from: new Vector3(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]) }; this.rest = 1; }
    const e = Math.min(1, s / 1.15), k = e * e * (3 - 2 * e), { i, from } = this.away;
    this.hand = { i, to: new Vector3(from.x + (5.4 - from.x) * k, from.y + Math.sin(k * 3.1) * 0.5 - 0.5 * k, from.z + Math.sin(k * 1.6) * 1.9) };
    this.mesh.visible = s < 1.75;
  }
  private away: { i: number; from: Vector3 } | null = null;
  /** the point nearest to her finger */
  grab(at: Vector3) { let best = 1e9, i = 0; for (let k = 0; k < NX * NY; k++) { const d = (this.p[k * 3] - at.x) ** 2 + (this.p[k * 3 + 1] - at.y) ** 2; if (d < best) { best = d; i = k; } } this.hand = best < 0.5 ? { i, to: at.clone() } : null; this.rest ||= 0.5; return !!this.hand; }
  step(dt: number) {
    const { p, q, links, len, pin } = this, n = NX * NY, g = -9.8 * dt * dt * 0.75, keep = 0.985;
    for (let k = 0; k < n; k++) {
      if (k < NX && pin[k]) continue;
      for (let a = 0; a < 3; a++) { const i = k * 3 + a, v = (p[i] - q[i]) * keep; q[i] = p[i]; p[i] += v; }
      p[k * 3 + 1] += g; p[k * 3 + 2] += 0.00006 * Math.sin(k * 3.7 + this.rest);
    }
    for (let it = 0; it < 9; it++) {
      if (this.hand) { const i = this.hand.i * 3, t = this.hand.to; p[i] += (t.x - p[i]) * 0.5; p[i + 1] += (t.y - p[i + 1]) * 0.5; p[i + 2] += (t.z - p[i + 2]) * 0.5; }
      for (let l = 0; l < len.length; l++) {
        const a = links[l * 2], b = links[l * 2 + 1], i = a * 3, j = b * 3;
        const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const wa = a < NX && pin[a] ? 0 : 1, wb = b < NX && pin[b] ? 0 : 1, w = wa + wb; if (!w) continue;
        const k = ((d - len[l]) / d / w) * (l % 6 > 3 ? 0.6 : 1);
        p[i] += x * k * wa; p[i + 1] += y * k * wa; p[i + 2] += z * k * wa; p[j] -= x * k * wb; p[j + 1] -= y * k * wb; p[j + 2] -= z * k * wb;
      }
      for (let k = 0; k < n; k++) {
        if (k < NX && pin[k]) continue;
        const i = k * 3, x = Math.abs(p[i]), y = Math.abs(p[i + 1] - FRAME.y);
        // the frame stands out from the wall, and there is a floor
        const over = x < FRAME.w * 0.49 && y < FRAME.h * 0.46, hole = x < HOLE.w / 2 && Math.abs(p[i + 1] - HOLE.y) < HOLE.h / 2;
        const z = over ? (hole ? 0.07 : 0.165) : 0.02;
        if (p[i + 2] < z) { p[i + 2] = z; if (!this.rest) q[i + 1] += (p[i + 1] - q[i + 1]) * 0.6; }
        if (p[i + 1] < 0.012) { p[i + 1] = 0.012; q[i] += (p[i] - q[i]) * 0.7; q[i + 2] += (p[i + 2] - q[i + 2]) * 0.7; }
      }
    }
  }
  move(dt: number) { if (!this.rest) return; const n = Math.min(4, Math.max(1, Math.round(dt * 60))); for (let i = 0; i < n; i++) this.step(1 / 60); this.shape(); }
  private shape() {
    // what we see is a little smoother than what is calculated
    let a = this.p, b = this.s2;
    for (let r = 0; r < 3; r++) {
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const k = j * NX + i, l = i ? k - 1 : k, r_ = i < NX - 1 ? k + 1 : k, u = j ? k - NX : k, d = j < NY - 1 ? k + NX : k;
        for (let c = 0; c < 3; c++) b[k * 3 + c] = a[k * 3 + c] * 0.4 + (a[l * 3 + c] + a[r_ * 3 + c] + a[u * 3 + c] + a[d * 3 + c]) * 0.15;
      }
      const t = a === this.p ? this.s : a; a = b; b = t;
    }
    if (a !== this.s) this.s.set(a);
    const p = this.s, n = this.n; n.fill(0);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, l = (i ? k - 1 : k) * 3, r = (i < NX - 1 ? k + 1 : k) * 3, u = (j ? k - NX : k) * 3, d = (j < NY - 1 ? k + NX : k) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = Math.hypot(x, y, z) || 1;
      n[k * 3] = x / m; n[k * 3 + 1] = y / m; n[k * 3 + 2] = z / m;
    }
    this.g.getAttribute("position").needsUpdate = true; this.g.getAttribute("normal").needsUpdate = true;
  }
}

export class Empty {
  readonly group = new Group();
  readonly lamp = { value: 0 };
  readonly dawn = { value: 0 };
  cloth!: Cloth;
  constructor(private stage: Stage) { this.group.visible = false; stage.scene.add(this.group); }

  async load() {
    const [silk, dado, marble, frame, high] = await Promise.all([tex("/art/silk.webp", { wrap: "mirror", sharp: 4 }), tex("/art/dado.webp", { sharp: 4 }), tex("/art/marble.webp", { wrap: "mirror" }), tex("/art/frame.webp", { sharp: 4 }), tex("/art/frame-h.webp", { color: false, mips: false })]);
    const all = { uEye: this.stage.eye, uTime: this.stage.time, uLamp: this.lamp, uDawn: this.dawn, uFrame: { value: [FRAME.y, FRAME.y + FRAME.h / 2] } };
    const mat = (vs: string, fs: string, own = {}) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vs, fragmentShader: fs, side: DoubleSide, uniforms: { ...all, ...own } });
    const w = new PlaneGeometry(26, 9); w.translate(0, 4.5, 0);
    const wall = new Mesh(w, mat(PLAIN_VS, WALL, { tSilk: { value: silk }, tDado: { value: dado }, tMarble: { value: marble }, uHole: { value: [HOLE.x, HOLE.y, HOLE.w / 2, HOLE.h / 2] } }));
    const fr = new Mesh(new PlaneGeometry(FRAME.w, FRAME.h, 112, 165), mat(FRAME_VS, GOLD, { tFrame: { value: frame }, tHigh: { value: high } }));
    fr.position.y = FRAME.y;
    // four boards close the opening between the frame and the wall
    const b = new BufferGeometry(), p: number[] = [], [x0, x1, y0, y1] = [HOLE.x - HOLE.w / 2, HOLE.x + HOLE.w / 2, HOLE.y - HOLE.h / 2, HOLE.y + HOLE.h / 2];
    for (const [a, c, d, e] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) p.push(a, c, 0.09, d, e, 0.09, d, e, -0.10, a, c, 0.09, d, e, -0.10, a, c, -0.10);
    b.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    const board = new Mesh(b, mat(PLAIN_VS, `${HEAD} in vec3 vP; out vec4 o; uniform float uLamp, uDawn; void main() { o = vec4(vec3(.30, .17, .05) * uLamp * .30 * smoothstep(-.1, .09, vP.z) + vec3(.10, .055, .018) * uDawn * (.25 + .75 * smoothstep(-.1, .09, vP.z)), 0.); }`));
    // the brass lamp on its arm
    const l = new BufferGeometry(), lp: number[] = [], top = FRAME.y + FRAME.h / 2 + 0.16;
    const bar = (ax: number, bx: number, ay: number, by: number, az: number, bz: number) => { for (const [x, y, z] of [[ax, ay, bz], [bx, ay, bz], [bx, by, bz], [ax, ay, bz], [bx, by, bz], [ax, by, bz], [ax, ay, az], [bx, ay, bz], [ax, ay, bz], [ax, ay, az], [bx, ay, az], [bx, ay, bz], [ax, by, az], [ax, by, bz], [bx, by, bz], [ax, by, az], [bx, by, bz], [bx, by, az]]) lp.push(x, y, z); };
    bar(-0.62, 0.62, top + 0.10, top + 0.155, 0.36, 0.42); bar(-0.012, 0.012, top + 0.12, top + 0.145, 0, 0.38); bar(-0.05, 0.05, top + 0.07, top + 0.19, 0, 0.02);
    l.setAttribute("position", new BufferAttribute(new Float32Array(lp), 3));
    const brass = new Mesh(l, mat(PLAIN_VS, `${HEAD} in vec3 vP; out vec4 o; uniform float uLamp; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float under = smoothstep(.5, .9, abs(n.y)) * step(vP.y, ${(top + 0.12).toFixed(3)}) * step(.33, vP.z); o = vec4(vec3(1., .62, .24) * (.012 + .05 * uLamp) * (1. + .6 * n.z) + vec3(1., .80, .5) * under * uLamp * 5., 0.); }`));
    this.cloth = new Cloth(mat(CLOTH_VS, CLOTH), FRAME.y + FRAME.h / 2 + 0.03, FRAME.w * 1.24, FRAME.h * 1.02);
    this.group.add(wall, fr, board, brass, this.cloth.mesh);
    for (const m of this.group.children) m.frustumCulled = false;
  }
}
