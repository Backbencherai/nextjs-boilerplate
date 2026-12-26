import { AddEquation, BufferAttribute, CustomBlending, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Sphere, Vector3, ZeroFactor } from "three";
import { HEAD } from "../engine/glsl";

/* Sparks that fly where a line is cut into gold. */
const VS = /* glsl */ `${HEAD}
in vec2 position; in vec4 aP, aV; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uTime, uPx, uBig; out vec2 vP; out float vK;
void main() { float t = uTime - aP.w, life = .28 + .62 * aV.w, k = t / life; vec3 v = aV.xyz * exp(-t * 2.2) - vec3(0., 3.4 * t, 0.), p = aP.xyz + aV.xyz * (1. - exp(-t * 2.2)) / 2.2 - vec3(0., 1.7 * t * t, 0.); vec4 a = viewMatrix * modelMatrix * vec4(p, 1.), b = viewMatrix * modelMatrix * vec4(p + v * .022, 1.); vec2 d = b.xy - a.xy; float l = max(length(d), 1e-5); d /= l; float r = max(.0030 * uBig * (1. - .6 * k), uPx * -a.z / projectionMatrix[1][1]); a.xy += d * (position.x * (r + l * .5)) + vec2(-d.y, d.x) * position.y * r; vP = position; vK = (1. - k) * (1. - k) * 5.; gl_Position = t < 0. || k > 1. ? vec4(2., 2., 2., 1.) : projectionMatrix * a; }`;
const FS = /* glsl */ `${HEAD}
in vec2 vP; in float vK; out vec4 o; void main() { float r = length(vP); if (r > 1.) discard; o = vec4(mix(vec3(1., .30, .05), vec3(1., .72, .34), clamp(vK * .3, 0., 1.)) * vK * (1. - r * r), min(1., vK * 1.5) * smoothstep(1., .6, r)); }`; // where a spark is, the picture is sharp
export class Sparks {
  readonly mesh: Mesh; readonly u = { uTime: { value: 0 }, uPx: { value: .002 }, uBig: { value: 1 } }; private p: InstancedBufferAttribute; private v: InstancedBufferAttribute; private i = 0;
  /** big: how large the machine is from which they fly */
  constructor(private n = 90, private big = 1, /** hidden by what stands in front of them */ hide = true) {
    this.u.uBig.value = big;
    const g = new InstancedBufferGeometry(), dyn = (a: Float32Array) => { const q = new InstancedBufferAttribute(a, 4); q.setUsage(DynamicDrawUsage); return q; }; g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aP", (this.p = dyn(new Float32Array(n * 4).fill(-99)))); g.setAttribute("aV", (this.v = dyn(new Float32Array(n * 4)))); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthWrite: false, depthTest: hide, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 60; this.mesh.visible = false;
  }
  fly(x: number, y: number, z: number, t: number, n = 2) { for (let k = 0; k < n; k++) { const i = this.i++ % this.n, a = Math.random() * 6.283, s = (.25 + Math.random() * 1.1) * this.big; this.p.setXYZW(i, x, y, z, t + k * .004); this.v.setXYZW(i, Math.cos(a) * s, Math.sin(a) * s + .5 * this.big, (.3 + Math.random() * .9) * this.big, Math.random()); } this.p.needsUpdate = this.v.needsUpdate = true; }
}
