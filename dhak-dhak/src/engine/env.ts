import { CubeReflectionMapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, RGBAFormat, UnsignedByteType, WebGLCubeRenderTarget, type RawShaderMaterial, type Texture, type WebGLRenderer } from "three";
import { pass, Screen } from "./post";

/* The room the metal reflects. Gold has no look of its own: it is a picture of the lamps around it. So the lamps are
   built with care (large soft boxes, tall strips, a few bare bulbs) and then blurred once for every roughness. */
const LEVELS = 7, SIZE = 256;
const DIR = /* glsl */ `
uniform int uFace;
vec3 dirOf(vec2 uv) { vec2 p = uv * 2. - 1.; return normalize(uFace == 0 ? vec3(1., -p.y, -p.x) : uFace == 1 ? vec3(-1., -p.y, p.x) : uFace == 2 ? vec3(p.x, 1., p.y) : uFace == 3 ? vec3(p.x, -1., -p.y) : uFace == 4 ? vec3(p.x, -p.y, 1.) : vec3(-p.x, -p.y, -1.)); }
`;
/** a studio for jewellery, drawn with a few rectangles of light */
export const STUDIO = /* glsl */ `
in vec2 vUv; out vec4 o;
${DIR}
uniform vec3 uLow, uHigh; uniform float uSoft;
float box(vec3 d, vec3 at, vec3 side, vec2 size, float soft) { at = normalize(at); vec3 u = normalize(side - at * dot(side, at)), v = cross(at, u); float k = dot(d, at); if (k <= .02) return 0.; vec2 p = abs(vec2(dot(d, u), dot(d, v)) / k) - size; return 1. - smoothstep(-soft, soft, max(p.x, p.y)); }
float bulb(vec3 d, vec3 at, float r) { return exp(-pow((1. - dot(d, normalize(at))) / (r * r), 1.)); }
void main() {
  vec3 d = dirOf(vUv); vec3 c = mix(uLow, uHigh, smoothstep(-.7, .9, d.y));
  c += vec3(1., .93, .84) * 7.5 * box(d, vec3(-.25, 1., .42), vec3(1, 0, 0), vec2(.62, .34), .05) * (.62 + .38 * smoothstep(-.6, .6, d.x));      // the big one above
  c += vec3(1., .95, .88) * 9. * box(d, vec3(-1., .16, .42), vec3(0, 0, 1), vec2(.13, .78), .03);                                               // a tall strip on the left
  c += vec3(1., .78, .66) * 5. * box(d, vec3(1., .05, .30), vec3(0, 0, 1), vec2(.16, .62), .04);                                                  // a warm one on the right
  c += vec3(.86, .92, 1.) * 11. * box(d, vec3(.62, .30, -1.), vec3(1, 0, 0), vec2(.07, .70), .03);                                                // behind it, cool
  c += vec3(1., .9, .8) * 8. * box(d, vec3(-.8, .25, -1.), vec3(1, 0, 0), vec2(.05, .60), .03);
  c += vec3(1., .86, .74) * .55 * box(d, vec3(.1, -.12, 1.), vec3(1, 0, 0), vec2(.7, .42), .35);                                                  // a dim card behind the camera
  c += vec3(1., .55, .32) * .5 * box(d, vec3(0., -1., .2), vec3(1, 0, 0), vec2(.8, .7), .5);                                                      // the table, warm
  c += vec3(1., .85, .62) * 46. * (bulb(d, vec3(.45, .62, .75), .035) + bulb(d, vec3(-.55, -.18, .85), .028) + bulb(d, vec3(.8, -.35, .5), .03) + bulb(d, vec3(-.9, .75, -.1), .03) + bulb(d, vec3(.2, .2, -1.), .035));
  o = vec4(c, 1.);
}`;
const FILTER = /* glsl */ `
in vec2 vUv; out vec4 o;
${DIR}
uniform samplerCube t; uniform float uRough, uSize, uScale; uniform bool uCode;
vec3 take(vec3 d, float l) { vec3 c = textureLod(t, d, l).rgb; return uCode ? c * c * uScale : c * uScale; }
float vdc(uint b) { b = (b << 16u) | (b >> 16u); b = ((b & 0x55555555u) << 1u) | ((b & 0xAAAAAAAAu) >> 1u); b = ((b & 0x33333333u) << 2u) | ((b & 0xCCCCCCCCu) >> 2u); b = ((b & 0x0F0F0F0Fu) << 4u) | ((b & 0xF0F0F0F0u) >> 4u); b = ((b & 0x00FF00FFu) << 8u) | ((b & 0xFF00FF00u) >> 8u); return float(b) * 2.3283064365386963e-10; }
void main() {
  vec3 n = dirOf(vUv); if (uRough < .02) { o = vec4(min(take(n, 0.), vec3(60.)), 1.); return; }
  vec3 up = abs(n.y) < .99 ? vec3(0, 1, 0) : vec3(1, 0, 0), x = normalize(cross(up, n)), y = cross(n, x), s = vec3(0.); float a = uRough * uRough, w = 0.;
  const uint N = 96u;
  for (uint i = 0u; i < N; i++) {
    vec2 e = vec2((float(i) + .5) / float(N), vdc(i)); float ph = e.x * 6.28318, ct = sqrt((1. - e.y) / (1. + (a * a - 1.) * e.y)), st = sqrt(max(0., 1. - ct * ct));
    vec3 h = (x * cos(ph) + y * sin(ph)) * st + n * ct, l = reflect(-n, h); float nl = dot(n, l); if (nl <= 0.) continue;
    float q = ct * ct * (a * a - 1.) + 1., pdf = a * a / (3.14159 * q * q) * .25, lod = .5 * log2(6. * uSize * uSize / (float(N) * pdf * 12.566 + 1e-5)) + 1.;
    s += min(take(l, max(0., lod)), vec3(60.)) * nl; w += nl;
  }
  o = vec4(s / max(w, 1e-4), 1.);
}`;

