import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, Mesh, RawShaderMaterial } from "three";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";

/* A heavy velvet curtain in two halves. The top is pulled first, the hem follows. The left half hangs in
   front of the right one by a hand, with its golden edge on top. */
const VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform float uOpen, uTime, uZ, uGust;
out vec3 vP, vN; out vec2 vU; out float vFold, vEdge; flat out float vSide;
float so(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
vec3 cloth(float u, float v, float s) {
  float lag = 1. - v, o = so(0., 1., uOpen * 1.45 - lag * lag * .45);
  float w = 3.52 * (1. - .60 * o), n = 9.5;
  float a = mix(.105, .17, o) * (.55 + .45 * lag) * (1. - .72 * smoothstep(.86, .97, u)), ph = u * n * 6.2831853;
  float z = sin(ph + sin(v * 3. + s) * .5) * a + sin(ph * 2.03 + 1.7 + v * 2.) * a * .28;
  z += sin(uTime * .8 + u * 5. + s * 2.) * .022 * lag * lag + uGust * lag * lag * sin(u * 3.1) * .55;
  z += s * .055 * smoothstep(.80, .93, u);                                      // the left one lies on top
  float x = 3.46 + s * .06 - u * w + sin(ph * 1.01 + .8) * a * .16 * (1. - smoothstep(.93, 1., u));
  x -= sin(3.14159 * clamp(uOpen * 1.2 - .1, 0., 1.)) * lag * lag * .30 * u * o;   // the hem swings behind
  return vec3(-s * x, v * 7.2 + .015 + .02 * sin(ph) * lag, uZ + z);
}
void main() {
  float u = position.x, v = position.y, s = position.z;
  vec3 p = cloth(u, v, s), a = cloth(u + .002, v, s) - p, b = cloth(u, v + .01, s) - p;
  vP = p; vN = normalize(cross(a, b)) * s; vU = vec2(u, v * 7.2); vFold = p.z - uZ - s * .055 * smoothstep(.80, .93, u);
  vSide = s; vEdge = cloth(1., v, 1.).x;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const FS = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU; in float vFold, vEdge; flat in float vSide; out vec4 o; uniform vec3 uEye; uniform float uLit, uMoon, uBehind, uTime, uShown; ${NOISE}
float heart(vec2 p) { p.x = abs(p.x); p.y += .55; if (p.y + p.x > 1.) return sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - .3535; vec2 a = p - vec2(0., 1.), b = p - .5 * max(p.x + p.y, 0.); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
void main() {
  if (uShown < .5) discard;
  float hem = vU.y;
  if (hem < .10 && noise(vec2(vU.x * 420., 3.)) < .36 + .5 * smoothstep(.06, .0, hem)) discard;    // the fringe
  vec3 N = normalize(vN), V = normalize(uEye - vP); if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 L = normalize(vec3(0., 5.2, -53.) - vP); float nl = max(dot(N, L), 0.), low = max(dot(N, normalize(vec3(-vP.x * .3, .4, 1.))), 0.);
  float deep = pow(smoothstep(-.17, .14, vFold), 1.5);                        // folds keep the light out
  vec3 red = vec3(.155, .0035, .016) * (.9 + .2 * noise(vU * vec2(90., 60.)));
  vec3 E = vec3(1., .72, .44) * (nl * 1.0 + low * .55) * uLit * deep * mix(.55, 1.15, smoothstep(0., 5., vP.y));
  vec3 c = red * (E + vec3(.10, .14, .24) * uMoon * .30 * low * deep);
  // velvet is brightest where we look along it
  c += vec3(.40, .012, .042) * pow(1. - nv, 2.6) * (uLit * .40 + .02 * uMoon) * deep;
  // golden borders: a line of small hearts at the hem and along the edges in the middle
  float ux = (1. - vU.x) * 3.52 - (vSide < 0. ? .12 : 0.), band = 0.; vec2 h = vec2(9.);
  if (hem > .12 && hem < .46) { float q = vU.x * 3.52 / .27; h = vec2((fract(q) - .5) * .27, hem - .29) / .15; band = max(smoothstep(.016, .010, abs(hem - .14)), smoothstep(.016, .010, abs(hem - .44))); }
  else if (ux > 0. && ux < .30) { h = vec2(ux - .15, (fract(hem / .27) - .5) * .27) / .13; band = max(smoothstep(.014, .009, abs(ux - .025)), smoothstep(.014, .009, abs(ux - .275))); }
  band = max(band, smoothstep(.05, -.05, heart(h))); if (hem < .10) band = 1.;
  float thread = .65 + .35 * sin(vU.x * 2600. + hem * 900.);
  vec3 gold = vec3(1., .60, .19) * (E * .55 + pow(max(dot(reflect(-V, N), L), 0.), 10.) * .8 * uLit + pow(1. - nv, 3.) * .3 * uLit + .015 * uMoon) * thread;
  c = mix(c, gold, band * .92);
  if (vSide < 0.) c *= 1. - .72 * exp(-max(vP.x - vEdge, 0.) * 16.);           // the shadow of the half in front
  // warm light from the room behind comes through the cloth and round its edge
  c += vec3(1., .20, .04) * uBehind * (.007 + .16 * exp(-max(ux, 0.) * 5.)) * (1. - deep * .6);
  o = vec4(c, 0.);
}`;

export class Curtain {
  readonly mesh: Mesh;
  readonly u = { uOpen: { value: 0 }, uLit: { value: 0 }, uBehind: { value: 0 }, uGust: { value: 0 }, uShown: { value: 1 } };
  constructor(stage: Stage, moon: { value: number }, z: number) {
    const nx = 150, ny = 26, p: number[] = [], ix: number[] = [];
    for (const s of [1, -1]) {
      const at = p.length / 3;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(i / nx, (j / ny) ** 1.35, s);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at + j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, side: DoubleSide, uniforms: { ...this.u, uEye: stage.eye, uTime: stage.time, uMoon: moon, uZ: { value: z } } }));
    this.mesh.frustumCulled = false;
    stage.scene.add(this.mesh);
  }
}
