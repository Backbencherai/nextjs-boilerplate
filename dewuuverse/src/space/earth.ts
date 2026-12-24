import { Mesh, SphereGeometry, Vector3, type Data3DTexture, type Texture } from "three";
import { tex } from "../engine/tex";
import { solid, type Uniforms } from "./view";

/* Our world. Day and night, clouds that throw shadows, lamps where people are awake, and a thin blue shell of air. */
const V = /* glsl */ `in vec3 position, normal; in vec2 uv; out vec2 vU; out vec3 vN, vP; void main() { vU = uv; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `
in vec2 vU; in vec3 vN, vP; uniform sampler2D tDay, tNight, tClouds, tWater; uniform sampler3D uN; uniform vec3 uSun, uA, uB; uniform float T, uK, uLamps, uTwo, uBuild, uNear; uniform mat4 modelMatrix;
float cover_(vec2 u) { return texture(tClouds, u + vec2(T * .00025, 0.)).r; }
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSun - vP); float g = dot(N, L); vec3 d = pow(texture(tDay, vU).rgb, vec3(2.2)); float sea = texture(tWater, vU).r; d = mix(d, d * vec3(.72, .92, 1.15) + vec3(.0, .006, .020), sea);
  vec3 q = N * 3.; float fine = texture(uN, vec3(vU * vec2(38., 19.), .3)).b * .5 + texture(uN, vec3(vU * vec2(90., 45.), .6)).r * .5; float cl = cover_(vU); cl = clamp(cl * 1.12 + (fine - .5) * .55 * smoothstep(.02, .4, cl) * (1. - cl * .5), 0., 1.);
  float sh = cover_(vU + vec2(-.0022, .0009) * (1.2 - g)); float day = smoothstep(-.10, .28, g); vec3 warm = mix(vec3(1., .40, .20), vec3(1., .97, .92), smoothstep(-.02, .36, g));
  vec3 H = normalize(L + V); float f = pw(1. - max(dot(N, V), 0.), 4.); vec3 c = d * day * warm * (1. - sh * .55) * 1.55; c += warm * sea * day * (1. - cl) * (pow(max(dot(N, H), 0.), 70.) * .42 + pow(max(dot(N, H), 0.), 14.) * .11);
  // lamps
  float lamp = max(texture(tNight, vU).r - .05, 0.); float tw = .8 + .4 * texture(uN, vec3(vU * 60., T * .05)).r; lamp *= tw * (.55 + 1.1 * fine); vec3 lamps = mix(vec3(1., .50, .17), vec3(1., .84, .58), smoothstep(.2, .9, lamp)) * (lamp * 2.6 + pow(lamp, 3.) * 5.) * uLamps * (1. - uTwo * .72); lamps += vec3(1., .5, .2) * texture(tNight, vU, 3.).r * .12 * uLamps * (1. - uTwo * .7); float night = (1. - smoothstep(-.10, .12, g)); c += lamps * night * (1. - cl * .72);
  { float dl = dot(d, vec3(.3, .59, .11)); c += vec3(.0040, .0065, .0150) * (1. - day) * (.5 + mix(vec3(dl), d, .35) * 9.); } c = mix(c, warm * day * 1.12 + vec3(.006, .009, .019), cl * .93);
  // two of them
  vec3 o1 = normalize(mat3(modelMatrix) * uA), o2 = normalize(mat3(modelMatrix) * uB); float a = acos(clamp(dot(N, o1), -1., 1.)), b = acos(clamp(dot(N, o2), -1., 1.)); float k = uNear, p1 = .85 + .15 * sin(T * 2.6), p2 = .85 + .15 * sin(T * 2.6 + 3.14);
  c += uTwo * ((vec3(1., .30, .34) * (k * k * 9. / (a * a + k * k * .9) * p1 * .20 + exp(-a / k * .9) * 3.) + vec3(1., .74, .30) * (k * k * 9. / (b * b + k * k * .9) * p2 * .20 + exp(-b / k * .9) * 3.)));
  // air
  float rim = 1. - max(dot(N, V), 0.); vec3 blue = mix(vec3(1., .34, .14), vec3(.26, .52, 1.), smoothstep(-.06, .30, g)); c = mix(c, blue * (day * 1.05), clamp(pw(rim, 2.6) * .78, 0., 1.) * smoothstep(-.2, .2, g)); c += blue * pw(rim, 5.) * smoothstep(-.20, .25, g) * .9;
  if (uBuild < .999) { vec3 p = N; vec4 m = texture(uN, p * .8), n = texture(uN, p * 2.1 + m.rga * .3); float crack = n.g * .8 + m.g * .6, cool = smoothstep(.25, .95, uBuild + (m.b - .5) * .5); vec3 lava = mix(vec3(.05, .012, .012), vec3(1., .20, .04), smoothstep(.25, .8, crack)) * 2.2 + vec3(1., .70, .30) * smoothstep(.7, 1.2, crack) * 4. + vec3(1., .45, .2) * (1. - smoothstep(0., .4, uBuild)) * 2.2; c = mix(lava, c, cool) + vec3(1., .4, .15) * exp(-sq((cool - .5) * 6.)) * .5; }
  o = vec4(c * uK, 0.);
}`;
const A = /* glsl */ `in vec2 vU; in vec3 vN, vP; uniform vec3 uSun; uniform float uK, uBuild;
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSun - vP); float f = clamp(-dot(N, V) * 3.25, 0., 1.), g = dot(N, L), toSun = max(dot(-V, L), 0.); float a = pow(f, 3.0); vec3 c = mix(vec3(1., .36, .14), vec3(.24, .50, 1.), smoothstep(-.16, .36, g)); float l = smoothstep(-.30, .32, g); c = mix(c, vec3(1., .74, .52), pow(f, 9.) * .55 * (1. - smoothstep(-.1, .45, g))); o = vec4(c * a * l * (1.35 + 4.5 * pow(toSun, 6.)) * uK * smoothstep(.5, 1., uBuild), 0.); }`;

/** the place of a point on the map, on a ball of size 1 */
export const spot = (lat: number, lon: number) => { const p = ((lon + 180) / 360) * 2 * Math.PI, t = ((90 - lat) / 180) * Math.PI; return new Vector3(-Math.cos(p) * Math.sin(t), Math.cos(t), Math.sin(p) * Math.sin(t)); };
/** somewhere in the middle of India, on purpose not a real address */
export const HERE = spot(25.6, 75.6);
const BALL = new SphereGeometry(1, 128, 96);
export type EarthBall = { mesh: Mesh; u: Uniforms };
export async function earth(noise: Data3DTexture, time: { value: number }): Promise<EarthBall> {
  const o = { color: false, sharp: 4, wrap: "repeat" } as const, [day, night, clouds, water]: Texture[] = await Promise.all(["day", "night", "clouds", "water"].map((n) => tex(`/art/earth-${n}.webp`, o)));
  const u: Uniforms = { tDay: { value: day }, tNight: { value: night }, tClouds: { value: clouds }, tWater: { value: water }, uN: { value: noise }, uSun: { value: new Vector3() }, uA: { value: spot(26.9, 73.8) }, uB: { value: spot(24.5, 77.4) }, T: time, uK: { value: 1 }, uLamps: { value: 1 }, uTwo: { value: 0 }, uBuild: { value: 1 }, uNear: { value: .006 } };
  const mesh = new Mesh(BALL, solid(V, F, u)), air = new Mesh(BALL, solid(V, A, u, { blend: "add", side: 1, depthWrite: false })); air.scale.setScalar(1.05); air.renderOrder = 3; mesh.add(air); return { mesh, u };
}
