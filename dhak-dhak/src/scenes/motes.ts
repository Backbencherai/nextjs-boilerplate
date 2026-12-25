import { AddEquation, CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, OneFactor, RawShaderMaterial, Sphere, Vector3, Vector4, ZeroFactor } from "three";
import { HEAD } from "../engine/glsl";
import { dice } from "../shape/kit";

/* Dust in the light, and gold dust when it bursts. A point that is out of focus is a disc, just as the lens would draw it. */
const VS = /* glsl */ `${HEAD}
in vec2 position; in vec4 aA; in vec4 aB; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uLens; uniform vec3 uMid, uBox; uniform vec4 uClear; uniform float uTime, uOut, uFlow, uSize, uPx, uDust, uSpark, uWide; out vec2 vP; out vec4 vC;
void main() {
  bool spark = aB.w > .5; vec3 p; float r, k;
  if (spark) { // flies out of the heart, and hangs in the air when time stands still
    vec3 d = normalize(aA.xyz - .5); float far = .5 + 4.6 * aA.w * aA.w; p = d * (.25 + far * uOut) + vec3(sin(uTime * .3 + aB.x * 6.3), cos(uTime * .23 + aB.y * 6.3), sin(uTime * .19 + aB.z * 6.3)) * .02 * uOut; p.y -= .16 * uOut * uOut * aB.y; r = (.0032 + .009 * aB.x * aB.x) * (.4 + .6 * uOut); float tw = sin(uTime * (.6 + 1.7 * aB.y) + aB.z * 40.); k = uSpark * (.30 + 2.4 * smoothstep(.80, 1., tw)) * smoothstep(0., .04, uOut);
  } else { p = uMid + (fract(aA.xyz + vec3(uTime * .006 * (aB.x - .5), uTime * (.004 + .008 * aB.y) + uFlow * .1, uTime * .006 * (aB.z - .5))) - .5) * uBox; p += vec3(sin(uTime * .21 + aB.x * 9.), cos(uTime * .17 + aB.y * 9.), sin(uTime * .13 + aB.z * 9.)) * .05; r = .0028 + .0046 * aA.w; k = uDust * (.25 + .75 * aB.x) * (.6 + .4 * sin(uTime * .7 + aB.y * 30.)); }
  vec4 v = viewMatrix * vec4(p, 1.); float dist = max(-v.z, .02), c = clamp(uLens.y * (1. - uLens.x / dist), -1., 1.), disc = abs(c) * uWide * dist / projectionMatrix[1][1] * 2., R = length(vec2(max(r, uPx * dist / projectionMatrix[1][1] * 1.3), disc));
  if (uClear.w > 0.) { vec3 c = (viewMatrix * vec4(uClear.xyz, 1.)).xyz; float L = length(c), s = dot(v.xyz, c) / L; if (s < L) { float w = uClear.w * s / L + R; k *= smoothstep(w * .92, w * 1.25, length(v.xyz - c * (s / L))); } } // nothing floats in front of a face
  k *= min(1., r * r / (R * R) * 14.) * smoothstep(.05, .35, dist); vP = position; vC = vec4(mix(vec3(1., .70, .36), vec3(1., .86, .66), aB.z), k); v.xy += position * R; gl_Position = k < .0004 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; vC.a *= mix(1., .8, smoothstep(0., .3, abs(c))); vP *= 1.; vC.rgb *= uSize;
}`;
const FS = /* glsl */ `${HEAD}
in vec2 vP; in vec4 vC; out vec4 o; void main() { float r = length(vP); if (r > 1.) discard; o = vec4(vC.rgb * vC.a * smoothstep(1., .72, r) * (.8 + .35 * smoothstep(.55, .95, r)), 0.); }`;
export class Motes {
  readonly mesh: Mesh; readonly u;
  constructor(lens: { value: Vector4 }, o: { dust: number; sparks?: number; box?: [number, number, number]; mid?: [number, number, number]; seed?: number }) {
    const n = o.dust + (o.sparks ?? 0), g = new InstancedBufferGeometry(), r = dice(o.seed ?? 3), A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { A[i] = r(); B[i] = r(); } for (let i = 0; i < n; i++) B[i * 4 + 3] = i < o.dust ? 0 : 1;
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aA", new InstancedBufferAttribute(A, 4)); g.setAttribute("aB", new InstancedBufferAttribute(B, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.u = { uLens: lens, uMid: { value: new Vector3(...(o.mid ?? [0, 0, 0])) }, uBox: { value: new Vector3(...(o.box ?? [9, 8, 9])) }, uTime: { value: 0 }, uOut: { value: 0 }, uFlow: { value: 0 }, uSize: { value: 1 }, uPx: { value: .002 }, uDust: { value: 1 }, uSpark: { value: 3 }, uWide: { value: .018 }, uClear: { value: new Vector4() } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthWrite: false, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 50;
  }
}
