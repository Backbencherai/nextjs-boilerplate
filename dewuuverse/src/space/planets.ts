import { BufferAttribute, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, RepeatWrapping, RGBAFormat, SphereGeometry, UnsignedByteType, Vector3, WebGLRenderTarget, type Data3DTexture, type Texture, type WebGLRenderer } from "three";
import { Screen, pass } from "../engine/post";
import { NOISE } from "../engine/glsl";
import { solid, type Uniforms } from "./view";

/* Worlds that do not exist anywhere else. Their maps are painted when the page opens:
   some by the graphics chip out of the block of clouds, some by hand with a pen. */

const MAP = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler3D uN; uniform int uKind; uniform float uSeed;
${NOISE}
const float PI = 3.14159265;
vec4 n(vec3 p) { return texture(uN, p + uSeed); }
vec3 pal(float t, vec3 a, vec3 b, vec3 c, vec3 d) { t = clamp(t, 0., 1.) * 3.; return t < 1. ? mix(a, b, t) : t < 2. ? mix(b, c, t - 1.) : mix(c, d, t - 2.); }
/* bowls of all sizes, as on the moon: height and how fresh they are */
vec2 bowls(vec3 p, float f, float few) {
  vec3 q = p * f; ivec3 i = ivec3(floor(q)); vec2 r = vec2(0.);
  for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec3 c = i + ivec3(x, y, z); vec3 k = rnd(c + int(f * 7.)); if (k.x > few) continue; vec3 m = vec3(c) + rnd(c.yzx + 91); float R = .18 + .42 * k.y * k.y, d = length(q - m) / R; if (d > 1.9) continue;
    float bowl = d < 1. ? mix(-1., .55, smoothstep(.35, 1., d)) + (1. - smoothstep(.0, .22, d)) * .35 : .55 * exp(-(d - 1.) * 5.); r.x += bowl * R; r.y += step(.9, k.z) * exp(-d * 1.4) * (.6 + .8 * noise(vec2(atan(q.y - m.y, q.x - m.x) * 7., k.y * 40.))); } return r;
}
void main() {
  float ph = vUv.x * 2. * PI, th = (1. - vUv.y) * PI; vec3 p = vec3(-cos(ph) * sin(th), cos(th), sin(ph) * sin(th)); vec3 c = vec3(.5); float h = .5;
  if (uKind == 0) {        // the ringed giant: silk bands in rose and gold, and a storm in the shape of a heart
    vec3 w = n(p * .55).rga - .5, w2 = n(p * 1.4 + w * .3).gra - .5; float y = p.y + w.x * .10 + w2.x * .035;
    float a = n(vec3(.2, y * 1.15, .4)).r, b = n(vec3(.7, y * 3.1 + w2.y * .02, .1)).b, d = n(vec3(p.x * .5, y * 6.5, p.z * .5) + w * .10).g, e = n(p * vec3(1.2, 7., 1.2) + w2 * .25).r;
    float t = clamp((a - .32) * 1.9 + (b - .5) * .55 + (e - .5) * .45, 0., 1.);
    c = pal(t, vec3(.30, .055, .15), vec3(.80, .22, .26), vec3(.98, .62, .42), vec3(1., .90, .76)); c = mix(c, vec3(1., .82, .66), d * d * .65);
    vec2 q = vec2(atan(p.z, p.x) - 1.25, p.y + .24) * vec2(cos(asin(clamp(p.y, -1., 1.))), 1.) / .26; q += (w2.xy) * .35; q.y -= .72 * sqrt(abs(q.x) + 1e-4) - .30; float H = length(q * vec2(.92, 1.)); float in_ = (1. - smoothstep(.84, 1.0, H)), ring = exp(-sq((H - 1.02) * 7.));
    float sw = n(vec3(q * .35, H * .9)).g; c = mix(c, mix(vec3(.62, .015, .09), vec3(1., .20, .22), sw + .25 * H), in_); c += vec3(1., .85, .7) * ring * .45; h = .5 + (t - .5) * .25 + d * .2;
  } else if (uKind == 1) { // our moon, for photos without gravity
    vec3 w = n(p * .8).rga - .5; float sea = smoothstep(.50, .64, n(p * .42 + w * .25 + .3).r + (n(p * 1.7).b - .5) * .16); vec2 a = bowls(p, 3.2, .42), b = bowls(p + .3, 7.5, .5), d = bowls(p + .7, 17., .55), e = bowls(p + .1, 36., .5);
    float H = a.x * .9 + b.x * .42 + d.x * .2 + e.x * .10 + (n(p * 3.6).r - .5) * .22; float l = mix(.60, .27, sea * .85) + (n(p * 6.).r - .5) * .12 + a.y * .24 + b.y * .16 + H * .10; c = l * mix(vec3(1., .955, .90), vec3(.86, .92, 1.), sea * .6); h = .5 + H * .55 * mix(1., .55, sea);
  } else if (uKind == 2) { // earth seen from far: only used until the real map is there
    c = mix(vec3(.02, .10, .28), vec3(.12, .30, .10), smoothstep(.5, .56, n(p * .7).r)); h = .5;
  } else if (uKind == 3) { // deep blue stone with golden veins, for the laws
    vec3 w = n(p * .9).rga - .5; float a = n(p * .8 + w * .35).b, v = n(p * 1.15 + w * .45).g, v2 = n(p * 2.6 + w * .5 + .2).g; c = mix(vec3(.010, .030, .12), vec3(.035, .13, .38), a); float g = smoothstep(.62, .96, v) + smoothstep(.72, 1., v2) * .55; c = mix(c, vec3(1., .72, .30), clamp(g, 0., 1.)); h = .45 + g * .35 + (a - .5) * .1;
  } else {                 // the newest one: a warm sea, islands in rose and gold, and its first clouds
    vec3 w = n(p * .50).rga - .5, w2 = n(p * 1.6 + w * .4).gra - .5; float H = n(p * .33 + w * .34).r * .70 + n(p * .95 + w * .3 + .2).r * .21 + n(p * 3.4 + w2 * .25).r * .09, land = smoothstep(.522, .534, H), up = smoothstep(.53, .66, H + w2.x * .05);
    vec3 sea = pal(smoothstep(.34, .525, H), vec3(.02, .13, .36), vec3(.03, .30, .52), vec3(.07, .52, .60), vec3(.48, .90, .82)), ground = pal(up, vec3(.96, .74, .46), vec3(.90, .40, .32), vec3(.56, .14, .30), vec3(.96, .82, .80));
    float a = n(p * .85 + w * 1.1 + .55).r, b = n(p * 2.7 + w * 1.4 + w2 * .5).r, cloud = smoothstep(.58, .80, a * .66 + b * .40); c = mix(mix(sea, ground, land), vec3(1., .97, .95), cloud * .94); h = (1. - land) * (1. - cloud);
  }
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), clamp(h, 0., 1.));
}`;

/** paints one of the maps; w x w/2 */
export function paintMap(gl: WebGLRenderer, noise: Data3DTexture, kind: number, w = 1024, seed = 0): Texture {
  const rt = new WebGLRenderTarget(w, w / 2, { type: UnsignedByteType, format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false }); rt.texture.wrapS = RepeatWrapping; rt.texture.anisotropy = 4; rt.texture.colorSpace = NoColorSpace;
  const m = pass(MAP, { uN: { value: noise }, uKind: { value: kind }, uSeed: { value: seed } }); new Screen().draw(gl, m, rt); gl.setRenderTarget(null); m.dispose(); return rt.texture;
}

/** a map drawn on paper; the see-through part (alpha) says how high or how shiny a place is */
export function penMap(w: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, sheen?: (g: CanvasRenderingContext2D, w: number, h: number) => void): Texture {
  const c = document.createElement("canvas"); c.width = w; c.height = w / 2; const g = c.getContext("2d", { willReadFrequently: true })!; draw(g, w, w / 2);
  if (sheen) { const s = document.createElement("canvas"); s.width = w / 2; s.height = w / 4; const k = s.getContext("2d", { willReadFrequently: true })!; k.fillStyle = "#000"; k.fillRect(0, 0, w, w); k.scale(.5, .5); sheen(k, w, w / 2); const a = g.getImageData(0, 0, w, w / 2), b = k.getImageData(0, 0, w / 2, w / 4).data; for (let y = 0; y < w / 2; y++) for (let x = 0; x < w; x++) a.data[(y * w + x) * 4 + 3] = Math.max(3, b[((y >> 1) * (w >> 1) + (x >> 1)) * 4]); const t = new CanvasTexture(c); g.putImageData(a, 0, 0); return finish(t); }
  return finish(new CanvasTexture(c));
}
const finish = (t: CanvasTexture) => { t.colorSpace = NoColorSpace; t.premultiplyAlpha = false; t.wrapS = RepeatWrapping; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; return t; };

const BALL_V = /* glsl */ `in vec3 position, normal; in vec2 uv; uniform float uBuild; out vec2 vU; out vec3 vN, vP, vT; void main() { vU = uv; vN = mat3(modelMatrix) * normal; vT = mat3(modelMatrix) * vec3(-normal.z, 0., normal.x); vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BALL_F = /* glsl */ `
in vec2 vU; in vec3 vN, vP, vT; uniform sampler2D tMap; uniform sampler3D uN; uniform vec3 uSun, uAir; uniform float uBump, uGloss, uBuild, uSelf, T, uK, uTex, uAirK, uAmb;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSun - vP), Tn = normalize(vT), B = cross(N, Tn); vec4 m = texture(tMap, vU); vec3 c = pow(m.rgb, vec3(2.2));
  if (uBump > 0.) { vec2 e = vec2(1. / uTex, 0.); float hx = texture(tMap, vU + e).a - texture(tMap, vU - e).a, hy = texture(tMap, vU + vec2(0., e.x * 2.)).a - texture(tMap, vU - vec2(0., e.x * 2.)).a; N = normalize(N + (Tn * hx * -1. - B * hy * -1.) * uBump * vec3(1.)); }
  float nl = dot(N, L), geo = dot(normalize(vN), L), day = smoothstep(-.06, .22, nl) * max(nl * .85 + .15, 0.) * smoothstep(-.22, .10, geo); vec3 H = normalize(L + V); float f = pw(1. - max(dot(normalize(vN), V), 0.), 3.);
  vec3 light = vec3(1., .93, .85) * day * 1.12 + vec3(.022, .028, .055) + vec3(.62, .66, .95) * uAmb; vec3 o_ = c * light + c * uSelf;
  if (uGloss > 0.) { float s = m.a * uGloss; float sp = pow(max(dot(N, H), 0.), 60.); vec3 q = floor(vec3(vU * vec2(uTex, uTex * .5) * .06, T * .7)); o_ += vec3(1., .95, .88) * s * (sp * 3. * day + .06 * f) + s * vec3(1., .9, .7) * pow(noise(vU * vec2(uTex, uTex * .5) * .11 + V.xy * 9.), 6.) * 1.6 * (day + .12); }
  // air: a thin shine along the edge, warm where day turns into night
  float rim = f * smoothstep(-.30, .45, geo); vec3 dusk = mix(vec3(1., .36, .20), uAir, smoothstep(-.05, .40, geo)); o_ += dusk * rim * 1.25 * uAirK; o_ = mix(o_, uAir * max(geo + .1, 0.), clamp(f * .45 * uAirK, 0., 1.));
  // a young world is a glowing drop of stone; it cools down and gets its skin
  if (uBuild < .999) { vec3 p = normalize(vN); vec4 a = texture(uN, p * .8 + T * .01), b = texture(uN, p * 2.1 + a.rga * .3); float crack = b.g * .8 + a.g * .6, cool = smoothstep(.25, .95, uBuild + (a.b - .5) * .5); vec3 lava = mix(vec3(.05, .012, .012), vec3(1., .20, .04), smoothstep(.25, .8, crack)) + vec3(1., .70, .30) * smoothstep(.7, 1.2, crack) * 2.6 + vec3(1., .3, .1) * f; lava = mix(lava * 2.2 + vec3(1., .45, .2) * (1. - smoothstep(0., .4, uBuild)) * 2.2, lava, smoothstep(0., .5, uBuild)); float edge = exp(-sq((cool - .5) * 6.)); o_ = mix(lava, o_, cool) + vec3(1., .4, .15) * edge * .5; }
  o = vec4(o_ * uK, 0.);
}`;
const AIR_F = /* glsl */ `in vec2 vU; in vec3 vN, vP, vT; uniform vec3 uSun, uAir; uniform float uBuild, uK, uAirK; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSun - vP); float f = -dot(N, V), a = pow(clamp(f * 1.9, 0., 1.), 3.2), g = dot(N, L); vec3 c = mix(vec3(1., .36, .20), uAir, smoothstep(-.10, .45, g)); o = vec4(c * a * smoothstep(-.55, .5, g) * .95 * uAirK * smoothstep(.5, 1., uBuild) * uK, 0.); }`;

const BALL = new SphereGeometry(1, 96, 64);
export type BallOptions = { bump?: number; gloss?: number; air?: [number, number, number]; airK?: number; self?: number; tex?: number };
/** one world: the ball and the air around it */
export function ball(map: Texture, noise: Data3DTexture, time: { value: number }, o: BallOptions = {}) {
  const u: Uniforms = { tMap: { value: map }, uN: { value: noise }, uSun: { value: new Vector3() }, uAir: { value: new Vector3(...(o.air ?? [.5, .7, 1])) }, uBump: { value: o.bump ?? 0 }, uGloss: { value: o.gloss ?? 0 }, uBuild: { value: 1 }, uSelf: { value: o.self ?? 0 }, T: time, uK: { value: 1 }, uTex: { value: o.tex ?? 1024 }, uAirK: { value: o.airK ?? 1 }, uAmb: { value: 0 } };
  const m = new Mesh(BALL, solid(BALL_V, BALL_F, u)), a = new Mesh(BALL, solid(BALL_V, AIR_F, u, { blend: "add", side: 1, depthWrite: false })); a.scale.setScalar(1.13); a.renderOrder = 3; m.add(a); return { mesh: m, u, air: a };
}
export { BufferAttribute };
