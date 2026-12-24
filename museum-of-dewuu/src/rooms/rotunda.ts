import { DataArrayTexture, GLSL3, Group, InstancedBufferAttribute, LinearFilter, Mesh, NoColorSpace, RGBAFormat, RawShaderMaterial, UnsignedByteType, Vector3, type InstancedBufferGeometry, type Texture } from "three";
import { bitmap, json, shapes, type Shape } from "../engine/assets";
import { HEAD, NOISE } from "../engine/glsl";
import type { Stage } from "../engine/stage";
import { fromBitmap, layers, tex } from "../engine/tex";
import type { Crop } from "../photos";
import { geometry } from "./gallery";

/* The domed room with eight sides. In seven of them stands a thin slab of marble with a light behind it,
   and the light draws a photo in the stone. The light of one slab was caught once, on all eight sides;
   moved round, the same pictures serve every other slab.
   Later one flame is lit, and every wall turns over, piece by piece, into small mirrors. */

export type Plan = { A: number; H: number; top: number; dome: number; eye: number; panel: number; candle: number; sky: number; tile: number };

/** the tiles of the big picture made of mirrors: 135 across, 163 up, 22,005 in all */
export const TILES = [135, 163] as const;
const PANEL = [2.376, 2.867] as const;

const VS = /* glsl */ `${HEAD}
in vec3 position, normal; in vec2 uv, luv; in float layer, side;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uA;
out vec3 vP, vN, vR, vQ, vK; out vec2 vU, vL; flat out int vM, vS;
void main() {
  float a = -.7853981634 * side, c = cos(a), s = sin(a);
  mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vR = r * (position - vec3(0., 0., uA)); vec4 w = modelMatrix * vec4(vR, 1.);
  vP = w.xyz; vN = r * normal; vU = uv; vL = luv; vM = int(layer + .5); vS = int(side + .5); vQ = position; vK = normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/* Light from one flame in a room full of mirrors */
const MIRRORS = /* glsl */ `
uniform vec3 uFlame; uniform float uFlameK, uRing, uTurn, uSimple;
/** a small piece of wall turns over when the wave comes to it: 0 stone, 1 mirror */
float turned(float d, float h) { return clamp((uTurn - d - h * 1.1) / 1.0, 0., 1.); }
/** the flame as seen from a, looking along d, not further than l; w: how wide a pixel is there */
vec3 flameAlong(vec3 a, vec3 d, float l, float w) {
  vec3 q = uFlame - a; float t = clamp(dot(q, d), 0., l); vec3 e = q - d * t; e.y *= .45;
  float r2 = dot(e, e), s = .017 + w;
  return (exp(-r2 / (s * s)) * 7. * (.017 / s) * vec3(1., .80, .48) + .0011 / (r2 + .004) * vec3(1., .52, .18)) * uFlameK;
}
vec3 lampAlong(vec2 q, float w) { q.x = abs(q.x) - 1.645; q.y = (q.y - 2.40) * .5; float r2 = dot(q, q), s = .014 + w; return (exp(-r2 / (s * s)) * 4.5 * (.014 / s) * vec3(1., .76, .42) + .0009 / (r2 + .004) * vec3(1., .48, .15)) * uRing; }
bool inArch(vec2 q, float g) { return q.y > 1.06 - g && (q.y < 2.76 ? abs(q.x) < 1.12 + g : (q.x * q.x) / ((1.12 + g) * (1.12 + g)) + (q.y - 2.76) * (q.y - 2.76) / ((.98 + g) * (.98 + g)) < 1.); }
/** what a mirror sees: the room, and in its mirrors the room again, and again */
vec3 endless(vec3 p, vec3 d) {
  vec3 c = vec3(0.), k = vec3(1.); float way = length(p);
  int n = uSimple > .5 ? 3 : 8;
  for (int i = 0; i < 8; i++) {
    if (i >= n) break;
    float best = 1e5; vec2 nn = vec2(0.);
    for (int j = 0; j < 4; j++) {
      float a = .7853981634 * float(j); vec2 ax = vec2(sin(a), -cos(a));
      float dn = dot(d.xz, ax), t = (sign(dn) * 4.3 - dot(p.xz, ax)) / (abs(dn) < 1e-4 ? 1e-4 : dn);
      if (t > .002 && t < best) { best = t; nn = ax * sign(dn); }
    }
    float yy = p.y + d.y * best;
    if (yy < 0.) {                    // the polished floor
      float t = -p.y / d.y; c += k * flameAlong(p, d, t, way * .0014); way += t; p += d * t;
      vec3 to = uFlame - p; float r2 = dot(to, to);
      c += k * mix(vec3(.030, .055, .040), vec3(.46, .33, .20), smoothstep(1.9, 1.7, length(p.xz))) * (uFlame.y / sqrt(r2) / (r2 + .4) * 1.3 * uFlameK + .07 * uRing);
      d.y = -d.y; p.y = .001; k *= vec3(.46, .48, .44); continue;
    }
    c += k * flameAlong(p, d, best, way * .0014); way += best;
    vec3 h = p + d * best; vec2 tg = vec2(-nn.y, nn.x), q = vec2(dot(h.xz, tg), h.y);
    float w = way * .0014;
    if (yy > 4.86) {                  // up into the dome: gold and little stars
      vec2 g = vec2(atan(h.x, h.z) * 9., yy * 2.7), id = floor(g), f = fract(g) - .5; float s = hash(id), rr = max(.13, w * 4.);
      f -= (vec2(hash(id + 2.), hash(id + 4.)) - .5) * .7;
      c += k * (vec3(.05, .032, .016) + vec3(1., .66, .28) * exp(-dot(f, f) / (rr * rr)) * s * s * .9 * (.16 / rr)) * (uFlameK * .7 + uRing * .5); break;
    }
    float off = .327 / max(dot(d.xz, nn), .12); vec3 e = h - d * off; c += k * lampAlong(vec2(dot(e.xz, tg), e.y), w);
    vec3 to = uFlame - h; float r2 = dot(to, to), lam = max(dot(-to.xz, nn), 0.) / sqrt(r2), sx = abs(q.x) - 1.645, sy = q.y - 2.4;
    float E = lam / (r2 + .4) * 2.6 * uFlameK + (.035 + .055 / (sx * sx + sy * sy + .12)) * uRing;
    if (!inArch(q, 0.)) {
      bool rim = inArch(q, .085); vec2 g = vec2(q.x + q.y, q.x - q.y) * 6.4, id = floor(g) + float(i) * 7., f = fract(g) - .5;
      float s = hash(id), rr = max(.12, w * 7.);
      vec3 wall = rim ? vec3(1., .58, .18) * 1.5 : mix(vec3(.24, .145, .06), vec3(.80, .52, .24), s * s);
      f -= (vec2(hash(id + 3.), hash(id + 5.)) - .5) * .5;
      c += k * wall * E + (rim ? vec3(0.) : k * exp(-dot(f, f) / (rr * rr)) * (.12 / rr) * s * vec3(1., .74, .40) * 1.7 * (uFlameK * .7 + uRing * .5));
      break;
    }
    c += k * vec3(.012, .016, .014) * E;
    d.xz -= 2. * dot(d.xz, nn) * nn; p = h; p.xz -= nn * .004; k *= vec3(.84, .85, .81);
  }
  return c;
}
/** a wall of small convex mirrors: every one of them holds its own little flame */
vec3 pieces(vec3 P, vec3 N, vec3 V, float px, vec3 tint, vec2 id, vec2 f, vec3 E) {
  float h1 = hash(id), h2 = hash(id + 17.3);
  vec3 T = normalize(cross(vec3(0., 1., .02), N)), B = cross(N, T);
  vec3 n = normalize(N + T * ((h1 - .5) * .30 + f.x * .46) + B * ((h2 - .5) * .30 + f.y * .46)), r = reflect(-V, n);
  float rr = max(.055, px * .85), ex = 2. / (rr * rr), k = .055 / rr;
  vec3 L = uFlame - P; float d = length(L), c = max(dot(r, L / d), 0.);
  vec3 col = vec3(1., .76, .42) * (pow(c, ex) * 9. * k + pow(c, 26.) * .16) * uFlameK;
  if (uRing > .01) for (int i = 0; i < 4; i++) {
    float a = .3926990817 + 1.5707963268 * float(i) + (h2 > .5 ? .7853981634 : 0.); vec3 M = normalize(vec3(sin(a) * 4.3, 2.4, -cos(a) * 4.3) - P);
    c = max(dot(r, M), 0.); col += vec3(1., .66, .32) * (pow(c, ex) * 6. * k + pow(c, 22.) * .06) * uRing;
  }
  float up = r.y * .5 + .5;
  col += mix(vec3(.040, .024, .012), vec3(.20, .118, .046), up * h1) * (uFlameK * 1.5 / (1. + d * d * .10) + uRing * .5);
  // behind the glass there is paint
  return col * tint + tint * E * (.10 + .20 * h2);
}`;

const SIDE = /* glsl */ `${HEAD}
in vec3 vP, vN, vR, vQ, vK; in vec2 vU, vL; flat in int vM, vS; out vec4 o;
uniform sampler2DArray tArt, tLight;
uniform vec3 uTint[8]; uniform vec3 uEye, uTop; uniform float uSky, uTime, uSoft, uTopY, uDome;
#ifdef FLOOR
uniform sampler2D tMirror, tFloor; uniform mat4 uMirrorVP; uniform float uMirrorK;
#endif
${NOISE}${MIRRORS}
vec3 sq(vec3 c) { return c * c; }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 E = sq(texture(tLight, vec3(vL, 9.)).rgb) * uTop.z * uSky + sq(texture(tLight, vec3(vL, 8.)).rgb) * uTop.y * vec3(1., .62, .30) * (uFlameK * 1.9 + uRing * .5);
  for (int k = 0; k < 8; k++) if (uTint[k].r > .002) E += sq(texture(tLight, vec3(vL, float((vS - k + 8) % 8))).rgb) * uTop.x * uTint[k] * uSoft;
  float nv = clamp(dot(N, V), 0., 1.), fres = pow(1. - nv, 5.);
  vec3 c;
