import { AddEquation, BufferAttribute, BufferGeometry, CustomBlending, GLSL3, Mesh, OneFactor, RawShaderMaterial, Sphere, Vector3, Vector4, ZeroFactor } from "three";
import { HEAD, NOISE } from "../engine/glsl";
/* The flame of a candle: always turned to her, blue at the wick, and never quite still. */
const VS = /* glsl */ `${HEAD}
in vec2 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt; uniform float uSize; out vec2 vP; void main() { vP = position; vec4 v = viewMatrix * vec4(uAt + vec3(0., (position.y + .82) * .075 * uSize, 0.), 1.); v.x += position.x * .055 * uSize; gl_Position = projectionMatrix * v; }`;
const FS = /* glsl */ `${HEAD}
in vec2 vP; out vec4 o; uniform float uTime, uBlow; ${NOISE}
void main() {
  float h = vP.y * .5 + .5; vec2 p = vP; p.x += (noise(vec2(uTime * 2.1, h * 1.8 - uTime * 2.6)) - .5) * (.42 + 1.5 * uBlow) * h * h + uBlow * .34 * h * h * sin(uTime * 9.); float w = .30 * pow(max(sin(3.14159 * pow(clamp(h * 1.12, 0., 1.), .62)), 0.), 1.25) + .002, d = abs(p.x) / w, body = smoothstep(1.05, .25, d) * smoothstep(0., .08, h) * smoothstep(.96, .80, h);
  vec3 c = mix(vec3(1., .36, .06), vec3(1., .80, .42), smoothstep(1., .1, d)) * body * mix(3., 11., smoothstep(.12, .5, h)); c += vec3(.10, .22, 1.) * .9 * smoothstep(1.2, .2, d) * smoothstep(0., .05, h) * smoothstep(.22, .06, h); float g = length(vP * vec2(1., .75) - vec2(0., -.1)); c += vec3(1., .44, .13) * .16 * exp(-g * g * 5.5) * smoothstep(1., .7, length(vP)); o = vec4(c, 0.);
}`;
export class Flame {
  readonly mesh: Mesh; private u; private size: number;
  constructor(_: { value: Vector4 }, readonly at: [number, number, number], size = 1) { this.size = size; const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1e4); this.u = { uAt: { value: new Vector3(...at) }, uSize: { value: size }, uTime: { value: 0 }, uBlow: { value: 0 } }; this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 40; }
  /** blow: somebody moves her hand close by */
  update(t: number, blow = 0) { this.u.uTime.value = t; this.u.uBlow.value = blow; this.u.uSize.value = this.size * (1 + .42 * blow); }
}
