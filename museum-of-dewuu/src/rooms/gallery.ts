import { Box3, BufferAttribute, BufferGeometry, Frustum, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, RawShaderMaterial, Vector3, Vector4 } from "three";
import { json, shapes, type Shape } from "../engine/assets";
import { BUILD, HEAD, NOISE, ROOM } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { layers, tex } from "../engine/tex";

/** the hall: ten bays, a picture in each, on the left and on the right in turn */
export const BAYS = 10;
export type Hall = { B: number; W: number; T: number; moon: number; lamps: number; pict: number; moonFloor: number; lampsFloor: number; pictFloor: number };

const VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec2 uv, luv; in float layer, shift; in vec4 piece;
uniform mat4 viewMatrix, projectionMatrix;
uniform float uEnd;
${BUILD}
out vec3 vP, vN; out vec2 vU, vL; flat out int vM;
#ifdef BUILD
flat out float vNew;
#endif
void main() {
  vec3 p = position, n = normal, c = piece.xyz;
  float gone = step(c.z + shift, uEnd);
#ifdef BUILD
  float kind = floor(piece.w), seed = fract(piece.w), w = wave(c.z + shift), u, land;
  float side = c.x > .02 ? 1. : c.x < -.02 ? -1. : seed > .5 ? 1. : -1.;
  if (kind < 1.) { u = w / 1.7; land = 1.7; p.y -= 7.7 * (1. - eOut(u)); }
  else if (kind < 2.) {                       // columns grow out of the water, turning
    land = 1.75; u = (w - .75) / 1.;
    float e = eOut(u); mat3 r = about(vec3(0., 1., 0.), (1. - e) * 3. * side);
    p = c + r * (p - c); n = r * n; p.y -= 3.9 * (1. - e);
  } else if (kind < 3.) {                     // flowers of stone, silk and golden lines fly to their place
    float t0 = 1.15 + seed * .55 + c.y * .07; land = t0 + .7; u = (w - t0) / .7;
    float e = eSnap(u), s = smoothstep(0., .4, u);
    mat3 r = about(normalize(vec3(seed - .5, 1., fract(seed * 7.) - .5)), (1. - e) * (1.6 + seed * 2.));
    p = c + r * (p - c) * s + vec3(-side * (1.6 + seed), .35, (fract(seed * 13.) - .5) * 2.4) * (1. - e); n = r * n;
  } else if (kind < 4.) {                     // the painted vault closes from both sides
    float t0 = 1.05 + seed * .45; land = t0 + 1.; u = (w - t0) / 1.;
    float e = eOut(u); mat3 r = about(vec3(0., 0., 1.), -side * (1. - e) * 1.5);
    p = c + r * (p - c) + vec3(side * 3.4, 2.6, 0.) * (1. - e); n = r * n;
  } else {
    float t0 = .95 + seed * .3; land = t0 + .75; u = (w - t0) / .75;
    p.z += 5. * side * (1. - eOut(u)); p.y += .4 * (1. - eOut(u));
  }
  if (u <= 0.) gone = 1.;
  vNew = w > land ? exp(-(w - land) * 3.2) : smoothstep(0., .5, u) * .55;
#endif
  vP = p + vec3(0., 0., shift); vN = n; vU = uv; vL = luv; vM = int(layer + .5);
  gl_Position = gone > .5 ? vec4(0., 0., -2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;

/** lights are switched bay by bay: how bright it is at z follows softly from the four lamps around it */
const ALONG = /* glsl */ `
#define N_BAYS ${BAYS + 2}
uniform float uLamp[N_BAYS], uPict[N_BAYS], uMoon, uBay;
float along(float a[N_BAYS], float z) {
  float x = -z / uBay + .5, i = floor(x), f = x - i;
  int k = int(i);
  vec4 w = vec4((1. - f) * (1. - f) * (1. - f), 4. - 6. * f * f + 3. * f * f * f, 1. + 3. * f + 3. * f * f - 3. * f * f * f, f * f * f) / 6.;
  return w.x * a[clamp(k - 1, 0, N_BAYS - 1)] + w.y * a[clamp(k, 0, N_BAYS - 1)] + w.z * a[clamp(k + 1, 0, N_BAYS - 1)] + w.w * a[clamp(k + 2, 0, N_BAYS - 1)];
}
vec3 sq(vec3 c) { return c * c; }
`;

const STONE = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU, vL; flat in int vM;
out vec4 o;
uniform sampler2DArray tArt;
uniform sampler2D tMoon, tLamp, tPict;
uniform vec3 uTop, uEye; uniform vec4 uSilk;
#ifdef BUILD
uniform float uTime;
flat in float vNew;
#endif
${ALONG}${NOISE}${ROOM}
void main() {
#ifdef BUILD
  if (vP.y < -.002) discard;
#endif
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 moon = sq(texture(tMoon, vL).rgb) * uTop.x * uMoon;
  vec3 lamp = sq(texture(tLamp, vL).rgb) * uTop.y * along(uLamp, vP.z);
  vec3 pict = sq(texture(tPict, vL).rgb) * uTop.z * along(uPict, vP.z);
  vec3 E = moon + lamp + pict;
  float nv = clamp(dot(N, V), 0., 1.), fres = pow(1. - nv, 5.);
  vec3 base, spec = vec3(.04); float rough = .32, shine = 1.;
  if (vM <= 4) base = texture(tArt, vec3(vU, float(vM))).rgb;
  if (vM == 0) { rough = .30; }
  else if (vM == 1 || vM == 3) { rough = .16; }
  else if (vM == 2) {            // silk: threads catch the light at a flat angle
    float t = dot(base, vec3(.3, .6, .1));
    if (uSilk.a > .5) base = uSilk.rgb * t;   // the same silk in another colour
    rough = .62; shine = .5;
    base *= 1. + 1.3 * pow(1. - nv, 2.) + t * 2.2;
  } else if (vM == 4) {          // gold leaf on the painted vault
    float g = smoothstep(.02, .22, base.r - base.b);
    spec = mix(vec3(.02), base * 1.25 + .05, g); base *= mix(1., .55, g); rough = mix(.8, .30, g);
  } else if (vM == 5) {
    float v = fbm(vU * 5.2 + fbm(vU * 2.1) * 2.4);
    base = mix(vec3(.010, .014, .013), vec3(.16, .15, .12), smoothstep(.018, .0, abs(v - .5)) * .7); rough = .10; spec = vec3(.055);
  } else { base = vec3(0.); spec = vec3(.98, .66, .28); rough = .22; }
  vec3 c = base * E;
  float lum = dot(E, vec3(.33));
  vec3 F = spec + (max(vec3(1. - rough), spec) - spec) * fres;
  // where no light reaches there is nothing to reflect either
  c += room(vP, reflect(-V, N), rough) * F * shine * smoothstep(0., .10, lum + .012);
  if (vM >= 6) c += spec * E * .28;
#ifdef BUILD
  // golden light comes up through the water where the palace rises, and gold is still warm
  float under = (.55 - .5 * N.y) * exp(-vP.y * .52) * 1.3 * (.75 + .5 * noise(vP.xz * 2.4 + vP.y + uTime * .8));
  c += base * vec3(1.05, .54, .18) * under * vNew * .9 + (vM >= 6 ? vec3(1.2, .66, .20) * vNew * .8 : vec3(0.));
  c += vec3(1., .55, .2) * pow(1. - nv, 3.) * vNew * .16 + base * vec3(.11, .16, .27) * .14;
#endif
  o = vec4(c, 0.);
}`;

const FLOOR_VS = /* glsl */ `${HEAD}
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

const FLOOR = /* glsl */ `${HEAD}
in vec3 vP; out vec4 o;
uniform sampler2D tFloor, tMoon, tLamp, tPict, tMirror;
uniform vec3 uTop, uEye; uniform mat4 uMirrorVP; uniform float uWall, uMirrorK, uTime; uniform vec4 uShade;
${ALONG}${NOISE}${BUILD}
void main() {
  vec3 V = normalize(uEye - vP);
  vec2 l = vec2((vP.x + uWall) / (2. * uWall), -vP.z / (2. * uBay));
  vec3 E = sq(texture(tMoon, l).rgb) * uTop.x * uMoon + sq(texture(tLamp, l).rgb) * uTop.y * along(uLamp, vP.z) + sq(texture(tPict, l).rgb) * uTop.z * along(uPict, vP.z);
  vec3 base = texture(tFloor, vec2(l.x, -vP.z / uBay)).rgb;
  // the big letters stand here and keep the light off the floor
  vec2 q0 = max(abs(vP.xz) - uShade.xy, 0.);
  E *= 1. - uShade.z * exp(-dot(q0, q0) * 7.) * .72;
  float nv = clamp(V.y, 0., 1.);
  float worn = noise(vP.xz * 1.7) * .5 + noise(vP.xz * 9.) * .3;
  float k = (.055 + .90 * pow(1. - nv, 3.6)) * uMirrorK * (1. - worn * .16);
  vec4 q = uMirrorVP * vec4(vP, 1.);
  vec2 s = q.xy / q.w * .5 + .5;
  float d = length(uEye - vP), lod = .55 + worn * 1.1;
  // polished by hand: the stone is almost, but not quite, flat
  vec2 wob = (vec2(noise(vP.xz * 2.3), noise(vP.xz * 2.3 + 40.)) - .5) * .0045;
#ifdef BUILD
  // first there is only black water; then the slabs turn up, one after another
  vec2 cell = vec2(.85, .8), id = floor(vec2(vP.x + uWall, vP.z) / cell), in01 = fract(vec2(vP.x + uWall, vP.z) / cell);
  float turn = (wave((id.y + .5) * cell.y) - .55 - hash(id) * .5 - abs(vP.x) * .05) / .6;
  float dry = step(abs(in01.y - .5) * 2., smoothstep(0., 1., turn) * 1.02);
  float t = uTime, far = length(vP.xz - vec2(0., uBuildAt));
  float up = exp(-pow((far - uBuild * 9.) * .22, 2.)) * step(0., uBuild);
  vec2 rip = vec2(noise(vP.xz * 1.6 + t * .35) - .5, noise(vP.xz * 1.6 - t * .3 + 9.) - .5) * .020 + normalize(vP.xz - vec2(0., uBuildAt) + 1e-4) * sin(far * 5. - t * 7.) * (.0035 + .020 * up);
  wob = mix(rip, wob, dry); lod = mix(.6, lod, dry);
#endif
  s += wob / (1. + d * .15);
  vec3 m = textureLod(tMirror, s, lod).rgb * .5 + (textureLod(tMirror, s + vec2(0., .004), lod + 1.).rgb + textureLod(tMirror, s - vec2(0., .004), lod + 1.).rgb) * .25;
  vec3 c = base * E * (1. - k * .75) + m * k;
#ifdef BUILD
  float here = wave(vP.z), front = smoothstep(-.35, .25, here) * exp(-max(here, 0.) * .85) * smoothstep(0., .3, uBuild);
  float net = abs(noise(vP.xz * 2.1 + rip * 30. + t * .5) - .5) + abs(noise(vP.xz * 3.7 - t * .4) - .5);
  vec3 water = m * (.05 + .95 * pow(1. - nv, 2.6)) + vec3(.0010, .0016, .0030) + vec3(1., .52, .17) * front * (.10 + .55 * smoothstep(.34, .0, net));
  c += base * vec3(.10, .15, .26) * .05;
  c += vec3(1., .55, .20) * exp(-max(turn, 0.) * 3.4) * step(0., turn) * .55 * smoothstep(.40, .5, max(abs(in01.x - .5), abs(in01.y - .5)));
  c = mix(water, c, dry);
#endif
  o = vec4(c, 0.);
}`;

const WINDOW_VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec2 uv; in float mid; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP, vN; out vec2 vU;
${BUILD}
void main() {
  vP = position; vN = normal; vU = uv;
#ifdef BUILD
  vP.y -= 7.7 * (1. - rise(mid));
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;

const WINDOW = /* glsl */ `${HEAD}
in vec3 vP, vN; in vec2 vU; out vec4 o;
uniform sampler2D tJali; uniform vec3 uEye; uniform vec2 uSize;
${ALONG}${NOISE}
void main() {
#ifdef BUILD
  if (vP.y < -.002) discard;
#endif
  vec3 V = normalize(uEye - vP), N = normalize(vN);
  vec3 T = vec3(N.z, 0., -N.x);
  // the stone is 4.5 cm thick: through a hole we also see the side of the next edge
  vec2 off = -vec2(dot(V, T), V.y) / max(dot(V, N), .12) * .045 / uSize;
  float front = texture(tJali, vU).r, back = texture(tJali, vU + off).r;
  float stone = smoothstep(.42, .58, front), side = smoothstep(.42, .58, back) * (1. - stone);
  float lamp = along(uLamp, vP.z);
  vec3 lit = vec3(.040, .062, .105) * uMoon + vec3(.115, .078, .045) * lamp;
  vec3 night = mix(vec3(.10, .17, .36), vec3(.42, .60, 1.05), smoothstep(.1, .95, vU.y + noise(vU * 3.) * .2)) * uMoon * 1.15;
  vec3 c = mix(night, lit, stone);
  c = mix(c, vec3(.55, .72, 1.10) * uMoon * .85 + lit * .4, side);
  o = vec4(c, 0.);
}`;

const LAMP_VS = /* glsl */ `${HEAD}
in vec3 position, normal, at; in float layer; in vec4 state; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP, vN, vO; flat out float vG; flat out int vM;
void main() {
  // state: how bright, how far down (0 is above the vault), and a little swing
  vO = position; vec3 p = position + at;
  p.y += (1. - state.y) * 3.3;
  float hang = 3.1 - position.y; p.x += hang * state.z; p.z += hang * state.w;
  vP = p; vN = normal; vG = state.x; vM = int(layer + .5);
  gl_Position = state.y <= 0. ? vec4(0., 0., -2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

const LAMP = /* glsl */ `${HEAD}
in vec3 vP, vN, vO; flat in float vG; flat in int vM; out vec4 o;
uniform vec3 uEye; uniform float uMoon;
${ROOM}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 r = room(vP, reflect(-V, N), .12);
  if (vM == 7) {
    // thin frosted glass around a small flame
    float hot = exp(-pow((vO.y - .24) * 4.6, 2.)) * pow(nv, 1.6);
    vec3 c = vec3(1.0, .56, .22) * (.55 + 1.0 * nv) + vec3(1., .86, .62) * hot * 6.5;
    o = vec4(c * vG * 1.35 + r * (.06 + .7 * pow(1. - nv, 4.)) + vec3(.012, .018, .034) * uMoon, 0.);
  } else {
    vec3 g = vec3(.98, .62, .26);
    o = vec4(g * (r + vec3(1., .62, .32) * vG * .30 * clamp(.55 - (vO.y - .6), .1, 1.) + vec3(.01, .016, .03) * uMoon), 0.);
  }
}`;

export function geometry(s: Shape, instanced = false) {
  const g = instanced ? new InstancedBufferGeometry() : new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(s.P, 3));
  g.setAttribute("normal", new BufferAttribute(s.N, 3, true));
  if (s.U) g.setAttribute("uv", new BufferAttribute(s.U, 2));
  if (s.L) g.setAttribute("luv", new BufferAttribute(s.L, 2, true));
  if (s.M) g.setAttribute("layer", new BufferAttribute(s.M, 1));
  g.setIndex(new BufferAttribute(s.F, 1));
  return g;
}

/** middle of every piece and how it comes to its place (see VS) */
function pieces(s: Shape) {
  const n = Math.max(...s.G!) + 1, lo = new Float32Array(n * 3).fill(1e9), hi = new Float32Array(n * 3).fill(-1e9), mat = new Uint8Array(n);
  for (let i = 0; i < s.count; i++) {
    const g = s.G![i];
    if (!mat[g] || s.M![i] < mat[g]) mat[g] = s.M![i];
    for (let k = 0; k < 3; k++) { const v = s.P[i * 3 + k], j = g * 3 + k; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v; }
  }
  const out = new Float32Array(s.count * 4);
  for (let i = 0; i < s.count; i++) {
    const g = s.G![i], dx = hi[g * 3] - lo[g * 3], dy = hi[g * 3 + 1] - lo[g * 3 + 1], dz = hi[g * 3 + 2] - lo[g * 3 + 2];
    const big = dy > 4 && Math.max(dx, dz) > 4;
    const kind = big ? 0 : mat[g] === 4 ? 3 : dy > 2.5 && Math.max(dx, dz) < 0.6 ? 1 : Math.max(dx, dz) > 4 || mat[g] === 5 ? 4 : 2;
    const seed = ((g * 0.6180339) % 1) * 0.98 + 0.005;
    for (let k = 0; k < 3; k++) out[i * 4 + k] = (lo[g * 3 + k] + hi[g * 3 + k]) / 2;
    out[i * 4 + 3] = kind + seed;
  }
  return new BufferAttribute(out, 4);
}

export class Gallery {
  readonly group = new Group();
  readonly lamp = new Float32Array(BAYS + 2);
  readonly pict = new Float32Array(BAYS + 2);
  /** lamps hang down from the vault: 0 hidden above it, 1 in place */
  readonly drop = new Float32Array(BAYS + 2).fill(1);
  readonly swing = new Float32Array(BAYS + 2);
  readonly moon = { value: 1 };
  readonly mirrorK = { value: 1 };
  /** seconds since the palace began to rise */
  readonly build = { value: 99 };
  readonly buildAt = { value: 0 };
  /** half width and depth of what stands on the floor at z = 0, and how much of it */
  readonly shade = { value: [2.2, 0.2, 0, 0] };
  readonly room = { tRoom: { value: null as unknown }, tRoomNight: { value: null as unknown }, uRoomLit: { value: 1 }, uRoomLo: { value: new Vector3() }, uRoomHi: { value: new Vector3() }, uRoomAt: { value: new Vector3() }, uRoomK: { value: 0 } };
  hall: Hall = { B: 5.6, W: 3.4, T: 0.6, moon: 1, lamps: 1, pict: 1, moonFloor: 1, lampsFloor: 1, pictFloor: 1 };
  readonly length = 5.6 * BAYS;
  ready = false;
  /** another colour for the silk on the walls (red, green, blue); the last number switches it on */
  readonly silk = new Vector4(0, 0, 0, 0);
  private lampState!: InstancedBufferAttribute;
  private shift!: InstancedBufferAttribute;
  private stone?: Mesh;
  private pairs: { mesh: Mesh; plain: RawShaderMaterial; building: RawShaderMaterial }[] = [];
  private rising = true;
  private frustum = new Frustum(); private vp = new Matrix4(); private box = new Box3();

  private lights: Record<string, { value: unknown }>;
  private floorTex = { tFloor: { value: null as unknown }, tMoon: { value: null as unknown }, tLamp: { value: null as unknown }, tPict: { value: null as unknown }, uTop: { value: new Vector3() } };

  constructor(private stage: Stage) {
    const { B, W } = this.hall;
    this.lights = { uLamp: { value: this.lamp }, uPict: { value: this.pict }, uMoon: this.moon, uBay: { value: B } };
    // the floor comes first: before the palace is there it is only black water
    const fg = new BufferGeometry();
    fg.setAttribute("position", new BufferAttribute(new Float32Array([-W, 0, 4 * B, W, 0, 4 * B, W, 0, -this.length - 0.4, -W, 0, -this.length - 0.4]), 3));
    fg.setIndex([0, 1, 2, 0, 2, 3]);
    const fl = this.both(new Mesh(fg), FLOOR_VS, FLOOR, { ...this.floorTex, tMirror: stage.mirrorMap, uMirrorVP: stage.mirrorVP, uWall: { value: W }, uMirrorK: this.mirrorK, uShade: this.shade });
    stage.noMirror.push(fl);
    stage.scene.add(this.group);
  }

  private mat(vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: unknown }>, defines: Record<string, unknown> = {}) {
    return new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, defines, uniforms });
  }
  /** two versions of one surface: finished, and while the palace is being built */
  private both(mesh: Mesh, vs: string, fs: string, own: Record<string, { value: unknown }>) {
    const u = { ...this.lights, uEye: this.stage.eye, uTime: this.stage.time, uBuild: this.build, uBuildAt: this.buildAt, uEnd: { value: -this.length - 0.9 }, ...own };
    const plain = this.mat(vs, fs, u), building = this.mat(vs, fs, u, { BUILD: "" });
    mesh.material = this.rising ? building : plain;
    mesh.frustumCulled = false;
    this.pairs.push({ mesh, plain, building });
    this.group.add(mesh);
    return mesh;
  }

  async load() {
    const [hall, shape, art, moon, lamps, pict, moonF, lampsF, pictF, floor, jali] = await Promise.all([
      json<Hall>("/rooms/gallery.json"), shapes("/rooms/gallery.bin"),
      layers(["marble", "spandrel", "silk", "dado", "vault"].map((n) => `/art/${n}.webp`), 768),
      ...["moon", "lamps", "pict"].map((n) => tex(`/rooms/${n}.webp`, { color: false, mips: false })),
      ...["moon", "lamps", "pict"].map((n) => tex(`/rooms/${n}-floor.webp`, { color: false, wrap: "repeat", mips: n === "moon", sharp: 4 })),
      tex("/art/floor.webp", { wrap: "repeat", sharp: 8 }),
      tex("/rooms/jali.webp", { color: false, sharp: 4 }),
    ]);
    this.hall = hall;
    const { B, W } = hall, st = this.stage;
    const f = this.floorTex;
    f.tFloor.value = floor; f.tMoon.value = moonF; f.tLamp.value = lampsF; f.tPict.value = pictF;
    f.uTop.value.set(hall.moonFloor, hall.lampsFloor, hall.pictFloor);

    // walls, arches and vault: the same two bays, again and again
    const g = geometry(shape.module, true) as InstancedBufferGeometry;
    g.setAttribute("piece", pieces(shape.module));
    this.shift = new InstancedBufferAttribute(new Float32Array(BAYS / 2 + 3), 1);
    g.setAttribute("shift", this.shift);
    this.stone = this.both(new Mesh(g), VS, STONE, { tArt: { value: art }, tMoon: { value: moon }, tLamp: { value: lamps }, tPict: { value: pict }, uTop: { value: new Vector3(hall.moon, hall.lamps, hall.pict) }, uSilk: { value: this.silk }, ...this.room });

    // the windows
    const wp: number[] = [], wn: number[] = [], wu: number[] = [], wm: number[] = [], wi: number[] = [];
    for (let i = -4; i < BAYS; i++) {
      const side = i % 2 ? -1 : 1, z = -(i + 0.5) * B, x = side * (W + 0.19), k = wp.length / 3;
      for (const [a, b] of [[-1.3, 0.44], [1.3, 0.44], [1.3, 4.24], [-1.3, 4.24]]) {
        wp.push(x, b, z + side * a); wn.push(-side, 0, 0); wu.push((a + 1.3) / 2.6, (b - 0.44) / 3.8); wm.push(z);
      }
      wi.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const wg = new BufferGeometry();
    wg.setAttribute("position", new BufferAttribute(new Float32Array(wp), 3));
    wg.setAttribute("normal", new BufferAttribute(new Float32Array(wn), 3));
    wg.setAttribute("uv", new BufferAttribute(new Float32Array(wu), 2));
    wg.setAttribute("mid", new BufferAttribute(new Float32Array(wm), 1));
    wg.setIndex(wi);
    this.both(new Mesh(wg), WINDOW_VS, WINDOW, { tJali: { value: jali }, uSize: { value: [2.6, 3.8] } });
    const wins = this.pairs[2]; wins.plain.side = wins.building.side = 2;

    // the lamps; two more hang over the entrance
    const lg = geometry(shape.hundi, true) as InstancedBufferGeometry;
    const n = BAYS + 2;
    lg.setAttribute("at", new InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => [0, 4.02, -(i - 1.5) * B]).flat()), 3));
    this.lampState = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    lg.setAttribute("state", this.lampState);
    lg.instanceCount = n;
    const lm = new Mesh(lg, this.mat(LAMP_VS, LAMP, { ...this.lights, uEye: st.eye, ...this.room }));
    lm.frustumCulled = false;
    (lm.material as RawShaderMaterial).side = 2;
    this.group.add(lm);
    this.ready = true;
    this.update();
  }

  /** both versions of every surface go to the graphics chip before they are needed */
  async warm() {
    for (const p of this.pairs) p.mesh.material = p.building;
    await this.stage.gl.compileAsync(this.stage.scene, this.stage.cam);
    for (const p of this.pairs) p.mesh.material = p.plain;
    await this.stage.gl.compileAsync(this.stage.scene, this.stage.cam);
    for (const p of this.pairs) p.mesh.material = this.rising ? p.building : p.plain;
  }

  /** what gold and marble reflect: the hall by night and the hall with its lights on */
  reflect() {
    const { stage, room, lamp, pict } = this, at = new Vector3(0, 2.3, -2.5 * this.hall.B);
    const l = lamp.slice(), p = pict.slice(), m = this.moon.value, k = this.mirrorK.value, b = this.build.value;
    room.uRoomK.value = 0; this.mirrorK.value = 0; this.moon.value = 1; this.build.value = 99;
    const eye = stage.eye.value.clone();
    stage.eye.value.copy(at);
    lamp.fill(0); pict.fill(0); this.update(true);
    room.tRoomNight.value = stage.capture(at).texture;
    lamp.fill(1); pict.fill(1); this.update(true);
    room.tRoom.value = stage.capture(at).texture;
    lamp.set(l); pict.set(p); this.moon.value = m; this.mirrorK.value = k; room.uRoomK.value = 1; this.build.value = b;
    stage.eye.value.copy(eye);
    this.update();
  }

  /** call after the camera has been placed */
  update(all = false) {
    const { B, W } = this.hall, { cam, eye } = this.stage;
    const rising = this.build.value < 9;
    if (rising !== this.rising) { this.rising = rising; for (const p of this.pairs) p.mesh.material = rising ? p.building : p.plain; }
    if (!this.ready || !this.stone) return;

    // only the parts of the hall that can be seen (in the room or in its floor)
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.vp);
    let n = 0;
    for (let i = -2; i <= BAYS / 2; i++) {
      const s = -i * 2 * B;
      this.box.min.set(-W - 1, -7.4, s - 2 * B); this.box.max.set(W + 1, 7.4, s + 0.5);
      if (all || this.frustum.intersectsBox(this.box)) (this.shift.array as Float32Array)[n++] = s;
    }
    (this.stone.geometry as InstancedBufferGeometry).instanceCount = n;
    this.shift.needsUpdate = true;

    const st = this.lampState.array as Float32Array;
    for (let i = 0; i < BAYS + 2; i++) {
      const k = Math.max(0, i - 2);
      st[i * 4] = this.lamp[k]; st[i * 4 + 1] = this.drop[k];
      st[i * 4 + 2] = this.swing[k] * Math.sin(this.stage.time.value * 2.1 + i * 1.3); st[i * 4 + 3] = this.swing[k] * 0.4 * Math.cos(this.stage.time.value * 1.9 + i);
    }
    this.lampState.needsUpdate = true;

    // the hall repeats itself, so its reflection may walk along with us
    const z = eye.value.z, r = this.room;
    r.uRoomLo.value.set(-W, 0, z - 11); r.uRoomHi.value.set(W, 7.1, z + 11); r.uRoomAt.value.set(0, 2.3, z);
    const near = Math.min(BAYS - 1, Math.max(0, Math.floor(-z / B)));
    r.uRoomLit.value = Math.min(1, (this.lamp[near] + this.lamp[near + 1]) / 2);
  }
}
