import { BufferAttribute, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, Mesh, RawShaderMaterial, Sphere, Vector2, Vector3 } from "three";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { GLOW } from "./dust";

const FLAME_VS = /* glsl */ `${HEAD}
in vec2 position; in vec4 at; in float k; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 uEye;
out vec2 vQ; out float vK, vS;
void main() {
  vec3 c = (modelMatrix * vec4(at.xyz, 1.)).xyz, to = uEye - c; vec3 r = normalize(vec3(to.z, 0., -to.x));
  vQ = position; vK = k; vS = at.x * 7.1 + at.z * 3.3;
  vec3 p = c + (r * position.x + vec3(0., position.y + .30, 0.)) * at.w * 1.5 + normalize(to) * .02;
  gl_Position = k <= .001 ? vec4(0., 0., -2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FLAME = /* glsl */ `${HEAD}
in vec2 vQ; in float vK, vS; out vec4 o; uniform float uTime; ${NOISE}
void main() {
  // from the wick (0) to the tip (1)
  vec2 q = vec2(vQ.x * 1.5, (vQ.y + .30) * 1.18); float y = q.y, t = uTime * 1.7 + vS;
  q.x += (noise(vec2(y * 2.2 - t * 2.6, vS)) - .5) * .20 * smoothstep(0., .9, y) + sin(t * 1.3) * .03 * y;
  float tall = .92 + .10 * noise(vec2(t * 2., vS)), u = clamp(y / tall, 0., 1.);
  float w = .20 * pow(sin(3.14159 * pow(u, .55)), .9) * (1. - .30 * u) + .012;
  float d = abs(q.x) / w, in1 = step(0., y) * step(y, tall);
  float body = in1 * smoothstep(1.05, .35, d), core = in1 * smoothstep(.75, .0, d) * smoothstep(.02, .30, u) * smoothstep(1., .62, u);
  vec3 c = vec3(1., .36, .06) * body * 1.6 + vec3(1., .80, .44) * core * 6.5;
  c += vec3(.10, .22, 1.) * in1 * smoothstep(1.1, .2, d) * smoothstep(.24, .02, u) * .55;
  // the air around it glows
  float r = length(vec2(vQ.x, vQ.y * .8)); c += vec3(1., .46, .14) * (.075 * exp(-r * r * 9.) + .035 * exp(-r * 3.4)) * smoothstep(1., .55, length(vQ));
  o = vec4(c * vK, 0.);
}`;

/** small flames that always turn towards us */
export class Flames {
  readonly mesh: Mesh;
  readonly k: Float32Array;
  private kAttr: InstancedBufferAttribute;
  constructor(stage: Stage, at: [number, number, number, number][]) {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("at", new InstancedBufferAttribute(new Float32Array(at.flat()), 4));
    this.k = new Float32Array(at.length);
    this.kAttr = new InstancedBufferAttribute(this.k, 1);
    g.setAttribute("k", this.kAttr);
    g.instanceCount = at.length; g.boundingSphere = new Sphere();
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FLAME_VS, fragmentShader: FLAME, uniforms: { uEye: stage.eye, uTime: stage.time }, side: DoubleSide, ...GLOW }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 12;
  }
  update() { this.kAttr.needsUpdate = true; }
}

const GOLD_VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec4 at; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP, vN, vR;
void main() { vR = position + at.xyz; vec4 w = modelMatrix * vec4(vR, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GOLD = /* glsl */ `${HEAD}
in vec3 vP, vN, vR; out vec4 o; uniform vec3 uEye, uFlame; uniform float uFlameK, uRing, uSky, uLight; ${NOISE}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP); if (dot(N, V) < 0.) N = -N;
  vec3 R = reflect(-V, N), g = vec3(1., .62, .22), L = uFlame - vR; float d = length(L); L /= d;
  float nv = max(dot(N, V), 0.), ang = atan(R.x, R.z);
  // the room in the metal: dark, with bands of light
  float band = smoothstep(.55, .95, noise(vec2(ang * 3., R.y * 4.))) + .5 * smoothstep(.2, .9, R.y);
  vec3 c = g * band * (.05 * uSky + .10 * uLight + .28 * uRing + .16 * uFlameK / (1. + d));
  c += g * uFlameK * (max(dot(N, L), 0.) * .30 + pow(max(dot(R, L), 0.), 40.) * 3.) / (.4 + d * d * 1.6);
  c += g * pow(1. - nv, 4.) * (.05 * uSky + .25 * uRing + .1 * uFlameK);
  o = vec4(c, 0.);
}`;

type Light = { flame: { value: Vector3 }; flameK: { value: number }; ring: { value: number }; sky: { value: number } };
/** golden things turned on a lathe: the stand of the big flame and the cups on the walls */
export function turned(stage: Stage, profile: [number, number][], at: [number, number, number][], room: Light) {
  const l = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 36), g = new InstancedBufferGeometry();
  g.setAttribute("position", l.getAttribute("position")); g.setAttribute("normal", l.getAttribute("normal")); g.setIndex(l.getIndex());
  g.setAttribute("at", new InstancedBufferAttribute(new Float32Array(at.flatMap((a) => [...a, 0])), 4)); g.instanceCount = at.length;
  const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: GOLD_VS, fragmentShader: GOLD, side: DoubleSide, uniforms: { uEye: stage.eye, uFlame: room.flame, uFlameK: room.flameK, uRing: room.ring, uSky: room.sky, uLight: { value: 0 } } }));
  m.frustumCulled = false;
  return m;
}

export const STAND: [number, number][] = [[0, 0], [0.17, 0], [0.175, 0.015], [0.16, 0.03], [0.10, 0.045], [0.055, 0.075], [0.035, 0.12], [0.05, 0.145], [0.055, 0.165], [0.04, 0.185], [0.018, 0.21], [0.014, 0.4], [0.016, 0.56], [0.034, 0.585], [0.040, 0.61], [0.034, 0.635], [0.016, 0.66], [0.013, 0.9], [0.015, 1.12], [0.032, 1.14], [0.036, 1.16], [0.026, 1.18], [0.018, 1.195], [0.05, 1.21], [0.095, 1.235], [0.118, 1.268], [0.122, 1.28], [0.114, 1.283], [0.09, 1.262], [0.05, 1.25], [0.01, 1.248], [0.006, 1.262], [0.004, 1.30], [0, 1.302]];
export const CUP: [number, number][] = [[0, -0.16], [0.012, -0.155], [0.016, -0.13], [0.008, -0.11], [0.02, -0.09], [0.05, -0.06], [0.072, -0.025], [0.078, 0], [0.072, 0.002], [0.045, -0.02], [0.006, -0.028], [0.004, 0.012], [0, 0.013]];
