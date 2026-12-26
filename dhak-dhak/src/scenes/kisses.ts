import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NoBlending, RawShaderMaterial, Sphere, Vector3, type IUniform, type Matrix4 } from "three";
import { HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import type { Way } from "../lib/pen";
import { PAPER, PRINT } from "../shape/desk";

/* Hearts of ink. She touches the letter, and a drop of the ruby ink becomes a small heart. They never cover a word or the photo:
   when something is written there, the heart looks for the nearest free place. */
const VS = /* glsl */ `${HEAD}
in vec3 position; in vec4 aAt; in vec2 aBorn; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uSun; uniform float uTime; out vec3 vP; out vec4 vS; out vec3 vE; out float vA;
void main() { float q = uTime - aBorn.x, k = clamp(q / .42, 0., 1.), g = k * k * (3. - 2. * k) * (1. + .22 * sin(3.14159 * k)), c = cos(aAt.z), s = sin(aAt.z); mat2 r = mat2(c, s, -s, c); vec2 p = r * position.xy * aAt.w * g; vec4 w = modelMatrix * vec4(aAt.xy + p, .0024, 1.); vP = w.xyz; vE = vec3(r * position.xy, position.z); vA = max(q, 0.); vS = uSun * w; gl_Position = q < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * w; }`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vE; in vec4 vS; in float vA; out vec4 o; uniform vec3 uEye, uN; uniform mat4 modelMatrix; ${NOISE}${LENS}${LIGHT}
void main() { float wet = exp(-vA * .55), rim = smoothstep(.55, 1., vE.z); vec3 v = normalize(uEye - vP), n = normalize(uN + mat3(modelMatrix) * vec3(vE.xy, 0.) * rim * mix(.10, .55, wet)); vec3 ink = mix(vec3(.105, .0016, .0070), vec3(.125, .0012, .0085), wet) * (.78 + .5 * noise(vP.xy * 260.)) * mix(1., .72, rim); vec3 c = ink * around(n) * 1.5 + ink * uKeyCol * shade(vS, 1.) * .40 + env(reflect(-v, n), .12) * (.010 + .085 * wet); o = vec4(c, blur(length(uEye - vP))); }`;
const CELL = .02, R = .034, W = Math.round(PAPER.w / CELL), H = Math.round(PAPER.h / CELL);
export class Kisses {
  readonly mesh: Mesh; private at: InstancedBufferAttribute; private born: InstancedBufferAttribute; private full = new Uint8Array(W * H); private n = 0; private g = new InstancedBufferGeometry(); static readonly MOST = 40;
  constructor(uniforms: Record<string, IUniform>, board: Matrix4, way: Way, photo: { x: number; y: number; a: number } | null) {
    const m = 44, P = [0, .05, 0], F: number[] = [], { g } = this; for (let i = 0; i < m; i++) { const t = (i / m) * Math.PI * 2; P.push((16 * Math.sin(t) ** 3) / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16, 1); F.push(0, ((i + 1) % m) + 1, i + 1); }
    g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(F); g.setAttribute("aAt", (this.at = new InstancedBufferAttribute(new Float32Array(Kisses.MOST * 4), 4))); g.setAttribute("aBorn", (this.born = new InstancedBufferAttribute(new Float32Array(Kisses.MOST * 2), 2))); this.at.setUsage(DynamicDrawUsage); this.born.setUsage(DynamicDrawUsage); g.instanceCount = 0; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms, blending: NoBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: 2 })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.matrix.copy(board);
    // where something stands already
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, y] = this.where(i, j); if (Math.abs(x) > PAPER.w / 2 - .045 || y < -PAPER.h / 2 + .04 || y > PAPER.h / 2 - .06) this.full[j * W + i] = 1; if (photo) { const c = Math.cos(photo.a), s = Math.sin(photo.a), u = (x - photo.x) * c + (y - photo.y) * s, v = -(x - photo.x) * s + (y - photo.y) * c; if (Math.abs(u) < PRINT.w / 2 + R && v < PRINT.h / 2 + R + .03 && v > -PRINT.h / 2 - R) this.full[j * W + i] = 1; } }
    way.p.forEach((p, i) => { if (!way.up[i]) this.fill(p[0], p[1], R); });
  }
  private where(i: number, j: number) { return [(i + .5) * CELL - PAPER.w / 2, (j + .5) * CELL - PAPER.h / 2]; }
  private fill(x: number, y: number, r: number) { const k = Math.ceil(r / CELL), i0 = Math.floor((x + PAPER.w / 2) / CELL), j0 = Math.floor((y + PAPER.h / 2) / CELL); for (let j = Math.max(0, j0 - k); j <= Math.min(H - 1, j0 + k); j++) for (let i = Math.max(0, i0 - k); i <= Math.min(W - 1, i0 + k); i++) { const [a, b] = this.where(i, j); if (Math.hypot(a - x, b - y) < r) this.full[j * W + i] = 1; } }
  /** one more, as close to this place as possible. False when there is no room */
  leave(x: number, y: number, t: number) {
    if (this.n >= Kisses.MOST) return false; let best = .42, X = 0, Y = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!this.full[j * W + i]) { const [a, b] = this.where(i, j), d = Math.hypot(a - x, b - y); if (d < best) { best = d; X = a; Y = b; } } if (best >= .42) return false; if (best < CELL) { X = x; Y = y; }
    const i = this.n++, size = .021 + Math.random() * .007; this.at.setXYZW(i, X, Y, (Math.random() - .5) * .7, size); this.born.setXY(i, t, 0); this.at.needsUpdate = this.born.needsUpdate = true; this.g.instanceCount = this.n; this.fill(X, Y, size + R * .85); return true;
  }
}
