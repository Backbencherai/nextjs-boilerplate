import { DoubleSide, GLSL3, Mesh, NoBlending, RawShaderMaterial, Vector3 } from "three";
import { now as enamel } from "../enamel";
import { HEAD, NOISE } from "../engine/glsl";
import { Screen } from "../engine/post";

/* What is behind everything: a dark room with one lamp far above, and a little red that comes from the heart itself. */
const VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; out vec3 vD;
void main() { vec4 q = vec4(position.xy, 1., 1.); vec4 v = inverse(projectionMatrix) * q; vD = transpose(mat3(viewMatrix)) * (v.xyz / v.w); gl_Position = vec4(position.xy, .99999, 1.); }`;
const FS = /* glsl */ `${HEAD}
in vec3 vD; out vec4 o; uniform vec3 uEye, uWarm, uDeep, uMid; uniform float uBeam, uGlow, uTime; ${NOISE}
void main() {
  vec3 d = normalize(vD), m = uMid - uEye; float along = max(dot(d, m), 0.), away = length(m - d * along);
  vec3 c = uDeep * (.35 + .65 * smoothstep(-1., .6, d.y)) + uWarm * uGlow * (exp(-away * away * .28) + .35 * exp(-away * .9));
  // the light from above is a cone one can see, because the air is never quite clean
  vec3 top = uMid + vec3(-1.1, 7.5, -.6), ax = normalize(uMid - vec3(0., 1.2, 0.) - top); float k = 0.;
  for (int i = 0; i < 6; i++) { float t = length(m) + (float(i) - 2.5) * .9; vec3 p = uEye + d * t, q = p - top; float h = dot(q, ax), r = length(q - ax * h), w = .10 + h * .175; k += h > 0. ? exp(-r * r / (w * w) * 1.8) * smoothstep(12., 1., h) * (.7 + .3 * noise(p.xy * 1.3 + vec2(uTime * .03, p.z))) : 0.; }
  c += vec3(1., .80, .60) * uBeam * k / 6.;
  o = vec4(c + (ign(gl_FragCoord.xy) - .5) * .0006, 1.);
}`;
export class Back {
  readonly mesh: Mesh; readonly u;
  constructor(eye: { value: Vector3 }) {
    this.u = { uEye: eye, uWarm: { value: new Vector3(...enamel.it.warm) }, uDeep: { value: new Vector3(...enamel.it.deep) }, uMid: { value: new Vector3() }, uBeam: { value: .035 }, uGlow: { value: .10 }, uTime: { value: 0 } };
    this.mesh = new Mesh(Screen.triangle(), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthWrite: false, depthTest: true, side: DoubleSide, blending: NoBlending })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
}