const cube = (hdr: boolean, size: number, levels: number, auto = false) => {
  const r = new WebGLCubeRenderTarget(size, { type: hdr ? HalfFloatType : UnsignedByteType, format: RGBAFormat, colorSpace: LinearSRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: auto, depthBuffer: false });
  if (!auto) for (let i = 0; i < levels; i++) (r.texture as unknown as { mipmaps: object[] }).mipmaps.push({});
  r.texture.mapping = CubeReflectionMapping; return r;
};
const lodRough = (l: number) => { const y = l / (LEVELS - 1); return y >= 1 ? 1 : (1.7 - Math.sqrt(1.7 * 1.7 - 4 * .7 * y)) / (2 * .7); };

let screen: Screen | null = null, soft: RawShaderMaterial | null = null;
/** blurs a cube once for every roughness. code: the picture holds the root of the light, white means `scale` */
export function soften(gl: WebGLRenderer, hdr: boolean, from: Texture, fromSize: number, o: { code?: boolean; scale?: number; size?: number } = {}) {
  screen ??= new Screen(); soft ??= pass(FILTER, { t: { value: null }, uFace: { value: 0 }, uRough: { value: 0 }, uSize: { value: SIZE }, uScale: { value: 1 }, uCode: { value: false } });
  const S = o.size ?? SIZE, r = cube(hdr, S, LEVELS), u = soft.uniforms; u.t.value = from; u.uSize.value = fromSize; u.uScale.value = o.scale ?? 1; u.uCode.value = !!o.code;
  for (let l = 0; l < LEVELS; l++) { const s = S >> l; r.viewport.set(0, 0, s, s); u.uRough.value = l === 0 ? 0 : lodRough(l); for (let f = 0; f < 6; f++) { u.uFace.value = f; screen.level(gl, soft, r, f, l); } }
  u.t.value = null; gl.setRenderTarget(null); return r;
}
/** the round picture of a chamber (studio/chamber.py): where a direction lies in it, and how bright a dot is */
export const PANO = /* glsl */ `
vec2 panoAt(vec3 d) { float th = acos(clamp(-d.z, -1., 1.)), r = atan(1.2 * th) / 1.3135; vec2 q = d.xy; float l = length(q); return (l < 1e-5 ? vec2(0.) : q / l) * r * .5 + .5; }
vec3 light3(vec3 c) { return c * c * c * 8.; }
`;
const TO_CUBE = /* glsl */ `
in vec2 vUv; out vec4 o; ${DIR} ${PANO} uniform sampler2D t; uniform float uK, uLamps, uPale;
float box(vec3 d, vec3 at, vec3 side, vec2 size, float soft) { at = normalize(at); vec3 u = normalize(side - at * dot(side, at)), v = cross(at, u); float k = dot(d, at); if (k <= .02) return 0.; vec2 p = abs(vec2(dot(d, u), dot(d, v)) / k) - size; return 1. - smoothstep(-soft, soft, max(p.x, p.y)); }
void main() { vec3 d = dirOf(vUv); vec2 q = panoAt(d); vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += light3(textureLod(t, q + (vec2(float(i & 1), float(i >> 1)) - .5) * .0011, 1.).rgb); c *= .25; c = mix(c, vec3(dot(c, vec3(.3, .6, .1))), uPale) * uK;
  // the lamps of a photographer: they are not in the room, but in the metal
  c += uLamps * (vec3(1., .90, .78) * 3.4 * box(d, vec3(-.35, 1., .75), vec3(1, 0, 0), vec2(.60, .26), .10) + vec3(1., .94, .86) * 4.2 * box(d, vec3(-1., .22, .75), vec3(0, 0, 1), vec2(.10, .62), .04) + vec3(1., .80, .62) * 2.6 * box(d, vec3(1., .10, .55), vec3(0, 0, 1), vec2(.13, .55), .05) + vec3(1., .92, .82) * 3. * box(d, vec3(.75, .5, -1.), vec3(1, 0, 0), vec2(.06, .5), .04));
  o = vec4(c, 1.); }`;
export function chamberLight(gl: WebGLRenderer, hdr: boolean, pano: Texture, o: { k: number; lamps?: number; pale?: number }) {
  screen ??= new Screen(); const raw = cube(hdr, SIZE, 1, true), m = pass(TO_CUBE, { uFace: { value: 0 }, t: { value: pano }, uK: { value: o.k }, uLamps: { value: o.lamps ?? 1 }, uPale: { value: o.pale ?? .3 } }); for (let f = 0; f < 6; f++) { m.uniforms.uFace.value = f; screen.level(gl, m, raw, f, 0); }
  const out = soften(gl, hdr, raw.texture, SIZE); raw.dispose(); m.dispose(); return out;
}
/** the studio as a finished light */
export function studio(gl: WebGLRenderer, hdr: boolean, o: { low?: [number, number, number]; high?: [number, number, number]; code?: string } = {}) {
  screen ??= new Screen(); const raw = cube(hdr, SIZE, 1, true), m = pass(o.code ?? STUDIO, { uFace: { value: 0 }, uLow: { value: o.low ?? [.012, .006, .007] }, uHigh: { value: o.high ?? [.05, .032, .034] }, uSoft: { value: 0 } });
  for (let f = 0; f < 6; f++) { m.uniforms.uFace.value = f; screen.level(gl, m, raw, f, 0); }
  const out = soften(gl, hdr, raw.texture, SIZE); raw.dispose(); m.dispose(); return out;
}
