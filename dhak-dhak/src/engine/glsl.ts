/* Shared shader code. Light is linear until the very last step (see post.ts).
   The alpha of the picture says how far out of focus a point is: -1 in front, 0 sharp, +1 behind. */

export const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
precision highp sampler2DShadow;
precision highp sampler2DArray;
/* pow() has no answer below zero, and rounding can bring 1. - x there. Some phones then say "not a number" */
float sq(float x) { return x * x; }
float pw(float x, float y) { return pow(max(x, 0.), y); }
float sat(float x) { return clamp(x, 0., 1.); }
`;

export const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float noise1(float p) { float i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(hash1(i), hash1(i + 1.), f); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.03 + 7.1) * .28 + noise(p * 4.1 + 3.7) * .17; }
/* a pattern without lumps, for spreading errors evenly */
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;

/** how far out of focus: uLens = (distance that is sharp, strength, how much of it counts in front, -) */
export const LENS = /* glsl */ `
uniform vec4 uLens;
float blur(float dist) { float c = uLens.y * (1. - uLens.x / max(dist, 1e-3)); return clamp(c < 0. ? c * uLens.z : c, -1., 1.); }
`;

/** the film curve and its inverse: photos are bent the other way first, so they come out exactly as they were taken */
export const CURVE = /* glsl */ `
const vec3 LUMA = vec3(.2627, .678, .0593);
vec3 curve(vec3 x) {
  float l = dot(x, LUMA);
  x = mix(x, vec3(l), smoothstep(1.4, 11., l) * .6);
  const float a = 2.35, b = .045, c = 2.28, d = .60, e = .12;
  return clamp(x * (a * x + b) / (x * (c * x + d) + e), 0., 1.);
}
vec3 uncurve(vec3 y) {
  const float a = 2.35, b = .045, c = 2.28, d = .60, e = .12; y = min(y, vec3(.93));
  vec3 A = a - y * c, B = b - y * d; return (-B + sqrt(B * B + 4. * A * y * e)) / (2. * A);
}
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
`;

/** light from all around (a cube, softer with every level) and one lamp with a shadow */
export const LIGHT = /* glsl */ `
uniform samplerCube uEnv;
uniform mat3 uEnvTurn;
uniform float uEnvK;
uniform vec3 uKeyAt, uKeyCol, uBounce;
uniform highp sampler2DShadow uShade;
uniform float uShadeOn, uShadePx, uShadeK;
const float LODS = 6.;
float lodOf(float rough) { return LODS * rough * (1.7 - .7 * rough); }
vec3 env(vec3 d, float rough) { return textureLod(uEnv, uEnvTurn * d, lodOf(rough)).rgb * uEnvK; }
vec3 around(vec3 n) { return textureLod(uEnv, uEnvTurn * n, LODS).rgb * uEnvK; }
vec2 brdf(float rough, float nv) { vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d + 1e-6); }
float vis(float nl, float nv, float a) { float k = a * .5 + .05; return .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)); }
float shade(vec4 s, float nl) {
  if (uShadeOn < .5) return 1.;
  vec3 p = s.xyz / s.w * .5 + .5; if (p.z > 1. || any(lessThan(p.xy, vec2(.002))) || any(greaterThan(p.xy, vec2(.998)))) return 1.;
  p.z -= .0012 + .0035 * (1. - nl); float r = 0., a = ign(gl_FragCoord.xy) * 6.283; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)) * uShadePx;
  r += texture(uShade, vec3(p.xy + m * vec2(.9, .2), p.z)); r += texture(uShade, vec3(p.xy + m * vec2(-.7, .9), p.z)); r += texture(uShade, vec3(p.xy + m * vec2(-.3, -1.3), p.z)); r += texture(uShade, vec3(p.xy + m * vec2(1.6, -1.2), p.z)); r += texture(uShade, vec3(p.xy + m * vec2(-1.9, -.3), p.z));
  return mix(1., r * .2, uShadeK);
}
/* what is hidden in a corner of gold is not black: it sees more gold */
vec3 deep(float ao, vec3 col) { return vec3(pow(ao, 1. - .82 * col.r), pow(ao, 1. - .82 * col.g), pow(ao, 1. - .82 * col.b)); }
`;
