import { BufferAttribute, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NoBlending, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, type Texture } from "three";
import { CURVE, HEAD, LENS, LIGHT, NOISE } from "../engine/glsl";
import type { Light } from "../engine/jewel";
import type { Rig } from "../engine/rig";
import { dice, TAU } from "../shape/kit";
import { KURTA, PAIRS, SKIRT, widthAt } from "../shape/dancers";

/* 1,260 little mirrors. They are sewn on the clothes of the dancers, then they fly up and become a wall, and every one of them
   turns over and shows its small piece of a photo. At the end they open and make a way to the door. */
export const COLS = 30, ROWS = 42, WALL = { w: 1.0, h: 1.4, x: 0, y: -.44, z: .52 };
const VS = /* glsl */ `${HEAD}
in vec3 position; in vec3 aN; in vec2 aU; in vec4 aHome; in vec4 aWall; in vec4 aR;
uniform highp sampler2D uRig; uniform mat4 viewMatrix, projectionMatrix, uSun; uniform vec4 uBoard; uniform vec3 uBoardAt; uniform float uFly, uTurn, uGate, uTime, uTile, uFinal; uniform vec4 uTap[3]; out vec3 vP, vN; out vec2 vU; out vec4 vS; flat out vec4 vW; flat out float vK; flat out vec3 vR;
mat3 spin(vec3 a, float t) { float c = cos(t), s = sin(t), q = 1. - c; return mat3(q * a.x * a.x + c, q * a.x * a.y + s * a.z, q * a.x * a.z - s * a.y, q * a.x * a.y - s * a.z, q * a.y * a.y + c, q * a.y * a.z + s * a.x, q * a.x * a.z + s * a.y, q * a.y * a.z - s * a.x, q * a.z * a.z + c); }
float soft(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
void main() {
  // at home: on a skirt, or as a glimmer in the air above the ring
  vec3 h, hx, hy, hz; float size = uTile;
  if (aHome.x >= 0.) {
    int g = int(aHome.x + .5); vec4 r0 = texelFetch(uRig, ivec2(0, g), 0), r1 = texelFetch(uRig, ivec2(1, g), 0), r2 = texelFetch(uRig, ivec2(2, g), 0); mat3 m = transpose(mat3(r0.xyz, r1.xyz, r2.xyz)); float a = aHome.y, c = cos(a), s = sin(a);
    vec3 p = vec3(c * aHome.z, aHome.w, s * aHome.z); hz = normalize(vec3(c, -aWall.w, s)); hx = vec3(-s, 0., c); hy = cross(hz, hx); h = m * p + vec3(r0.w, r1.w, r2.w); float k = length(m[0]); hx = m * hx / k; hy = m * hy / k; hz = m * hz / k; h += hz * .004; size *= .74;
  } else { float a = aHome.y + uTurn * (.9 + .5 * aR.x) + uTime * .05, r = .62 + .62 * aHome.z; h = vec3(cos(a) * r, -1.28 + 1.15 * aHome.w + .05 * sin(uTime * .7 + aR.y * 30.), sin(a) * r); mat3 q = spin(normalize(aR.xyz - .5), uTime * (.5 + aR.w) + uTurn * 5. * (aR.y - .3) + aR.z * 40.); hx = q[0]; hy = q[1]; hz = q[2]; size *= .62; }
  // in the wall
  vec3 w = uBoardAt + vec3(aWall.xy * uBoard.xy, 0.);
  // around the way out: a tunnel of mirrors
  float ga = aWall.x * 6.2832 + aWall.y * 2.2 + uTime * .06, gz = mix(.6, -3.9, fract(aWall.y + .5)); vec3 gp = vec3(sin(ga) * 1.02, -.02 + cos(ga) * 1.02, gz), gn = -vec3(sin(ga), cos(ga), 0.);
  float away = length(aWall.xy * vec2(1., 1.3)), f = soft((uFly * 1.55 - .55 * (.55 * aR.x + .45 * (aWall.y + .5)))), t = soft(uGate * 1.6 - .6 * away * 1.2);
  vec3 mid = vec3(cos(aHome.y * 1. + uTurn + 2.2) * (1.0 + .3 * aR.z), .15 + .95 * aR.y, sin(aHome.y + uTurn + 2.2) * .8 + .35), p = mix(mix(h, mid, f), mix(mid, w, f), f);
  mat3 roll = spin(normalize(aR.zxy - .5), (1. - f) * f * 16. * (aR.w + .4)); vec3 nx = normalize(mix(hx, vec3(1., 0., 0.), f)), nz = normalize(mix(hz, vec3(0., 0., 1.), f) + 1e-4), ny = normalize(cross(nz, nx)); nx = cross(ny, nz); mat3 b = roll * mat3(nx, ny, nz);
  if (t > 0.) { vec3 tx = vec3(cos(ga), -sin(ga), 0.), ty = vec3(0., 0., -1.); vec3 gm = mix(w, gp, .5) * vec3(1.5, 1.5, 1.) + vec3(0., 0., .5); p = mix(mix(p, gm, t), mix(gm, gp, t), t); mat3 q = spin(vec3(.3, .9, .2), t * (1. - t) * 14. * (aR.x + .3)); b = q * mat3(normalize(mix(b[0], tx, t)), normalize(mix(b[1], ty, t)), normalize(mix(b[2], gn, t) + 1e-4)); }
  // touched: rings run through the wall, and every mirror nods when one passes
  vec2 nod = vec2(0.); float up = 0.; for (int i = 0; i < 3; i++) { float q = uTime - uTap[i].z; if (q < 0. || q > 4.) continue; vec2 e = aWall.xy * uBoard.xy - uTap[i].xy; float r = length(e), k = (r - q * .95) / .115; k = exp(-k * k) * exp(-q * 1.25) * uTap[i].w + .5 * exp(-r * r * 90. - q * 4.); nod += e / max(r, .02) * k; up += k; }
  float bow = length(nod); if (bow > .002) { b = spin(vec3(-nod.y, nod.x, 0.) / bow, bow * 1.15 * f * (1. - t)) * b; p.z += up * .055 * f * (1. - t); }
  // turned over once for every photo, in a wave from one corner to the other
  float wave = (aWall.x + .5) * .55 + (.5 - aWall.y) * .45, flip = 0., on = 0.; for (int i = 0; i < 4; i++) { float e = soft((uFinal - float(i)) * 2.1 - wave * 1.1); flip += e; on = e > .5 ? float(i + 1) : on; }
  float side = mod(flip, 2.); b = b * spin(vec3(0., 1., 0.), flip * 3.14159); size = mix(size, uTile * mix(.955, 1.004, smoothstep(.0, .06, abs(fract(flip) - .5) - .44)), f) * mix(1., 1.35, t);
  vec3 l = position * vec3(size, size, size); vP = p + b * l; vN = b * aN; vU = aU; vW = vec4(aWall.xy, on, f * (1. - t)); vK = flip; vR = aR.xyz; vS = uSun * vec4(vP, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU; in vec4 vS; flat in vec4 vW; flat in float vK; flat in vec3 vR; out vec4 o; uniform vec3 uEye; uniform sampler2D uPhotos; uniform float uPhotoK, uTime; uniform vec4 uBoard; ${NOISE}${LENS}${CURVE}${LIGHT}
void main() {
  vec3 v = normalize(uEye - vP), n = normalize(vN); bool front = gl_FrontFacing; if (dot(n, v) < 0.) n = -n; vec2 q = abs(vU - .5) * 2.; float rim = smoothstep(.80, .86, max(q.x, q.y)); vec3 key = normalize(uKeyAt - vP); float s = shade(vS, sat(dot(n, key)));
  // glass with silver behind it, in a thin golden frame
  vec3 r = reflect(-v, normalize(n + (vR - .5) * .05)); vec3 silver = env(r, .02) * vec3(.92, .93, .95) * 1.05, gold = env(r, .2) * vec3(1., .64, .28); vec3 h = normalize(key + v); float gl = pw(sat(dot(n, h)), 700.) * 60. + pw(sat(dot(n, h)), 60.) * 1.2; vec3 c = mix(silver + uKeyCol * s * gl, gold, rim) ;
  float pic = vW.z; if (pic > .5) { // a piece of a photo, on the side that is turned to her
    float side = mod(vK, 2.); vec2 u = vU; bool turned = side > .5 && side < 1.5; if (turned) u.x = 1. - u.x; vec2 at = vW.xy + .5 + (u - .5) / vec2(${COLS}., ${ROWS}.); vec2 cell = vec2(mod(pic - 1., 2.), 1. - floor((pic - 1.) / 2.)); vec3 t = textureGrad(uPhotos, (cell + clamp(at, .002, .998)) * .5, dFdx(vP.xy) / uBoard.xy * .5, dFdy(vP.xy) / uBoard.xy * .5).rgb;
    float show = sat(abs(vN.z)); vec3 ph = uncurve(linear(t)) * uPhotoK * mix(.35, 1., smoothstep(.2, 1., show)) + env(r, .05) * .05 * (1. - smoothstep(.96, 1., show)); c = mix(c, ph, smoothstep(.25, .8, vW.w)); }
  o = vec4(c, blur(length(uEye - vP)));
}`;
/** which dancer (its number in the rig) wears a mirror, and where */
export class Mirrors {
  readonly mesh: Mesh; readonly u;
  constructor(light: Light, rig: Rig, photos: Texture | null) {
    const n = COLS * ROWS, H = new Float32Array(n * 4), W = new Float32Array(n * 4), R = new Float32Array(n * 4), r = dice(21), home: number[][] = [];
    for (let i = 0; i < PAIRS; i++) {
      const she = rig.parts.findIndex((p) => p.tag === "she" && p.n === i), he = rig.parts.findIndex((p) => p.tag === "he" && p.n === i);
      for (const [y, m] of [[.022, 22], [.045, 20], [.068, 18], [.092, 15], [.116, 12]]) { const w = widthAt(SKIRT, y); for (let k = 0; k < m; k++) home.push([she, ((k + (y * 400) % 1) / m) * TAU, w.r, y, w.slope]); }
      for (const [y, m] of [[.052, 11], [.150, 8]]) { const w = widthAt(KURTA, y); for (let k = 0; k < m; k++) home.push([he, (k / m) * TAU, w.r, y, w.slope]); }
    }
    while (home.length < n) home.push([-1, r() * TAU, r(), r() ** 1.3, 0]);
    // who goes where is mixed, or the wall would be built dancer by dancer
    const order = home.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let i = 0; i < n; i++) { const h = home[order[i]]; H.set(h.slice(0, 4), i * 4); W.set([((i % COLS) + .5) / COLS - .5, (Math.floor(i / COLS) + .5) / ROWS - .5, 0, h[4]], i * 4); R.set([r(), r(), r(), r()], i * 4); }
    const e = .5, d = .06, t = .10, P: number[] = [], N: number[] = [], U: number[] = [], F: number[] = [], quad = (a: number[][], m: number[], uv: number[][]) => { const b = P.length / 3; a.forEach((p, k) => { P.push(...p); N.push(...m); U.push(...uv[k]); }); F.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const s of [1, -1]) { const uv = [[d, d], [1 - d, d], [1 - d, 1 - d], [d, 1 - d]], c = [[-e + d, -e + d, s * t], [e - d, -e + d, s * t], [e - d, e - d, s * t], [-e + d, e - d, s * t]]; if (s > 0) quad(c, [0, 0, 1], uv); else quad([c[1], c[0], c[3], c[2]], [0, 0, -1], [uv[1], uv[0], uv[3], uv[2]]); }
    // the sloped edge, so that every one of them catches the light four times
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, cs = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), rot = (x: number, y: number) => [x * cs - y * sn, x * sn + y * cs], i0 = rot(-e + d, -e + d), i1 = rot(e - d, -e + d), o0 = rot(-e, -e), o1 = rot(e, -e), m = rot(0, -.62), q = [[...o0, 0], [...o1, 0], [...i1, s * t], [...i0, s * t]], uv = [o0, o1, i1, i0].map(([x, y]) => [x + .5, y + .5]); if (s > 0) quad(q, [...m, .78], uv); else quad([q[1], q[0], q[3], q[2]], [...m, -.78], [uv[1], uv[0], uv[3], uv[2]]); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("aN", new BufferAttribute(new Float32Array(N), 3)); g.setAttribute("aU", new BufferAttribute(new Float32Array(U), 2)); g.setIndex(F); g.setAttribute("aHome", new InstancedBufferAttribute(H, 4)); g.setAttribute("aWall", new InstancedBufferAttribute(W, 4)); g.setAttribute("aR", new InstancedBufferAttribute(R, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 1e4);
    this.u = { ...light.u, uRig: { value: rig.tex }, uPhotos: { value: photos }, uBoard: { value: new Vector4(WALL.w, WALL.h, 0, 0) }, uBoardAt: { value: new Vector3(WALL.x, WALL.y, WALL.z) }, uFly: { value: 0 }, uTurn: { value: 0 }, uGate: { value: 0 }, uTime: { value: 0 }, uTile: { value: WALL.w / COLS }, uFinal: { value: 0 }, /** where it was touched, and when */ uTap: { value: [0, 1, 2].map(() => new Vector4(0, 0, -99, 0)) } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: DoubleSide, blending: NoBlending })); this.mesh.frustumCulled = false;
  }
}
export { Vector2 };