#ifdef FLOOR
  // dark green marble with ivory petals and a star of honey stone
  float an = atan(vR.x, -vR.z), ra = length(vR.xz);
  float cloud = fbm(vR.xz * 1.6 + fbm(vR.xz * 3.1) * 1.3), vein = smoothstep(.030, .0, abs(fbm(vR.xz * 2.3 + 9.) - .5));
  vec3 green = mix(vec3(.008, .026, .021), vec3(.020, .070, .054), cloud) + vein * vec3(.10, .13, .11);
  vec3 ivory = vec3(.60, .55, .47) * (.86 + .22 * cloud);
  vec3 base = green;
  float w = 2. / 900. * length(uEye - vP), line = 0.;
  if (ra < 1.78) base = texture(tFloor, .5 + vec2(vR.x, -vR.z) / vec2(6.8, 5.6)).rgb;
  line += smoothstep(.018 + w, .010, abs(ra - 1.80));
  // two rings of lotus petals
  for (int i = 0; i < 2; i++) {
    float r0 = i == 0 ? 1.86 : 2.62, r1 = i == 0 ? 2.62 : 3.42, n = i == 0 ? 24. : 32., u = (ra - r0) / (r1 - r0);
    if (u > 0. && u < 1.) {
      float a = (fract(an / 6.2831853 * n) - .5) * 6.2831853 / n * ra, hw = 3.14159265 / n * ra * .90;
      float shape = hw * (u < .42 ? sqrt(max(0., 1. - pow((.42 - u) / .44, 2.))) : 1. - pow((u - .42) / .58, 1.7));
      float e = abs(a) - shape;
      base = mix(base, i == 0 ? ivory : mix(green, vec3(.42, .20, .05), .75), smoothstep(w, -w, e + .012));
      base = mix(base, i == 0 ? vec3(.40, .15, .04) : ivory, smoothstep(w, -w, abs(a) - shape * .5 + .03) * smoothstep(.10, .16, u));
      line += smoothstep(.012 + w, .005, abs(e)) * .9;
    }
  }
  line += smoothstep(.020 + w, .012, abs(ra - 3.48));
  base = mix(base, vec3(.62, .36, .10), clamp(line, 0., 1.) * .9);
  vec4 q = uMirrorVP * vec4(vP, 1.); vec2 s = q.xy / q.w * .5 + .5;
  s += (vec2(noise(vP.xz * 2.3), noise(vP.xz * 2.3 + 40.)) - .5) * .0045;
  vec3 m = textureLod(tMirror, s, .6).rgb * .55 + (textureLod(tMirror, s + vec2(0., .004), 1.6).rgb + textureLod(tMirror, s - vec2(0., .004), 1.6).rgb) * .225;
  float k = (.09 + .88 * pow(1. - nv, 2.8)) * uMirrorK;
  k = mix(k, min(1., k * 1.6 + .12), smoothstep(0., 2., uTurn));
  c = base * E * (1. - k * .7) + m * k;
