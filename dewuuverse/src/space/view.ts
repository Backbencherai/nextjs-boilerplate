import { AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, GLSL3, Matrix3, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, SrcAlphaFactor, Vector2, Vector3, Vector4, ZeroFactor, type PerspectiveCamera, type Texture, type WebGLRenderTarget } from "three";
import { HEAD, NOISE } from "../engine/glsl";
import { Screen, pass } from "../engine/post";
import type { Stage } from "../engine/stage";

export type Uniforms = Record<string, { value: unknown }>;
export type Blend = "none" | "add" | "gas" | "over";

const VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 projectionMatrix, viewMatrix; uniform float uDeep; out vec2 vUv; out vec3 vRay;
void main() {
  vUv = position.xy * .5 + .5;
  vec3 r = vec3((position.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (position.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.);
  vRay = transpose(mat3(viewMatrix)) * r;
  gl_Position = vec4(position.xy, uDeep, 1.);
}`;

const TRI = new BufferGeometry();
TRI.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

export function blending(m: RawShaderMaterial, b: Blend) {
  if (b === "none") m.blending = NoBlending;
  else if (b === "over") { m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneMinusSrcAlphaFactor; m.blendSrcAlpha = OneFactor; m.blendDstAlpha = OneMinusSrcAlphaFactor; m.transparent = true; }
  else if (b === "add") { m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = OneFactor; m.blendSrcAlpha = ZeroFactor; m.blendDstAlpha = OneFactor; m.transparent = true; }
  else { m.blending = CustomBlending; m.blendSrc = OneFactor; m.blendDst = SrcAlphaFactor; m.blendSrcAlpha = ZeroFactor; m.blendDstAlpha = OneFactor; m.transparent = true; }
  return m;
}

/** a picture that covers everything the eye sees; the shader gets the direction of every pixel in vRay */
export function cover(fragment: string, uniforms: Uniforms, order = -10, blend: Blend = "none") {
  const m = blending(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: `${HEAD}in vec2 vUv; in vec3 vRay; out vec4 o; uniform vec3 cameraPosition;\n${NOISE}${fragment}`, uniforms: { uDeep: { value: 0 }, ...uniforms }, depthTest: false, depthWrite: false }), blend);
  const mesh = new Mesh(TRI, m); mesh.frustumCulled = false; mesh.renderOrder = order; return mesh as Mesh<BufferGeometry, RawShaderMaterial>;
}

/** a material for real things in space */
export function solid(vs: string, fs: string, uniforms: Uniforms, o: { blend?: Blend; depthWrite?: boolean; depthTest?: boolean; side?: 0 | 1 | 2 } = {}) {
  const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `${HEAD}uniform mat4 projectionMatrix, viewMatrix, modelMatrix; uniform vec3 cameraPosition;\n${vs}`, fragmentShader: `${HEAD}out vec4 o; uniform vec3 cameraPosition;\n${NOISE}${fs}`, uniforms, depthTest: o.depthTest ?? true, depthWrite: o.depthWrite ?? !o.blend, side: o.side ?? 0 });
  return blending(m, o.blend ?? "none");
}
export { AdditiveBlending };

/* Gas that one can fly through. It is worked out at a third of the size (nobody sees the difference, it is gas)
   and then laid over the picture: how much it shines, and how much of what is behind it comes through. */
export class Gas {
  readonly u: Uniforms;
  readonly mesh: Mesh<BufferGeometry, RawShaderMaterial>;
  private mat: RawShaderMaterial; private rt: WebGLRenderTarget | null = null; private screen = new Screen(); private frame = 0;
  constructor(private stage: Stage, noise: Texture, fragment: string, uniforms: Uniforms, private size = 1 / 3, order = 5) {
    this.u = { uN: { value: noise }, uCam: { value: new Vector3() }, uRot: { value: new Matrix3() }, uProj: { value: new Vector4() }, uFrame: { value: 0 }, uT: stage.time, ...uniforms };
    this.mat = pass(`in vec2 vUv; out vec4 o; uniform sampler3D uN; uniform vec3 uCam; uniform mat3 uRot; uniform vec4 uProj; uniform float uFrame, uT;\n${NOISE}
vec3 ray() { return normalize(uRot * vec3((vUv * 2. - 1. + uProj.zw) * uProj.xy, -1.)); }
float jitter() { return ign(gl_FragCoord.xy + uFrame * 5.588238); }\n${fragment}`, this.u);
    this.mesh = cover(`uniform sampler2D t; uniform vec2 px; void main() {
      vec2 a = px * .8; o = texture(t, vUv) * .20 + (texture(t, vUv + a) + texture(t, vUv - a) + texture(t, vUv + vec2(a.x, -a.y)) + texture(t, vUv + vec2(-a.x, a.y))) * .10
      + (texture(t, vUv + vec2(px.x * 1.2, 0.)) + texture(t, vUv - vec2(px.x * 1.2, 0.)) + texture(t, vUv + vec2(0., px.y * 1.2)) + texture(t, vUv - vec2(0., px.y * 1.2))) * .10; }`, { t: { value: null }, px: { value: new Vector2() } }, order, "gas");
    stage.sized.push(() => { this.rt?.dispose(); this.rt = null; });
  }
  run(c: PerspectiveCamera) {
    const s = this.stage; this.rt ??= s.target(s.width * this.size, s.height * this.size, { through: true });
    const u = this.u, e = c.projectionMatrix.elements; (u.uCam.value as Vector3).copy(c.position); (u.uRot.value as Matrix3).setFromMatrix4(c.matrixWorld); (u.uProj.value as Vector4).set(1 / e[0], 1 / e[5], e[8], e[9]);
    u.uFrame.value = this.frame = (this.frame + 1) % 32;
    this.screen.draw(s.gl, this.mat, this.rt);
    const m = this.mesh.material.uniforms; m.t.value = this.rt.texture; (m.px.value as Vector2).set(1 / this.rt.width, 1 / this.rt.height);
  }
  /** builds its program before it is needed */
  warm() { return this.screen.warm(this.stage.gl, this.mat); }
  dispose() { this.rt?.dispose(); this.mat.dispose(); this.mesh.material.dispose(); }
}

/** the angle of one pixel, for stars that are always exactly one dot */
export const pixel = (s: Stage, fov: number) => (2 * Math.tan((fov * Math.PI) / 360)) / s.height;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** the short way round from one angle to another */
export const turn = (a: number, b: number) => { const d = (b - a) % 6.283185307; return d > Math.PI ? d - 6.283185307 : d < -Math.PI ? d + 6.283185307 : d; };
/** 0 before a, 1 after b, soft in between */
export const ease = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
/** comes at a, is full from b to c, is gone at d */
export const span = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d));

/** one place of the eye: what it looks at, from which side, how far away */
export type Pose = { to: Vector3; yaw: number; pitch: number; dist: number; fov: number; roll: number; sx: number; sy: number };
export type Key = [time: number, to: [number, number, number], yaw: number, pitch: number, dist: number, more?: { fov?: number; roll?: number; sx?: number; sy?: number }];
/** a flight through many places without a corner. Distances are followed by their size, so that coming close feels even. */
export function flight(keys: Key[], fov = 50) {
  const v = keys.map(([, to, yaw, pitch, dist, m]) => [...to, yaw, pitch, Math.log(dist), m?.fov ?? fov, m?.roll ?? 0, m?.sx ?? 0, m?.sy ?? 0]), T = keys.map((k) => k[0]), n = v.length;
  const slope = v.map((_, i) => v[0].map((_, j) => { if (!i || i === n - 1) return 0; const a = (v[i][j] - v[i - 1][j]) / (T[i] - T[i - 1]), b = (v[i + 1][j] - v[i][j]) / (T[i + 1] - T[i]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }));
  return (t: number, p: Pose) => {
    let i = 0; while (i < n - 2 && t > T[i + 1]) i++; const d = T[i + 1] - T[i], x = clamp((t - T[i]) / d), x2 = x * x, x3 = x2 * x, a = v[i], b = v[i + 1], q = a.map((_, j) => (2 * x3 - 3 * x2 + 1) * a[j] + (x3 - 2 * x2 + x) * d * slope[i][j] + (3 * x2 - 2 * x3) * b[j] + (x3 - x2) * d * slope[i + 1][j]);
    p.to.set(q[0], q[1], q[2]); p.yaw = q[3]; p.pitch = q[4]; p.dist = Math.exp(q[5]); p.fov = q[6]; p.roll = q[7]; p.sx = q[8]; p.sy = q[9]; return p;
  };
}
export const pose = (): Pose => ({ to: new Vector3(), yaw: 0, pitch: 0, dist: 1, fov: 50, roll: 0, sx: 0, sy: 0 });
const EYE = new Vector3();
export function look(s: Stage, c: PerspectiveCamera, p: Pose) { EYE.set(Math.cos(p.pitch) * Math.cos(p.yaw), Math.sin(p.pitch), Math.cos(p.pitch) * Math.sin(p.yaw)).multiplyScalar(p.dist).add(p.to); s.shoot(c, { at: EYE, to: p.to, fov: p.fov, roll: p.roll, shiftX: p.sx, shiftY: p.sy }); }
