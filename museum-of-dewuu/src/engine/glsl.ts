/* Shared shader code. Light is linear until the very last step (see post.ts). */

export const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp sampler2DShadow;
`;

export const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.03 + 7.1) * .28 + noise(p * 4.1 + 3.7) * .17; }
`;

/** reflections of the room: a small picture of it in all directions, corrected for where we stand */
export const ROOM = /* glsl */ `
uniform samplerCube tRoom, tRoomNight;
uniform vec3 uRoomLo, uRoomHi, uRoomAt;
uniform float uRoomK, uRoomLit;
vec3 room(vec3 p, vec3 r, float rough) {
  vec3 a = (uRoomHi - p) / r, b = (uRoomLo - p) / r;
  vec3 m = max(a, b);
  float t = min(min(m.x, m.y), m.z);
  vec3 d = p + r * t - uRoomAt;
  float l = rough * 6.5;
  vec3 c = vec3(0.);
  if (uRoomLit > .004) c += textureLod(tRoom, d, l).rgb * uRoomLit;
  if (uRoomLit < .996) c += textureLod(tRoomNight, d, l).rgb * (1. - uRoomLit);
  return c * uRoomK;
}
`;

/** the palace rises out of dark water and puts itself together, stone by stone, away from uBuildAt */
export const BUILD = /* glsl */ `
#ifdef BUILD
uniform float uBuild, uBuildAt;
float eOut(float u) { u = 1. - clamp(u, 0., 1.); return 1. - u * u * u; }
float eSnap(float u) { u = clamp(u, 0., 1.) - 1.; return 1. + 2.1 * u * u * u + 1.1 * u * u; }
float wave(float z) { return uBuild - abs(z - uBuildAt) * .062; }
float rise(float z) { return eOut(wave(z) / 1.7); }
mat3 about(vec3 a, float t) {
  float c = cos(t), s = sin(t); vec3 q = a * (1. - c);
  return mat3(q.x * a.x + c, q.x * a.y + s * a.z, q.x * a.z - s * a.y, q.y * a.x - s * a.z, q.y * a.y + c, q.y * a.z + s * a.x, q.z * a.x + s * a.y, q.z * a.y - s * a.x, q.z * a.z + c);
}
#endif
`;