#else
  vec3 base, spec = vec3(.04);
  if (vM <= 4) base = texture(tArt, vec3(vU, float(vM))).rgb;
  vec3 art = base;
  if (vM == 4) { float g = smoothstep(.02, .22, base.r - base.b); spec = mix(vec3(.02), base * 1.3 + .05, g); base *= mix(1., .7, g); }
  else if (vM == 5) { base = vec3(.012, .017, .016); spec = vec3(.06); }
  else if (vM >= 6) { base = vec3(.20, .12, .035); spec = vec3(1., .66, .26); }
  // soft highlights from every glowing stone
  vec3 R = reflect(-V, N), hi = vec3(0.);
  for (int k = 0; k < 8; k++) if (uTint[k].r > .002) {
    float a = .7853981634 * float(k); vec3 at = vec3(sin(a) * 4.2, 2.3, -cos(a) * 4.2), L = normalize(at - vR);
    hi += uTint[k] * uSoft * (pow(max(dot(R, L), 0.), 22.) * 1.1 + pow(max(dot(R, L), 0.), 5.) * .16);
  }
  vec3 Lf = uFlame - vR; float df = length(Lf); Lf /= df;
  hi += vec3(1., .62, .28) * uFlameK * (pow(max(dot(R, Lf), 0.), 60.) * 2.2 + pow(max(dot(R, Lf), 0.), 6.) * .10) / (1. + df * df * .12);
  c = base * E + (spec + (1. - spec) * fres * .8) * hi * (vM >= 6 ? 1.5 : vM == 4 ? .9 : .5);
  if (uTurn > 0. && vM < 5) {
    // the wall as a flat plan, cut into small pieces
    vec3 kn = abs(vK); float size = vM == 4 ? .115 : .078;
    vec2 q = vM == 4 ? vec2(vQ.x, uDome * atan(vQ.y - uTopY, length(vR.xz))) : kn.z > .6 ? vQ.xy : kn.x > kn.y ? vQ.zy : vQ.xz;
    vec2 g = vec2(q.x + q.y, q.x - q.y) * .7071 / size, id = floor(g) + float(vS) * 61., f = fract(g) - .5;
    float h = hash(id + 3.), d = length(vR - uFlame), t = turned(d, h);
    if (t > 0.) {
      float px = clamp(length(vec2(length(dFdx(q)), length(dFdy(q)))) / size, .001, 1.);
      float e = t * t * (3. - 2. * t), co = cos(e * 3.14159265), fl = h > .5 ? f.x : f.y, w = abs(fl) / max(abs(co), .02);
      vec2 f2 = h > .5 ? vec2(f.x / max(abs(co), .02) * -1., f.y) : vec2(f.x, f.y / max(abs(co), .02) * -1.);
      float gold = smoothstep(.02, .22, art.r - art.b), sat = max(max(art.r, art.g), art.b) - min(min(art.r, art.g), art.b);
      vec3 tint = vM == 4 ? mix(vec3(.10, .24, .74), vec3(1.4, .92, .40), gold) : mix(vec3(1.05, 1., .92), art * 2.2, smoothstep(.10, .34, sat));
      vec3 seam = vec3(.22, .12, .035) * E;
      vec3 glass = pieces(vR, N, V, px, tint, id, f2, E);
      float edge = smoothstep(.5, .5 - max(.045, px), max(abs(f2.x), abs(f2.y)));
      vec3 back = mix(seam, glass, edge);
      vec3 front = c;
      // while it turns you see the edge of the piece, and light behind it
      vec3 gap = vec3(1., .55, .18) * .30 * uFlameK * sin(e * 3.14159265);
      c = w > .5 ? gap : co > 0. ? front * (.4 + .6 * co) : back * (.5 + .5 * abs(co));
      if (t >= 1.) c = back;
    }
  }
