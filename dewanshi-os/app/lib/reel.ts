import { loadImage } from "./asset";
import { full } from "../content";

/* The projector behind "Our Story": photos with real depth, a night road, and lights that can
   leave one place for another. Raw WebGL2, no library. Everything is measured in CSS pixels from
   the top left, like the rest of the page. */

export type Crop = [number, number, number, number];
export type M4 = number[];

export const I4 = (): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function mul(a: M4, b: M4): M4 {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
export const move = (x: number, y: number, z = 0): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const size = (s: number): M4 => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
export function turn(x: number, y: number, z: number): M4 {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  const X = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
  const Y = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
  const Z = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  return mul(Z, mul(X, Y));
}

/** where a second frame of the same moment sits on the first one: scale, turn (degrees), x, y (in its own pixels) */
type Warp = { s: number; r: number; x: number; y: number; w: number; h: number };
/** three frames taken a second apart, lined up so only the two of them move */
export const LINED_UP: Record<string, Warp> = {
  "015": { s: 1.0095, r: 0.7, x: 10.1, y: -3.4, w: 844, h: 1500 },
  "016": { s: 1.0049, r: 1.09, x: 21.1, y: 20.1, w: 844, h: 1500 },
};
const STILL = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
const warps = new Map<string, Float32Array>();
function warpOf(id: string) {
  const w = LINED_UP[id];
  if (!w) return STILL;
  let m = warps.get(id);
  if (!m) {
    const a = (w.r * Math.PI) / 180;
    const [c, s] = [Math.cos(a) * w.s, Math.sin(a) * w.s];
    m = new Float32Array([c, (s * w.w) / w.h, 0, (-s * w.h) / w.w, c, 0, w.x / w.w, w.y / w.h, 1]);
    warps.set(id, m);
  }
  return m;
}

export type Print = {
  /** its middle, its size (the picture, without its paper) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** turned: around z, y, x */
  rz?: number;
  ry?: number;
  rx?: number;
  scale?: number;
  /** instead of x, y and the turns above */
  m?: M4;
  crop?: Crop;
  round?: number;
  /** paper (or a mirror's rim) around the picture: left, top, right, bottom */
  rim?: [number, number, number, number];
  paper?: [number, number, number];
  /** a second picture over the first */
  over?: string | null;
  mix?: number;
  /** 0: fades in, 1: a line of gold light carries it across */
  sweep?: number;
  /** how far apart near and far are, and where we look from */
  deep?: number;
  /** another photo's depth, when it is the same moment */
  depth?: string;
  push?: number;
  lookX?: number;
  lookY?: number;
  alpha?: number;
  light?: number;
  /** colour (1) or almost none (0), and how much of the picture has come up in the bath */
  color?: number;
  develop?: number;
  shade?: number;
  shadow?: number;
  /** only inside a heart: x, y, size */
  heart?: [number, number, number] | null;
};

export type Lamps = {
  /** where they are: 0 road, 1 garba, 2 gold dust */
  from: number;
  to: number;
  k: number;
  alpha: number;
  travel: number;
  spin: number;
  horizon: number;
  /** the middle of the dance floor, how wide it is */
  floor: [number, number, number];
  /** the highest a string of bulbs may hang */
  top: number;
  /** kept free for words: middle, half width, half height */
  hole?: [number, number, number, number];
  bright?: number;
};

const QUAD_V = `#version 300 es
layout(location=0) in vec2 a;
uniform vec2 uHalf, uSize;
uniform vec4 uRim;
uniform float uPad, uFar;
uniform mat4 uM;
out vec2 vP;
void main() {
  vec2 lo = -uSize * .5 - uRim.xy - uPad;
  vec2 hi = uSize * .5 + uRim.zw + uPad;
  vec2 p = mix(lo, hi, a);
  vP = p;
  vec4 q = uM * vec4(p, 0., 1.);
  gl_Position = vec4((q.x - uHalf.x) / uHalf.x, -(q.y - uHalf.y) / uHalf.y, 0., 1.);
  // a little perspective, seen from the middle of the screen
  float w = 1. - q.z / uFar;
  gl_Position.w = max(w, .02);
}`;

const PHOTO_F = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uSize, uLook;
uniform vec4 uRim, uCrop;
uniform vec3 uPaper, uHeart;
uniform sampler2D uA, uB, uD;
uniform mat3 uWa, uWb;
uniform float uRound, uMix, uSweep, uDeep, uPush, uAlpha, uLight, uColor, uDevelop, uShade, uShadow, uTime, uPx, uHasD, uPad, uBack;
out vec4 o;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float dot2(vec2 v) { return dot(v, v); }
float heart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.) return sqrt(dot2(p - vec2(.25, .75))) - sqrt(2.) / 4.;
  return sqrt(min(dot2(p - vec2(0., 1.)), dot2(p - .5 * max(p.x + p.y, 0.)))) * sign(p.x - p.y);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 rimMid = (uRim.zw - uRim.xy) * .5;
  vec2 outer = uSize * .5 + (uRim.xy + uRim.zw) * .5;
  float rim = max(max(uRim.x, uRim.y), max(uRim.z, uRim.w));
  float dOut = box(vP - rimMid, outer, uRound);
  float aOut = clamp(.5 - dOut / uPx, 0., 1.);
  vec4 c = vec4(0.);
  if (uHeart.z > 0.) {
    vec2 h = (vP - uHeart.xy) / uHeart.z;
    float dh = heart(vec2(h.x, .56 - h.y)) * uHeart.z;
    float in1 = clamp(.5 - dh / uPx, 0., 1.);
    aOut *= in1;
  }
  vec2 t = vP / uSize + .5;
  if (uBack > .5) t.x = 1. - t.x;
  vec2 uv = uCrop.xy + t * uCrop.zw;
  // measured out here: inside the branch the edge pixels would guess a wrong size
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  if (aOut > 0.) {
    // the picture itself
    if (uHasD > .5 && (uDeep > 0. || uPush != 0.)) {
      // near things move more than far things
      vec2 at = uv;
      vec2 mid = uCrop.xy + uCrop.zw * vec2(.5, .45);
      for (int i = 0; i < 6; i++) {
        float d = textureLod(uD, at, 0.).r - .55;
        at = mid + (uv - mid) / (1. + uPush * (d + .35)) - uLook * uDeep * d * uCrop.zw;
      }
      uv = at;
    }
    vec2 ua = (uWa * vec3(uv, 1.)).xy;
    vec3 col = textureGrad(uA, ua, gx, gy).rgb;
    float gold = 0.;
    if (uMix > 0.) {
      vec3 b = textureGrad(uB, (uWb * vec3(uv, 1.)).xy, gx, gy).rgb;
      if (uSweep > .5) {
        float k = t.x * .72 + t.y * .28 + (noise(vec2(t.y * 7., uTime * .6)) - .5) * .05;
        float s = mix(-.12, 1.12, uMix);
        vec3 was = col;
        col = mix(b, col, smoothstep(s - .012, s + .012, k));
        float e = abs(k - s);
        float on = smoothstep(0., .06, uMix) * smoothstep(1., .94, uMix);
        if (uSweep > 1.5) {
          col = mix(b, was, smoothstep(s - .16, s + .16, k)) + vec3(1., .86, .66) * exp(-e * e * 70.) * on * .75;
        } else {
        // sparks that fall off the line, round ones, each with its own flicker
        float dust = 0.;
        for (int l = 0; l < 2; l++) {
          vec2 g = vP / (l == 0 ? 15. : 9.) + vec2(float(l) * 7.3, -uTime * (.5 + .4 * float(l)));
          vec2 id = floor(g);
          float r1 = hash(id + 1.7);
          vec2 c0 = vec2(.25 + .5 * hash(id + 5.1), .25 + .5 * hash(id + 9.4));
          float r = length(fract(g) - c0);
          float tw = pow(.5 + .5 * sin(uTime * (3. + r1 * 6.) + r1 * 50.), 2.);
          dust += step(.5, r1) * (smoothstep(.12, .0, r) * 1.5 + smoothstep(.42, .0, r) * .28) * tw;
        }
        gold = on * (exp(-e * 80.) * 1.1 + exp(-e * 15.) * .3 + dust * exp(-e * 9.) * 1.2);
        }
      } else col = mix(col, b, uMix);
    }
    // coming up in the bath: first the dark shapes, then the colours
    float g = dot(col, vec3(.3, .59, .11));
    col = mix(vec3(g), col, uColor);
    if (uDevelop < 1.) {
      vec3 milk = vec3(.32, .25, .25) * (1. - uDevelop * .75);
      float v = smoothstep(0., 1., uDevelop * 1.9 - g * .75);
      col = mix(milk, col, v);
    }
    col *= uLight;
    col = min(col, vec3(1.)) + max(uLight - 1.3, 0.) * .25;
    col += vec3(1., .74, .34) * gold;
    col += (hash(vP + fract(uTime) * 91.) - .5) * .034;
    float dIn = box(vP, uSize * .5, max(uRound - rim, rim > 0. ? 2. : 0.));
    float in2 = rim > 0. ? clamp(.5 - dIn / uPx, 0., 1.) : 1.;
    vec3 paper = uPaper * (1. - .035 * noise(vP * .9)) * (1. - .16 * exp(-max(dIn, 0.) * .55) * step(0., dIn));
    if (uBack > .5 && uBack < 1.5) { in2 = 0.; }
    c.rgb = mix(paper, col, in2) * uShade;
    c.a = aOut;
  }
  if (uShadow > 0. && aOut < 1. && uHeart.z <= 0.) {
    float ds = box(vP - rimMid - vec2(0., uPad * .22), outer, uRound + 6.);
    float s = smoothstep(uPad * .72, -uPad * .3, ds);
    s = s * s * uShadow * (1. - c.a);
    c.rgb = c.rgb * c.a / max(c.a + s, .001);
    c.a = c.a + s;
  }
  c.a *= uAlpha;
  o = vec4(c.rgb * c.a, c.a);
}`;

const FULL_V = `#version 300 es
layout(location=0) in vec2 a;
uniform vec2 uHalf;
out vec2 vP;
void main() { vP = a * uHalf * 2.; gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`;

const BACK_F = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uHalf, uAt;
uniform vec3 uEdge, uMidC;
uniform float uR, uTime, uAlpha;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  float d = length((vP - uAt) / uR);
  vec3 c = mix(uMidC, uEdge, smoothstep(0., 1., d));
  c += (hash(vP + fract(uTime) * 37.) - .5) * .022;
  o = vec4(max(c, 0.) * uAlpha, uAlpha);
}`;

const ROAD_F = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uHalf;
uniform float uHorizon, uTravel, uBeam, uAlpha, uTime, uWarm, uRows;
uniform vec2 uFirst;
uniform sampler2D uWords;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash1(float n) { return fract(sin(n * 91.17) * 43758.5); }
float noise1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash1(i), hash1(i + 1.), f); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float H = uHalf.y * 2.;
  float f = H * .8;
  float y = vP.y - uHorizon;
  float x = vP.x - uHalf.x;
  vec3 c;
  vec3 haze = mix(vec3(.30, .13, .27), vec3(.55, .23, .20), uWarm);
  if (y < 0.) {
    // sky: a town far away, some stars, the moon
    float k = clamp(-y / uHorizon, 0., 1.);
    c = mix(haze, vec3(.055, .038, .105), smoothstep(0., .42, k));
    c = mix(c, vec3(.024, .017, .055), smoothstep(.35, 1., k));
    vec2 g = vP / 26.;
    vec2 id = floor(g);
    float s = hash(id);
    float r = length(fract(g) - vec2(.2 + .6 * hash(id + 3.), .2 + .6 * hash(id + 7.)));
    c += step(.86, s) * smoothstep(.07, .0, r) * (.35 + .65 * sin(uTime * (1. + s * 3.) + s * 40.) * .5 + .3) * smoothstep(.2, .7, k);
    // hills and trees slide by slowly
    float u = x / f;
    float hill = noise1(u * 5. + uTravel * .004 + 4.) * .055 + noise1(u * 17. + uTravel * .012) * .018;
    float tree = noise1(u * 60. + uTravel * .05) * .022 * step(.32, noise1(u * 3. + uTravel * .02 + 9.));
    float yy = -y / f;
    c = mix(c, vec3(.05, .026, .062), smoothstep(hill + .004, hill, yy));
    c = mix(c, vec3(.02, .014, .03), smoothstep(hill * .45 + tree + .003, hill * .45 + tree, yy));
  } else {
    float z = 1.25 * f / max(y, .5);
    float X = x * z / f;
    float px = z / f;
    float w = z + uTravel;
    // two pools of light from the car
    float pool = exp(-pow((X - 1.1) / (1.5 + z * .13), 2.)) + exp(-pow((X + 1.1) / (1.5 + z * .13), 2.));
    float beam = uBeam * pool * exp(-z / 26.) * smoothstep(.9, 5.5, z) * 1.35;
    float road = smoothstep(3.75 + px, 3.75 - px, abs(X));
    vec3 tar = vec3(.05, .046, .054) + .022 * (noise(vec2(X * 26., w * 9.)) - .35) * exp(-z / 9.) + .012 * (noise(vec2(X * 1.3, w * .35)) - .5);
    vec3 side = vec3(.022, .027, .024) + .03 * noise(vec2(X * 2.4, w * 1.1)) * exp(-z / 12.);
    c = mix(side, tar, road) * (1. + beam * vec3(5.2, 4.7, 4.1));
    float thin = clamp(.09 / px, 0., 1.);
    // words painted on the lane: row after row, uFirst.x is where they begin, uFirst.y how long each one is
    float row = (w - uFirst.x) / uFirst.y;
    float n = floor(row);
    float word = 0.;
    float lane = 1.;
    if (n >= 0. && n < uRows) {
      float v = clamp(1. - (row - n) / .86, 0., 1.);
      float u = X / 4.3 + .5;
      vec2 at = vec2(u, (n + v) / uRows);
      vec2 dx = vec2(px / 4.3, 0.);
      vec2 dy = vec2(0., (z * z / (1.25 * f)) / uFirst.y / .86 / uRows);
      if (u > 0. && u < 1. && row - n < .86) word = textureGrad(uWords, at, dx * .7, dy * .5).r;
      word *= .8 + .2 * noise(vec2(X * 16., w * 9.));
      lane = 0.;
    } else if (row > -.4 && row < uRows + .2) lane = 0.;
    float dash = lane * smoothstep(.09 + px, .09 - px * .4, abs(X)) * smoothstep(.46, .44, fract(w / 8.5)) * thin;
    float edge = smoothstep(.07 + px, .07 - px * .4, abs(abs(X) - 3.42)) * thin;
    c += vec3(1., .93, .78) * (dash * .95 + edge * .55) * (.10 + beam * 1.25);
    c = mix(c, vec3(1., .95, .86) * (.16 + beam * 1.5), word * .94);
    // cat's eyes along the edge
    vec2 e = vec2(abs(X) - 3.6, (fract(w / 4.25) - .5) * 4.25 * .35);
    c += vec3(1., .62, .22) * smoothstep(.09, .0, length(e)) * (.15 + beam * 3.) * step(1.6, z);
    c = mix(c, vec3(.045, .024, .055), smoothstep(26., 120., z));
  }
  c += (hash(vP + fract(uTime) * 37.) - .5) * .02;
  o = vec4(max(c, 0.) * uAlpha, uAlpha);
}`;

const LAMP_V = `#version 300 es
layout(location=0) in vec4 a;
uniform vec2 uHalf;
uniform float uFrom, uTo, uK, uTravel, uSpin, uHorizon, uTime, uDpr, uBright;
uniform vec3 uFloor;
uniform vec4 uHole;
uniform float uTop;
out vec4 vC;
out float vSoft;
const float TAU = 6.2831853;
struct L { vec2 p; float s; vec4 c; float soft; };
L road(vec4 a) {
  L l;
  float f = uHalf.y * 2. * .8;
  float n = floor(a.x * 26.);
  float side = a.y < .5 ? -1. : 1.;
  float z = mod(n * 9. - uTravel, 234.) + .6;
  // most lights are the lamps; the rest are windows and cars far away
  if (a.z < .3) {
    vec3 w = vec3(side * 5.4, 4.7, z);
    l.p = vec2(uHalf.x + w.x * f / z, uHorizon - (w.y - 1.25) * f / z);
    l.s = clamp(f * .34 / z, 2.5, 150.);
    l.c = vec4(1., .72, .36, clamp(1.2 - z / 210., .0, 1.) * smoothstep(.6, 3., z) * .34);
    l.soft = 1.;
  } else {
    float far = (a.x - .5) * 2.;
    l.p = vec2(uHalf.x + far * uHalf.x * 1.5, uHorizon - 1. - pow(a.w, 3.) * uHalf.y * .07);
    l.s = 2. + 2.6 * a.y;
    l.c = vec4(mix(vec3(1., .66, .34), vec3(1., .9, .75), a.y), .5 * step(.4, a.w) * (.6 + .4 * sin(uTime * 2. + a.x * 90.)));
    l.soft = .5;
  }
  return l;
}
L garba(vec4 a) {
  L l;
  if (a.z < .17) {
    // bulbs on strings from wall to wall
    float row = floor(a.w * 3.);
    float u = fract(a.x * 7.13 + a.y);
    float x = u * 2. - 1.;
    float dip = (1. - x * x) * (.10 + .035 * row);
    float sway = sin(uTime * .8 + row * 2. + x * 2.) * .006;
    l.p = vec2(uHalf.x * (1. + x * 1.04) + sway * uHalf.x, uTop + uHalf.y * 2. * (row * .026 + dip * .72 + sway));
    l.s = 13. + 5. * a.y;
    vec3 tone = a.y < .55 ? vec3(1., .76, .38) : a.y < .78 ? vec3(1., .42, .5) : vec3(1., .9, .7);
    l.c = vec4(tone, .5 + .22 * sin(uTime * (1.4 + a.x * 2.) + a.y * 30.));
    l.soft = .72;
    return l;
  }
  // rings of dancers, every other ring goes the other way
  float ring = floor(a.w * 5.);
  float dir = mod(ring, 2.) < .5 ? 1. : -1.;
  float R = .46 + ring * .21;
  float th = a.x * TAU + dir * uSpin * (1.15 - ring * .12) + ring;
  float step2 = abs(sin(th * (9. + ring * 2.) + uTime * 3.));
  float zz = sin(th) * R;
  float per = 1. / (1. - zz * .34);
  l.p = uFloor.xy + vec2(cos(th) * R * uFloor.z * per, zz * uFloor.z * .27 * per - step2 * 5. * per);
  l.s = (5.5 + 5. * a.y) * per * (.62 + uFloor.z / 900.);
  vec3 c = a.y < .4 ? vec3(1., .74, .3) : a.y < .6 ? vec3(1., .32, .5) : a.y < .8 ? vec3(.35, .8, .72) : vec3(.55, .45, 1.);
  l.c = vec4(c, (.42 + .5 * step2) * (.62 + .5 * per - .3));
  l.soft = .55;
  return l;
}
L dust(vec4 a) {
  L l;
  float up = fract(a.w + uTime * (.012 + .02 * a.y));
  l.p = vec2(uHalf.x * 2. * fract(a.x * 3.7 + sin(uTime * .15 + a.y * 9.) * .03 + a.z), uHalf.y * 2. * (1.06 - up * 1.12));
  l.s = 2.2 + 13. * pow(a.z, 9.) + 3. * a.y;
  l.c = vec4(mix(vec3(1., .66, .28), vec3(1., .86, .6), a.y), (.10 + .5 * pow(.5 + .5 * sin(uTime * (.6 + a.y * 1.7) + a.x * 60.), 3.)) * sin(up * 3.14159));
  l.soft = .8;
  return l;
}
L at(float k, vec4 a) { if (k < .5) return road(a); if (k < 1.5) return garba(a); return dust(a); }
void main() {
  L A = at(uFrom, a);
  L B = at(uTo, a);
  float k = smoothstep(0., 1., clamp(uK * 1.7 - a.y * .7, 0., 1.));
  // on the way they swing round, they don't just slide
  vec2 mid = mix(A.p, B.p, k);
  vec2 d = B.p - A.p;
  mid += vec2(-d.y, d.x) * .22 * sin(k * 3.14159) * (a.z - .3);
  gl_Position = vec4((mid.x - uHalf.x) / uHalf.x, -(mid.y - uHalf.y) / uHalf.y, 0., 1.);
  gl_PointSize = min(mix(A.s, B.s, k), 160.) * uDpr * 2.4;
  vC = mix(A.c, B.c, k);
  vC.a *= uBright;
  if (uHole.z > 0.) vC.a *= smoothstep(.82, 1.2, length((mid - uHole.xy) / uHole.zw));
  vSoft = mix(A.soft, B.soft, k);
}`;

const LAMP_F = `#version 300 es
precision mediump float;
in vec4 vC;
in float vSoft;
uniform float uAlpha;
out vec4 o;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float core = smoothstep(.34, .12, r);
  float glow = pow(max(0., 1. - r), 2.4);
  float a = (core * .95 + glow * vSoft * .7) * vC.a * uAlpha;
  o = vec4((vC.rgb + core * .45) * a, 0.);
}`;

type Tex = { t: WebGLTexture; w: number; h: number };
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

const N_LAMPS = 760;

export class Reel {
  canvas = document.createElement("canvas");
  ok = false;
  w = 1;
  h = 1;
  dpr = 1;
  time = 0;
  /** where she looks from: -1 to 1 */
  lookX = 0;
  lookY = 0;
  private gl!: WebGL2RenderingContext;
  private photo!: Prog;
  private back!: Prog;
  private roadP!: Prog;
  private lamp!: Prog;
  /** drawn on a canvas here, so it can't be loaded again */
  private drawn = new Set<string>();
  private quad!: WebGLVertexArrayObject;
  private pts!: WebGLVertexArrayObject;
  private tex = new Map<string, Tex>();
  private dep = new Map<string, Tex>();
  private busy = new Map<string, Promise<void>>();
  private want = new Set<string>();
  private none!: Tex;
  private big: number;
  private dead = false;
  private words: Tex | null = null;
  private rows = 0;

  constructor() {
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    this.big = mem <= 3 ? 1024 : 1500;
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) return;
    this.gl = gl;
    try {
      this.photo = this.make(QUAD_V, PHOTO_F);
      this.back = this.make(FULL_V, BACK_F);
      this.roadP = this.make(FULL_V, ROAD_F);
      this.lamp = this.make(LAMP_V, LAMP_F);
    } catch (e) {
      if (process.env.NODE_ENV !== "production") console.error(e);
      return;
    }
    this.quad = gl.createVertexArray()!;
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.pts = gl.createVertexArray()!;
    gl.bindVertexArray(this.pts);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const a = new Float32Array(N_LAMPS * 4);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.none = { t: gl.createTexture()!, w: 1, h: 1 };
    gl.bindTexture(gl.TEXTURE_2D, this.none.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.ok = true;
  }

  private make(vs: string, fs: string): Prog {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i)!.name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  resize(w: number, h: number, dpr: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.dpr = dpr;
    const W = Math.round(this.w * dpr);
    const H = Math.round(this.h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
  }

  /* ── pictures ── */

  has(id: string) {
    return this.tex.has(id);
  }
  /** load these and let go of every other one */
  keep(ids: string[]) {
    this.want = new Set(ids);
    for (const id of [...this.tex.keys()]) if (!this.want.has(id) && !this.drawn.has(id)) this.drop(id);
    return Promise.all(ids.map((id) => this.load(id)));
  }
  private drop(id: string) {
    const t = this.tex.get(id);
    const d = this.dep.get(id);
    if (t) this.gl.deleteTexture(t.t);
    if (d) this.gl.deleteTexture(d.t);
    this.tex.delete(id);
    this.dep.delete(id);
  }
  load(id: string): Promise<void> {
    if (this.tex.has(id) || !this.ok) return Promise.resolve();
    const was = this.busy.get(id);
    if (was) return was;
    const p = (async () => {
      const depth = id === "us" ? "054" : id;
      const [img, dep] = await Promise.all([loadImage(full(id)), loadImage(`/photos/depth/${depth}.jpg`).catch(() => null)]);
      const pic = await shrink(img, this.big);
      if (this.dead || !this.want.has(id)) return;
      this.tex.set(id, this.upload(pic));
      if (dep) this.dep.set(id, this.upload(dep));
      if ("close" in pic) pic.close();
    })()
      .catch(() => {})
      .finally(() => this.busy.delete(id));
    this.busy.set(id, p);
    return p;
  }
  /** something drawn on a normal canvas */
  paint(id: string, c: HTMLCanvasElement) {
    if (!this.ok) return;
    this.drawn.add(id);
    const old = this.tex.get(id);
    if (old) this.gl.deleteTexture(old.t);
    this.tex.set(id, this.upload(c));
  }
  private upload(src: TexImageSource & { width: number; height: number }): Tex {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { t, w: src.width, h: src.height };
  }

  /* ── one frame ── */

  begin() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.03, 0.018, 0.035, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  private use(p: Prog) {
    this.gl.useProgram(p.p);
    this.gl.uniform2f(p.u.uHalf, this.w / 2, this.h / 2);
    if (p.u.uTime) this.gl.uniform1f(p.u.uTime, this.time % 1000);
    return p.u;
  }

  /** the colour of the room */
  room(edge: [number, number, number], mid: [number, number, number], x: number, y: number, r: number, alpha = 1) {
    if (alpha <= 0) return;
    const gl = this.gl;
    const u = this.use(this.back);
    gl.uniform3fv(u.uEdge, edge);
    gl.uniform3fv(u.uMidC, mid);
    gl.uniform2f(u.uAt, x, y);
    gl.uniform1f(u.uR, r);
    gl.uniform1f(u.uAlpha, alpha);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** all white, for a flash */
  white(k: number) {
    if (k > 0.002) this.room([1, 0.985, 0.96], [1, 0.985, 0.96], this.w / 2, this.h / 2, this.w, Math.min(1, k));
  }

  /** white paint for the road, one short line per row */
  paintRoad(rows: string[], font: string) {
    if (!this.ok) return;
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 230 * rows.length;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    rows.forEach((r, i) => {
      const t = r.toUpperCase();
      g.font = `800 200px ${font}`;
      const s = Math.min(1.25, 940 / g.measureText(t).width);
      g.save();
      g.translate(512, 230 * i + 122);
      g.scale(s, 1);
      g.fillText(t, 0, 0);
      g.restore();
    });
    const gl = this.gl;
    if (this.words) gl.deleteTexture(this.words.t);
    this.words = this.upload(c);
    this.rows = rows.length;
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
  }

  road(o: { horizon: number; travel: number; beam: number; alpha: number; warm: number; first: number; long: number }) {
    if (o.alpha <= 0) return;
    const gl = this.gl;
    const u = this.use(this.roadP);
    gl.uniform1f(u.uHorizon, o.horizon);
    gl.uniform1f(u.uTravel, o.travel);
    gl.uniform1f(u.uBeam, o.beam);
    gl.uniform1f(u.uAlpha, o.alpha);
    gl.uniform1f(u.uWarm, o.warm);
    gl.uniform1f(u.uRows, this.words ? this.rows : 0);
    gl.uniform2f(u.uFirst, o.first, o.long);
    gl.uniform1i(u.uWords, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, (this.words ?? this.none).t);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  lamps(o: Lamps) {
    if (o.alpha <= 0) return;
    const gl = this.gl;
    const u = this.use(this.lamp);
    gl.uniform1f(u.uFrom, o.from);
    gl.uniform1f(u.uTo, o.to);
    gl.uniform1f(u.uK, o.k);
    gl.uniform1f(u.uTravel, o.travel);
    gl.uniform1f(u.uSpin, o.spin);
    gl.uniform1f(u.uHorizon, o.horizon);
    gl.uniform3fv(u.uFloor, o.floor);
    gl.uniform1f(u.uTop, o.top);
    gl.uniform4fv(u.uHole, o.hole ?? [0, 0, 0, 0]);
    gl.uniform1f(u.uAlpha, o.alpha);
    gl.uniform1f(u.uBright, o.bright ?? 1);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.bindVertexArray(this.pts);
    gl.drawArrays(gl.POINTS, 0, N_LAMPS);
  }

  /** one photo (or one piece of paper) */
  print(id: string, o: Print, back = 0) {
    const alpha = o.alpha ?? 1;
    const a = this.tex.get(id);
    if (alpha <= 0 || !a) return false;
    const gl = this.gl;
    const u = this.use(this.photo);
    const mix = o.over && this.tex.has(o.over) ? o.mix ?? 0 : 0;
    const b = mix > 0 ? this.tex.get(o.over!)! : a;
    const d = this.dep.get(o.depth ?? id) ?? this.dep.get(id);
    const sc = o.scale ?? 1;
    const m = o.m ?? mul(move(o.x, o.y), mul(turn(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0), size(sc)));
    const rim = o.rim ?? [0, 0, 0, 0];
    const shadow = o.shadow ?? 0;
    const pad = shadow > 0 ? Math.min(46, Math.max(o.w, o.h) * 0.16) + 2 : 1.5;
    gl.uniformMatrix4fv(u.uM, false, m);
    gl.uniform2f(u.uSize, o.w, o.h);
    gl.uniform4fv(u.uRim, rim);
    gl.uniform1f(u.uPad, pad);
    gl.uniform1f(u.uFar, Math.max(this.w, this.h) * 1.7);
    gl.uniform4fv(u.uCrop, o.crop ?? [0, 0, 1, 1]);
    gl.uniform3fv(u.uPaper, o.paper ?? [0.985, 0.965, 0.945]);
    gl.uniform3fv(u.uHeart, o.heart ?? [0, 0, 0]);
    gl.uniform1f(u.uRound, o.round ?? 0);
    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uSweep, o.sweep ?? 0);
    gl.uniform1f(u.uDeep, o.deep ?? 0);
    gl.uniform1f(u.uPush, o.push ?? 0);
    gl.uniform2f(u.uLook, o.lookX ?? this.lookX, o.lookY ?? this.lookY);
    gl.uniform1f(u.uAlpha, alpha);
    gl.uniform1f(u.uLight, o.light ?? 1);
    gl.uniform1f(u.uColor, o.color ?? 1);
    gl.uniform1f(u.uDevelop, o.develop ?? 1);
    gl.uniform1f(u.uShade, o.shade ?? 1);
    gl.uniform1f(u.uShadow, shadow);
    gl.uniform1f(u.uPx, 1.2 / (this.dpr * Math.max(0.05, o.m ? 1 : sc)));
    gl.uniform1f(u.uHasD, d ? 1 : 0);
    gl.uniform1f(u.uBack, back);
    gl.uniformMatrix3fv(u.uWa, false, warpOf(id));
    gl.uniformMatrix3fv(u.uWb, false, o.over ? warpOf(o.over) : STILL);
    gl.uniform1i(u.uA, 0);
    gl.uniform1i(u.uB, 1);
    gl.uniform1i(u.uD, 2);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.t);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, (d ?? this.none).t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.t);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  destroy() {
    this.dead = true;
    if (!this.ok) return;
    this.ok = false;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.tex.clear();
    this.dep.clear();
  }
}

/** big photos are made smaller before they go to the graphics chip, off the main thread where possible */
async function shrink(img: HTMLImageElement, most: number): Promise<HTMLImageElement | ImageBitmap> {
  const k = most / Math.max(img.naturalWidth, img.naturalHeight);
  if (typeof createImageBitmap !== "function") return img;
  try {
    return k < 0.95
      ? await createImageBitmap(img, { resizeWidth: Math.round(img.naturalWidth * k), resizeHeight: Math.round(img.naturalHeight * k), resizeQuality: "high" })
      : await createImageBitmap(img);
  } catch {
    return img;
  }
}
