/* Shared shader code. Light is linear until the very last step (see post.ts). */

export const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DArray;
/* pow() has no answer below zero, not even for squares, and rounding can bring 1. - x there. Some phones then say "not a number". */
float sq(float x) { return x * x; }
float pw(float x, float y) { return pow(max(x, 0.), y); }
`;

export const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.03 + 7.1) * .28 + noise(p * 4.1 + 3.7) * .17; }
/* a pattern without lumps, for spreading errors evenly */
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rnd(ivec3 p) { return vec3(pcg(uvec3(p + 32768)) >> 8u) / 16777215.; }
`;

/** what one sees in a direction when nothing is in the way: stars in every size, and the milky way with its dust */
export const SKY = /* glsl */ `
uniform sampler3D uN;
uniform float uPix;      // how wide one pixel of the picture is, as an angle
uniform vec3 uMilky;     // the milky way: its axis
uniform float uMilk, uStars;
vec3 starColour(float t) { return t < .5 ? mix(vec3(1., .62, .38), vec3(1., .93, .84), t * 2.) : mix(vec3(1., .93, .84), vec3(.62, .76, 1.), t * 2. - 1.); }
vec3 starLayer(vec3 d, float n, float seed, float few, float px) {
  vec3 a = abs(d); float m = max(a.x, max(a.y, a.z));
  int f = a.x == m ? (d.x > 0. ? 0 : 1) : a.y == m ? (d.y > 0. ? 2 : 3) : (d.z > 0. ? 4 : 5);
  vec2 q = (f < 2 ? d.yz : f < 4 ? d.zx : d.xy) / m * n; vec2 c = floor(q);
  vec3 r = rnd(ivec3(c, f * 71 + int(seed)));
  if (r.z > few) return vec3(0.);
  vec3 k = rnd(ivec3(c.yx, f * 37 + int(seed) + 901));
  vec2 at = .2 + .6 * r.xy; float w = n * px * m * m; vec2 o = (q - c - at) / w; float e = dot(o, o);
  float big = pow(k.x, 9.), l = (.05 + .95 * big + .16 * k.y * k.y);
  float disc = exp(-e * mix(1.6, .62, big)) + big * .07 / (1. + e * .22) * (1. - smoothstep(.2, 1., sqrt(e) * w * 3.2));
  return starColour(k.z) * l * disc;
}
float milkBand(vec3 d) { float s = dot(d, uMilky); return exp(-s * s * 9.); }
vec3 milky(vec3 d) {
  float s = dot(d, uMilky); vec3 w = texture(uN, d * .33 + .1).rgb - .5; s += w.x * .16;
  float band = exp(-s * s * 34.), wide = exp(-s * s * 7.);
  float a = texture(uN, d * .62 + w * .22).r, b = texture(uN, d * 1.45 + w * .35 + .4).b, c = texture(uN, d * 3.3 + w * .3).g;
  float dust = smoothstep(.34, .74, a * .55 + b * .45 + .20 * exp(-s * s * 160.)) * exp(-s * s * 60.);
  vec3 glow = mix(vec3(.16, .20, .42), vec3(.95, .74, .60), band) * (band * (.55 + .8 * a) + wide * .10) * (.6 + .75 * c);
  glow *= 1. - .88 * dust; glow += vec3(.65, .10, .22) * pow(b * a, 3.) * band * 2.2 * (1. - dust);
  return glow * .135;
}
vec3 sky(vec3 d, float px) {
  vec3 c = milky(d) * uMilk; float m = milkBand(d);
  vec3 s = starLayer(d, 26., 3., .30, px) * 3.4 + starLayer(d, 64., 17., .34 + .30 * m, px) * 1.1 + starLayer(d, 150., 41., .22 + .55 * m, px) * .42;
  return c + s * uStars;
}
`;