#endif
  o = vec4(c, 0.);
}`;

const GLOW_VS = /* glsl */ `${HEAD}
in vec3 position; in vec2 uv; in float side; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uA;
out vec3 vP, vV, vR, vN; out vec2 vU; flat out int vS; uniform vec3 uEye;
void main() {
  float a = -.7853981634 * side, c = cos(a), s = sin(a); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vR = r * (position - vec3(0., 0., uA)); vec4 w = modelMatrix * vec4(vR, 1.);
  vP = w.xyz; vU = uv; vS = int(side + .5); vV = transpose(r) * (uEye - w.xyz); vN = r * vec3(0., 0., 1.);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/* Light behind carved marble: where the stone is thin it is bright and golden, where it is thick it is dark.
   After a while the stone remembers the colours. Later these seven become the big mirrors. */
const GLOW = /* glsl */ `${HEAD}
in vec3 vP, vV, vR, vN; in vec2 vU; flat in int vS; out vec4 o;
uniform sampler2DArray tPhotos; uniform sampler2D tMarble, tTiles; uniform vec4 uCrop[8]; uniform float uOn[8], uTrue[8], uTime, uMosaic, uGather; uniform vec3 uFrom[8], uEye;
${NOISE}${MIRRORS}
float lum(vec3 c) { return dot(c, vec3(.3, .58, .12)); }
vec3 stone() {
  float on = uOn[vS];
  vec2 px = vec2(1. / 640., 1. / 768.) * 1.6;
  // thickness of the carving, a little parallax inside the stone
  vec3 V = normalize(vV); vec2 uv = clamp(vU - V.xy / max(V.z, .3) * .005, .002, .998);
  vec3 ph = texture(tPhotos, vec3(uv, float(vS))).rgb;
  float l = lum(ph), lx = lum(texture(tPhotos, vec3(uv + vec2(px.x, 0.), float(vS))).rgb), ly = lum(texture(tPhotos, vec3(uv + vec2(0., px.y), float(vS))).rgb);
  float thin = pow(clamp(l * 1.18 + .008, 0., 1.), .86);
  vec3 m = texture(tMarble, vU * vec2(1.1, 1.35) + float(vS) * .37).rgb;
  float vein = mix(1., clamp(lum(m) / .66, .3, 1.15), .42);      // faces keep a clean skin
  // the lamp behind wakes up in the middle and spreads
  vec2 q = vU - vec2(.5, .46); float r = length(q * vec2(1., 1.15));
  float spread = smoothstep(r * 1.25 - .34, r * 1.25 + .02, on * 1.25 - .15) * smoothstep(0., .25, on);
  float pool = mix(1.18, .62, smoothstep(.1, .85, r));
  vec3 warm = mix(vec3(.72, .22, .045), vec3(1.22, .86, .56), thin);
  vec3 lit = warm * thin * 1.02 * vein * pool;
  // seen in its own colours, still through stone
  vec3 own = ph * (.88 * mix(1., vein, .4)) * pool * vec3(1.06, .99, .91) + .008;
  lit = mix(lit, own, uTrue[vS] * .92);
  // carved edges catch the light of the neighbours
  vec3 N = normalize(vec3((l - lx) * 5., (l - ly) * 5., 1.));
  vec3 L = normalize(uFrom[vS]); float side = max(dot(N, L), 0.), near = smoothstep(.17, .95, length(uFrom[vS]));
  vec3 face = m * (.002 + (.014 + .10 * side * side) * near) * (1. - .55 * spread) * vec3(1., .82, .62);
  vec3 to = uFlame - vR; float fd = dot(to, to);
  return lit * spread + face + m * (vec3(.020, .024, .040) * .12 + vec3(1., .52, .20) * uFlameK * (.34 + 1.5 * max(N.x * .4 + N.z * .5, 0.)) / (1.2 + fd));
}
void main() {
  vec3 c = vec3(0.), V = normalize(uEye - vP), N = normalize(vN);
  vec2 size = vec2(${PANEL[0].toFixed(3)}, ${PANEL[1].toFixed(3)}), n = vec2(17., 20.5), g = vU * n, id = floor(g), f = fract(g) - .5;
  float h = hash(id + float(vS) * 31.), d = length(vR - uFlame), t = uTurn > 0. ? turned(d, h) : 0.;
  if (t < 1.) c = stone();
  if (t > 0.) {
    float h2 = hash(id * 1.7 + 5.), e = t * t * (3. - 2. * t), co = cos(e * 3.14159265), w = abs(f.x) / max(abs(co), .02);
    float px = max(fwidth(vU.x) * n.x, .001);
    vec3 T = normalize(cross(vec3(0., 1., 0.), N)), nn = normalize(N + T * (h - .5) * .0035 + vec3(0., 1., 0.) * (h2 - .5) * .0035);
    vec3 glass = endless(vR + N * .16, reflect(-V, nn)) * (.90 + .1 * h) + vec3(.004, .006, .006);
    glass *= mix(.62, 1., smoothstep(.5, .5 - max(.012, px * 1.2), max(abs(f.x / max(abs(co), .02)), abs(f.y))));
    vec3 gap = vec3(1., .55, .18) * .30 * uFlameK * sin(e * 3.14159265);
    c = t >= 1. ? glass : w > .5 ? gap : co > 0. ? c * (.4 + .6 * co) : glass * abs(co);
  }
  if (vS == 0 && uMosaic > 0.) {
    // the picture made of small mirrors
    vec2 n2 = vec2(${TILES[0]}., ${TILES[1]}.), g2 = vU * n2, i2 = floor(g2), f2 = fract(g2) - .5, mid = (i2 + .5) / n2;
    float a = hash(i2 + .7), b = hash(i2 * 1.3 + 9.), r = length((mid - vec2(.56, .55)) * vec2(1., 1.2));
    float k = clamp((uMosaic * 1.9 - r - a * .55) / .34, 0., 1.);
    if (k > 0.) {
      float e = k * k * (3. - 2. * k), co = cos((1. - e) * 1.5707963), px = max(fwidth(vU.x) * n2.x, .001);
      vec3 ph = texture(tTiles, mid).rgb;
      vec3 T = normalize(cross(vec3(0., 1., 0.), N)), nn = normalize(N + T * (a - .5) * .16 + vec3(0., 1., 0.) * (b - .5) * .16), rr = reflect(-V, nn), L = normalize(uFlame - vR);
      float gl = pow(max(dot(rr, L), 0.), 90.) + .9 * pow(max(dot(rr, normalize(vec3(sin(uTime * .5) * 3., 3.4, 2.))), 0.), 160.) * (1. - uGather);
      // when it is finished it glows from inside, so every colour is right
      vec3 tile = ph * (.80 + .34 * a) * mix(.78, 1.10, uGather) + (ph * .8 + .25) * vec3(1., .82, .55) * gl * 1.8 * uFlameK * (1. - uGather);
      float edge = smoothstep(.5, .5 - max(.10, px), max(abs(f2.x) / max(co, .02), abs(f2.y)));
      c = mix(c, tile * mix(mix(.35, .94, smoothstep(.25, .7, px)), 1., edge), abs(f2.x) < co * .5 || px > .7 ? min(1., e * 3.) : 0.);
      o = vec4(c, 0.); return;
    }
  }
  o = vec4(c, 0.);
}`;

export class Rotunda {
  readonly group = new Group();
  /** how bright each stone is (0 to 1), and how much of the real colours it shows */
  readonly on = new Float32Array(8);
  readonly colours = new Float32Array(8);
  readonly sky = { value: 0.25 };
  /** the one flame (seen from the middle of the room), and the small lamps along the walls */
  readonly flame = { value: new Vector3(0, 1.36, 0) };
  readonly flameK = { value: 0 };
  readonly ring = { value: 0 };
  /** metres the turning of the tiles has come; the picture made of mirrors, and how much it glows */
  readonly turn = { value: 0 };
  readonly mosaic = { value: 0 };
  readonly gather = { value: 0 };
  readonly mirrorK = { value: 1 };
  /** middle of the room */
  readonly at = new Vector3();
  plan!: Plan;
  ready = false;
  private soft = { value: 1 };
  private tint = Array.from({ length: 8 }, () => new Vector3());
  private hue = Array.from({ length: 8 }, () => new Vector3(1, 0.62, 0.34));
  private from = Array.from({ length: 8 }, () => new Vector3(0, 0.4, 1));

  constructor(private stage: Stage) {}

  /** photos: which one stands in which side (side 4 is the way in), with the part that is shown */
  async load(photos: { side: number; photo: string; crop: Crop }[], tiles: { photo: string; crop: Crop }, at: Vector3) {
    const [plan, shape, sheet, art, marble, floor] = await Promise.all([
      json<Plan>("/rooms/rotunda.json"), shapes("/rooms/rotunda.bin"), bitmap("/rooms/rotunda.webp"),
      layers(["marble", "spandrel", "silk", "dado", "vault"].map((n) => `/art/${n}.webp`), 512), tex("/art/marble.webp", { wrap: "mirror" }), tex("/art/floor.webp", { wrap: "repeat", sharp: 8 }),
    ]);
    this.plan = plan; this.at.copy(at); this.group.position.copy(at);
    const st = this.stage, canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true })!; };

    // light: ten small pictures in one sheet
    const n = plan.tile, ld = new Uint8Array(n * n * 4 * 10), lx = canvas(n, n);
    for (let i = 0; i < 10; i++) { lx.drawImage(sheet, (i % 5) * n, Math.floor(i / 5) * n, n, n, 0, 0, n, n); ld.set(lx.getImageData(0, 0, n, n).data, i * n * n * 4); }
    sheet.close();
    const light = new DataArrayTexture(ld, n, n, 10);
    light.format = RGBAFormat; light.type = UnsignedByteType; light.colorSpace = NoColorSpace; light.minFilter = light.magFilter = LinearFilter; light.needsUpdate = true;

    // the photos; bitmaps come upside down (first row at the bottom), so the crop does too
    const W = 640, H = 768, data = new Uint8Array(W * H * 4 * 8), x = canvas(W, H);
    for (const p of photos) {
      const b = await bitmap(`/photos/${p.photo}.webp`), [u, v, w, h] = p.crop;
      x.drawImage(b, u * b.width, (1 - v - h) * b.height, w * b.width, h * b.height, 0, 0, W, H); b.close();
      const d = x.getImageData(0, 0, W, H).data; data.set(d, p.side * W * H * 4);
      let r = 0, g = 0, l = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; l += d[i + 2]; }
      const m = Math.max(r, g, l) || 1; this.hue[p.side].set(0.35 + 0.65 * (r / m) ** 2, 0.35 + 0.65 * (g / m) ** 2, 0.35 + 0.65 * (l / m) ** 2);
    }
    const tp = new DataArrayTexture(data, W, H, 8);
    tp.format = RGBAFormat; tp.type = UnsignedByteType; tp.colorSpace = "srgb"; tp.minFilter = tp.magFilter = LinearFilter; tp.needsUpdate = true;
    // one colour for every small mirror
    const tb = await bitmap(`/photos/${tiles.photo}.webp`), tx = canvas(TILES[0], TILES[1]), [u, v, w, h] = tiles.crop;
    tx.imageSmoothingQuality = "high";
    tx.drawImage(tb, u * tb.width, (1 - v - h) * tb.height, w * tb.width, h * tb.height, 0, 0, TILES[0], TILES[1]); tb.close();
    const tt: Texture = fromBitmap(tx.canvas, { mips: false });

    const flame = { uFlame: this.flame, uFlameK: this.flameK, uRing: this.ring, uTurn: this.turn, uSimple: st.inMirror };
    const base = { uEye: st.eye, uTime: st.time, uA: { value: plan.A }, ...flame };
    const own = { ...base, tArt: { value: art }, tLight: { value: light }, uTint: { value: this.tint }, uTop: { value: new Vector3(plan.panel, plan.candle, plan.sky) }, uSky: this.sky, uSoft: this.soft, uTopY: { value: plan.top }, uDome: { value: plan.dome } };
    const wall = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: SIDE, side: 2, uniforms: own });
    const ground = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: SIDE, side: 2, defines: { FLOOR: "" }, uniforms: { ...own, tFloor: { value: floor }, tMirror: st.mirrorMap, uMirrorVP: st.mirrorVP, uMirrorK: this.mirrorK } });
    const add = (s: Shape, sides: number[], mat: RawShaderMaterial, pick?: (m: number) => boolean) => {
      let part = s;
      if (pick) { const keep: number[] = []; for (let i = 0; i < s.F.length; i += 3) if (pick(s.M![s.F[i]])) keep.push(s.F[i], s.F[i + 1], s.F[i + 2]); part = { ...s, F: new Uint16Array(keep) }; }
      const g = geometry(part, true) as InstancedBufferGeometry;
      g.setAttribute("side", new InstancedBufferAttribute(new Float32Array(sides), 1)); g.instanceCount = sides.length;
      const mesh = new Mesh(g, mat); mesh.frustumCulled = false; this.group.add(mesh); return mesh;
    };
    const all = [0, 1, 2, 3, 4, 5, 6, 7], closed = all.filter((k) => k !== 4);
    add(shape.side, all, wall, (m) => m !== 8);
    st.noMirror.push(add(shape.side, all, ground, (m) => m === 8));
    add(shape.fill, closed, wall);
    add(shape.panel, closed, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: GLOW_VS, fragmentShader: GLOW, side: 2, uniforms: { ...base, tPhotos: { value: tp }, tMarble: { value: marble }, tTiles: { value: tt }, uOn: { value: this.on }, uTrue: { value: this.colours }, uFrom: { value: this.from }, uMosaic: this.mosaic, uGather: this.gather } }));
    this.group.visible = false;
    st.scene.add(this.group);
    this.ready = true;
  }

  update() {
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const on = this.on[k] * this.on[k]; sum += on;
      this.tint[k].set(1, 0.62, 0.34).lerp(this.hue[k], this.colours[k]).multiplyScalar(on);
      // which neighbour lights this carving from the side
      let x = 0, s = 0; for (let j = 0; j < 8; j++) { const d = ((j - k + 12) % 8) - 4, w = this.on[j]; if (d) { x += Math.sin((d * Math.PI) / 4) * w; s += w; } }
      this.from[k].set(x * 0.8, 0.35, 0.5).multiplyScalar(0.3 + s);
    }
    // our eyes get used to the light
    this.soft.value = 1 / (1 + 0.62 * Math.max(0, sum - 1));
  }
}
