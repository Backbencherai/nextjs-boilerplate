import { BackSide, CustomBlending, DataTexture, DepthTexture, DoubleSide, FrontSide, GLSL3, LessEqualCompare, LinearFilter, Matrix3, Matrix4, Mesh, NoBlending, OrthographicCamera, RawShaderMaterial, RGBAFormat, Scene, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture } from "three";
import { CURVE, HEAD, LENS, LIGHT, NOISE } from "./glsl";
import { PANO } from "./env";
import type { Rig } from "./rig";
import type { Stage } from "./stage";

/* Gold, steel, enamel, rubies, pearls. One program draws them all: a number at every corner says what it is made of. */

export const RIG = /* glsl */ `
in vec3 position; in vec4 aN; in vec4 aX; in vec2 aG; in vec2 aU;
uniform highp sampler2D uRig; uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
vec4 r0, r1, r2, rx;
vec3 posed(vec3 p) { return vec3(dot(r0, vec4(p, 1.)), dot(r1, vec4(p, 1.)), dot(r2, vec4(p, 1.))); }
vec3 posedDir(vec3 d) { return vec3(dot(r0.xyz, d), dot(r1.xyz, d), dot(r2.xyz, d)); }
/* the pearls of the seams come flying one after the other, as if somebody pulled them in on a string. uString: seconds since the first one, and whether they still come */
uniform vec2 uString;
vec3 bead(vec3 p) {
  if (uString.y < .5 || aG.x > 9.5 || int(aX.x + .5) != 8) return p;
  vec3 c = p - aN.xyz * .021; float late = fract(aG.x * .618) * .30 + (c.y + 1.08) * .66, d = max(0., late - uString.x) * 2.7; vec3 w = normalize(vec3(c.x, 0., c.z) + 1e-4);
  return c + (p - c) * (1. - smoothstep(1.5, 2.7, d)) + w * d + vec3(-w.z, 0., w.x) * d * d * .16 + vec3(0., d * d * .20, 0.);
}
void rig() { int g = int(aG.x + .5); r0 = texelFetch(uRig, ivec2(0, g), 0); r1 = texelFetch(uRig, ivec2(1, g), 0); r2 = texelFetch(uRig, ivec2(2, g), 0); rx = texelFetch(uRig, ivec2(3, g), 0); }
`;
const VS = /* glsl */ `${HEAD}${RIG}
uniform mat4 uSun; uniform vec3 uEye; uniform vec4 uFlip;
out vec3 vP, vN, vL; out vec2 vU; flat out vec3 vX, vY, vZ; flat out int vK; out float vAo; out vec4 vS; flat out vec4 vR;
void main() {
  rig(); vec4 w = modelMatrix * vec4(posed(bead(position) * rx.y), 1.); mat3 m = mat3(modelMatrix);
  vP = w.xyz; vN = m * posedDir(aN.xyz); vX = normalize(m * vec3(r0.x, r1.x, r2.x)); vY = normalize(m * vec3(r0.y, r1.y, r2.y)); vZ = normalize(m * vec3(r0.z, r1.z, r2.z));
  vL = position; vU = aU; vK = int(aX.x + .5); vAo = mix(aX.z, aX.y, rx.z) / 255.; vS = uSun * w; vR = rx; if (uFlip.y > .5) w.y = 2. * uFlip.x - w.y; gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** what every kind of surface looks like. ${"`"}Mat${"`"}: colour of its mirror, roughness, colour of its body, a layer of glass on top, a brushed direction */
export const MATS = /* glsl */ `
struct Mat { vec3 f0; float rough; vec3 body; float coat, coatRough; vec3 n, t; float brush; vec3 glow, inside; };
uniform vec3 uEnamel; uniform vec4 uDoor; uniform sampler2D uWords, uPrint; uniform float uWordsOn, uPhotoK; uniform vec4 uWordsAt, uPick; uniform float uNow; uniform vec2 uMelt;
const vec3 GOLD = vec3(1., .635, .275), ROSE = vec3(.98, .55, .40), STEEL = vec3(.70, .685, .67);
/* a groove cut into metal: slope is how it leans at this point, px how wide one dot of the screen is compared with the groove */
/* the depth of an engraved letter: the picture knows how far it is to the edge of the letter. xy: how it leans, z: how much one is inside */
vec3 letter(vec2 q) { vec2 px = 1.5 / vec2(1536., 3120.); vec4 at = vec4(texture(uWords, q + vec2(px.x, 0.)).r, texture(uWords, q - vec2(px.x, 0.)).r, texture(uWords, q + vec2(0., px.y)).r, texture(uWords, q - vec2(0., px.y)).r); float m = dot(at, vec4(.25)), w = max(fwidth(m) * .75, .012); return vec3(vec2(at.x - at.y, at.z - at.w) * 4.5 * smoothstep(.40, .5, m) * (1. - smoothstep(.62, .78, m)), smoothstep(.5 - w, .5 + w, m)); }
/** a groove: how steep it is here, how deep, and when it was made */
vec4 groove(sampler2D s, vec2 q, vec2 px) { return vec4(texture(s, q + vec2(px.x, 0.)).r - texture(s, q - vec2(px.x, 0.)).r, texture(s, q + vec2(0., px.y)).r - texture(s, q - vec2(0., px.y)).r, texture(s, q).rg); }
float seen(float px) { return 1. - smoothstep(.22, .6, px); }
mat3 frame(vec3 n, vec3 p, vec2 uv) { vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv); vec3 q = cross(b, n), r = cross(n, a), t = q * c.x + r * d.x, s = q * c.y + r * d.y; float k = 1. / sqrt(max(max(dot(t, t), dot(s, s)), 1e-20)); return mat3(t * k, s * k, n); }

Mat surface(int k, vec3 n, vec3 v, vec3 p, vec3 l, vec2 uv, vec3 X, vec3 Y, vec3 Z, vec4 rx) {
  Mat m; m.f0 = GOLD; m.rough = .13; m.body = vec3(0.); m.coat = 0.; m.coatRough = .05; m.n = n; m.t = X; m.brush = 0.; m.glow = vec3(0.); m.inside = vec3(0.);
  float px = max(length(dFdx(l)), length(dFdy(l)));
  if (k == ${0}) { // polished gold, with the hair scratches everything one wears gets
    float s = noise(l.xy * 34. + l.zx * 21.); m.rough = .10 + .09 * s * s;
  } else if (k == ${20}) { // a wire rolled into little beads
    float f = uv.y / .0165, e = fract(f) - .5, a = seen(px / .0165); vec3 d = normalize(dFdx(p) * dFdx(uv.y) + dFdy(p) * dFdy(uv.y) + 1e-9); m.n = normalize(n + d * e * 1.7 * a); m.rough = mix(.26, .13, a); m.f0 *= mix(1., .55 + .45 * smoothstep(.5, .28, abs(e)), a);
  } else if (k == ${1} || k == ${2}) { // turned on a lathe: light lies on it like the hands of a clock
    float r = length(l.xy), a = seen(px * 190.); m.t = normalize(-l.y * X + l.x * Y + 1e-5 * Z); float g = noise1(r * 420.) - .5; m.n = normalize(n + normalize(l.x * X + l.y * Y + 1e-6) * g * .22 * a * step(.5, abs(dot(n, Z)))); m.brush = .82 * step(.5, abs(dot(n, Z))); m.rough = .27; if (k == ${2}) m.f0 = ROSE;
  } else if (k == ${3}) { m.f0 = STEEL; m.rough = .12 + .08 * noise(l.xy * 40.); }
  else if (k == ${4}) { // little clouds, one next to the other, as on the plate of an old watch
    m.f0 = vec3(.80, .52, .315) * .60; vec2 q = l.xy / .062, best = vec2(9.); for (int j = 1; j >= -1; j--) for (int i = 1; i >= -1; i--) { vec2 c = floor(q) + vec2(i, j) + .5; vec2 d = q - c - vec2(mod(c.y, 2.) * .5 - .25, 0.); if (dot(d, d) < .52) best = d; }
    float a = seen(px / .062 * 2.); m.t = normalize(-best.y * X + best.x * Y + 1e-4 * X); m.brush = .8 * a; m.rough = .3; m.n = normalize(n + (best.x * X + best.y * Y) * .10 * a); m.f0 *= .8 + .2 * smoothstep(.75, .55, length(best));
  } else if (k == ${5}) { // waves from Geneva
    vec2 d = vec2(.94, .34); float s = dot(l.xy, d) / .052, e = fract(s) - .5, a = seen(px / .052 * 1.5); /* every band was cut in little arcs, so the light wanders across it when it moves */ float g = .5 + .5 * cos(3.9 * e + dot(v, X) * 5. + dot(v, Y) * 3.4 + .5); m.f0 = vec3(1.06, .82, .56); m.n = normalize(n + (d.x * X + d.y * Y) * e * .60 * a); m.t = normalize(-d.y * X + d.x * Y); m.brush = .45; m.rough = .15; m.f0 *= mix(.95, (.42 + 1.05 * g) * (.66 + .34 * smoothstep(.5, .40, abs(e))), a);
  } else if (k == ${6}) { // steel that was blue when it left the fire
    float e = 1. - sat(dot(n, v)); m.f0 = mix(vec3(.035, .085, .46), vec3(.20, .08, .42), e * e); m.rough = .12;
  } else if (k == ${7}) { m.f0 = vec3(.05); m.rough = .08; m.coat = 1.; m.inside = vec3(.85, .035, .11); m.body = vec3(.30, .006, .03); }
  else if (k == ${8}) { // a pearl is bright from the inside and has a little pink and a little green
    float e = 1. - sat(dot(n, v)); m.f0 = vec3(.05); m.rough = .42; m.coat = 2.7; m.coatRough = .10; m.body = mix(vec3(.60, .54, .48), mix(vec3(.62, .44, .44), vec3(.46, .54, .50), smoothstep(.25, .8, n.y * .5 + .5)), .7 * e); m.inside = vec3(.10, .072, .062);
  } else if (k == ${9}) { // glass over engraved gold, burnt six times
    float r = length(uv), q = r * 58., i = floor(q), th = atan(uv.y, uv.x), w = 26., ph = th * w + 3.14159 * mod(i, 2.); q += .62 * cos(ph) * smoothstep(.02, .10, r); float e = fract(q) - .5, a = seen(max(length(dFdx(uv)), length(dFdy(uv))) * 58. * 1.15); vec2 er = uv / max(r, 1e-4), et = vec2(-er.y, er.x);
    vec2 g = er * 1. + et * (-.62 * w * sin(ph) / max(r * 58., 3.)) * smoothstep(.02, .10, r); mat3 f = frame(n, p, uv); vec3 cut = normalize(n - (f * vec3(g, 0.)) * e * .62 * a); float cosv = sat(dot(n, v));
    float deepness = .62 + .55 / (.45 + cosv); m.f0 = pow(uEnamel, vec3(deepness)) * mix(1., .90 + .22 * (1. - 2. * abs(e)), a); m.rough = mix(.40, .24, a); m.n = cut; m.coat = 1.; m.coatRough = .035; m.body = uEnamel * uEnamel * .16; m.t = X;
    // the glass is only poured now: above it the bare gold with its engraving, at its edge it is still liquid
    float up = uMelt.x - l.y + .055 * sin(atan(l.x, l.z) * 5. + l.y * 4.) + .05 * (noise(l.xy * 9. + l.z * 5.) - .5);
    if (up < 1.2) { float full = smoothstep(0., .022, up), hot = exp(-max(up, 0.) * 5.2) * full, edge = exp(-sq((up - .012) / .020)); m.f0 = mix(GOLD * (.80 + .20 * (1. - 2. * abs(e)) * a), m.f0, full); m.rough = mix(.25, m.rough, full); m.body *= full; m.coat *= full; m.n = normalize(mix(normalize(n - (f * vec3(g, 0.)) * e * .95 * a), m.n, full)); m.glow = ((vec3(1., .13, .012) + uEnamel * 1.6) * (.9 * hot + 1.9 * hot * hot) + vec3(1., .52, .16) * 3.4 * edge) * uMelt.y; }
  } else if (k == ${10}) { // gold with words cut into it
    m.rough = .24; float g = noise1(uv.y * 300.) - .5; m.t = normalize(cross(n, Y)); m.brush = .6; mat3 f = frame(n, p, uv); m.n = normalize(n + f[1] * g * .10 * seen(px * 150.));
    if (uWordsOn > .5) { vec2 at = uv * uWordsAt.xy + uWordsAt.zw; vec3 e = letter(at); if (uPick.z > 0.) { vec2 d = abs(at - uPick.xy) * vec2(6., 78.); float box = 1. - smoothstep(.94, 1., max(d.x, d.y)), soft = exp(-dot(d, d) * vec2(.9, .9).x) * uPick.w; m.glow = (vec3(2.9, .56, .10) * e.z * box + vec3(.55, .10, .015) * soft) * uPick.z; m.f0 *= 1. - .62 * soft * min(1., uPick.z); } m.n = normalize(m.n - (f[0] * e.x + f[1] * e.y)); m.f0 = mix(m.f0, vec3(.030, .010, .008), e.z); m.body = vec3(.022, .0012, .0016) * e.z; m.brush *= 1. - e.z; }
  } else if (k == ${28}) { // a gold plate: words filled with black, and two names that somebody writes with a finger. What is new is still hot
    // brushed from the middle outward like the dial of a good watch, and never quite flat
    vec2 c = (uv - .5) * vec2(1.5, 2.129), e = abs(c) - vec2(.75, 1.0645), h = c - vec2(0., .30); float d = -max(e.x, e.y), band = smoothstep(.016, .022, d) * smoothstep(.100, .094, d), r = length(h), th = atan(h.y, h.x), g = noise1(th * 210.) + .6 * noise1(th * 530. + 7.) - .8, fine = seen(px * 260. / max(r, .15)); vec3 ray = normalize(X * h.x + Y * h.y + X * 1e-4), round = normalize(cross(n, ray));
    vec2 k = c * 62.; float wave = (cos(k.x + 2.2 * sin(k.y * .5)) + cos(k.y + 2.2 * sin(k.x * .5))) * seen(px * 34.);
    m.rough = mix(.30, .17, band); m.t = ray; m.brush = .80 * (1. - band); m.n = normalize(n + round * g * .17 * fine * (1. - band) + (X * c.x * .15 + Y * c.y * .09) + (X * sin(k.x) + Y * sin(k.y)) * .16 * band * seen(px * 34.) + (X * cos(k.y * .5) + Y * cos(k.x * .5)) * .05 * wave * band); m.f0 *= mix(.90, .80, band);
    vec4 w = groove(uWords, uv, vec2(1.2 / 1024., 1.2 / 1453.)), s = vec4(0.); vec2 q = (uv - uPick.xy) / uPick.zw; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) s = groove(uPrint, q, vec2(1.4 / 1024., 1.4 / 730.));
    float ink = smoothstep(.35, .62, w.z), cut = smoothstep(.02, .30, s.z); m.n = normalize(m.n - X * (w.x * 2.2 * (1. - ink) + s.x * 3.4) - Y * (w.y * 2.2 * (1. - ink) + s.y * 3.4)); m.f0 = mix(mix(m.f0, vec3(.030, .010, .008), ink), vec3(.34, .15, .055), smoothstep(.30, 1., s.z)); m.body = vec3(.022, .0012, .0016) * ink; m.brush *= 1. - max(ink, cut); m.rough = mix(m.rough, .15, cut);
    float heat = exp(-max(0., uNow - s.w * 40.) * .95) * step(.004, s.w); m.glow = mix(vec3(1.9, .24, .03), vec3(7., 3.6, 1.3), heat * heat) * heat * smoothstep(.06, .5, s.z);
  } else if (k == ${11}) { m.f0 = vec3(.04); m.rough = .3; m.body = vec3(.88, .86, .81); m.coat = 1.; m.coatRough = .05; }
  else if (k == ${12}) { m.f0 = vec3(.17); m.rough = .02; m.inside = vec3(1.); }
  else if (k == ${13}) { m.f0 = vec3(.04); m.rough = .25; m.body = vec3(.012, .009, .010); m.coat = 1.; m.coatRough = .06; }
  else if (k == ${21}) { // a blade of a door: dark steel; the next one throws a soft shadow on it
    float R = uDoor.x, w = uDoor.y, s = sin(w), c = cos(w), q = .5711987; vec2 pin = (R + .02) * vec2(.9998, .02); if (length(p.xy - uDoor.zw) > R * 1.1 && uDoor.x > 0.) discard;
    if (abs(dot(n, Z)) < .8) { m.rough = .2; return m; }
    vec2 a = pin + mat2(c, s, -s, c) * (l.xy - pin), b = mat2(cos(q), -sin(q), sin(q), cos(q)) * a, d = pin + mat2(c, -s, s, c) * (b - pin); float th = atan(d.y, d.x), k0 = (th + .12) / 2.05, e = R + .02 - R * 1.07 * pow(max(sin(3.14159 * clamp(k0 * .98 + .01, 0., 1.)), 0.), .62), gapw = e - length(d);
    float under = k0 > 0. && k0 < 1. ? smoothstep(.13 * R, 0., gapw) : 0.; m.f0 = STEEL * vec3(.50, .47, .46) * (1. - .72 * under * under); m.rough = .25; m.brush = .7; m.t = normalize(Y * .8 + X * .6); float g = noise1((l.x * .8 - l.y * .6) * 420.) - .5; m.n = normalize(n + X * g * .14 * seen(px * 200.));
  }
  else if (k == ${14}) { m.f0 = STEEL; m.rough = .24; m.brush = .75; m.t = Y; float g = noise1(l.x * 520. + l.z * 90.) - .5; m.n = normalize(n + X * g * .16 * seen(px * 240.)); }
  else if (k == ${16}) { m.f0 = vec3(.04); m.rough = .5; m.coat = 1.; m.coatRough = .02; m.inside = vec3(0.); m.glow = uncurve(linear(texture(uPrint, uv * .5 + .5).rgb)) * uPhotoK * smoothstep(1.02, .9, length(uv)) * (.55 + .45 * sat(dot(n, v) * 1.6)); }
  else if (k == ${22}) { m.f0 = vec3(.04); m.rough = .3; m.coat = 1.; m.coatRough = .06; vec3 e = texture(uPrint, uv).rgb; m.body = mix(vec3(.74, .70, .60), vec3(.012, .008, .008), e.r); }
  else if (k == ${15}) { float f = fbm(l.xy * 90.) - .5, g = fbm(l.xy * 9.) - .5; m.f0 = vec3(.035); m.rough = .7; m.body = vec3(.80, .715, .575) * (1. + .10 * f + .10 * g); m.n = normalize(n + (X * (noise(l.xy * 240.) - .5) + Y * (noise(l.yx * 240.) - .5)) * .10 * seen(px * 160.)); }
  else if (k == ${24}) { m.f0 = vec3(.04); m.rough = .4; m.coat = 1.; m.coatRough = .16; m.glow = uncurve(linear(texture(uPrint, uv).rgb)) * uPhotoK; }
  else if (k == ${25}) { m.f0 = vec3(.04); m.rough = .35; m.body = vec3(.80, .68, .50); m.coat = .7; m.coatRough = .2; m.glow = vec3(1., .40, .10) * 1.1 * smoothstep(-.10, .02, l.y - rx.y * 0. - .24) * (.4 + .6 * sat(dot(n, v))); }
  else if (k == ${26}) { float f = fbm(l.xy * 120.); m.f0 = vec3(.04); m.rough = .52; m.body = vec3(.006, .040, .021) * (.7 + .6 * f); m.n = normalize(n + (X * (noise(l.xy * 200.) - .5) + Y * (noise(l.yx * 200. + 9.) - .5)) * .35 * seen(px * 140.)); }
  else if (k == ${27}) { float e = 1. - sat(dot(n, v)); m.f0 = vec3(.05); m.rough = .16; m.body = vec3(.22, .002, .006); m.glow = vec3(.62, .010, .016) * (.16 + 1.1 * e * e); m.coat = .8; m.coatRough = .05; }
  else if (k == ${23}) { // a pot with holes in it, and a lamp inside. One turn has 20 of them
    vec2 q = vec2(uv.x * 20., uv.y * 9.); float row = floor(q.y); vec2 c = vec2(fract(q.x + .5 * mod(row, 2.)) - .5, fract(q.y) - .5); float big = mod(row, 3.) < .5 ? 1. : 0., d = big > .5 ? abs(c.x) * 1.3 + abs(c.y) - .27 : length(c) - .15; float a = seen(px * 60.); vec2 g = normalize(c + 1e-4); float lip = smoothstep(.09, .0, d) * smoothstep(-.02, .02, d); m.n = normalize(n - (X * g.x + Y * g.y) * lip * .7); m.rough = .22;
    float hole = smoothstep(.02, -.03, d) * step(.5, uv.y * 9. - 0.) * step(uv.y, 1.); m.f0 *= 1. - hole; vec3 inn = mix(vec3(1., .42, .10), vec3(1., .74, .38), pw(sat(dot(n, v)), 2.)); m.glow = inn * hole * (2. + 9. * pw(sat(dot(n, v)), 3.)) + vec3(1., .45, .14) * .10 * smoothstep(.3, 0., d) * (1. - hole);
  }
  else if (k == ${17}) { m.f0 = vec3(.04); m.body = vec3(.8); m.glow = vec3(1., .74, .42) * 9.; }
  else if (k == ${19}) { float g = fbm(vec2(l.x * 5., l.y * 60. + 4. * fbm(l.xz * 6.))); m.f0 = vec3(.04); m.rough = .42; m.body = mix(vec3(.105, .035, .014), vec3(.24, .095, .035), g); m.coat = .8; m.coatRough = .12; }
  if (k != ${24}) m.glow += rx.x * (k == ${9} ? uEnamel * vec3(1.3, 1., 1.) * (.25 + .75 * pw(1. - sat(dot(n, v)), 1.5)) : vec3(1., .42, .16)); return m;
}
vec3 lit(Mat m, vec3 v, vec3 ng, float ao, float shadow, vec3 key) {
  vec3 n = m.n, h, c; float nv = clamp(dot(n, v), .03, 1.);
  vec3 b = n; if (m.brush > 0.) { vec3 t = normalize(m.t - n * dot(m.t, n)); vec3 at = cross(cross(t, v), t); b = normalize(mix(n, normalize(at + n * 1e-4), m.brush * .92)); }
  vec3 r = reflect(-v, b); r = normalize(r + ng * max(0., -dot(r, ng)) * 1.02); float so = sat(pw(sat(dot(n, v)) + ao, exp2(-16. * m.rough - 1.)) - 1. + ao); vec2 e = brdf(m.rough, nv); vec3 hidden = deep(so, m.f0);
  c = env(r, m.rough) * (m.f0 * e.x + e.y) * hidden + uBounce * m.f0 * (1. - so) * .5;
  c += m.body * around(n) * deep(ao, m.body);
  float nl = dot(n, key); if (shadow > 0.) { h = normalize(key + v); float s = sat(nl), gl = sat(dot(ng, key)); if (m.brush > 0.) { vec3 t = normalize(m.t - n * dot(m.t, n)); float th = dot(t, h); h = normalize(h - t * th * m.brush * .9); } float a = max(m.rough * m.rough, .012); vec3 f = m.f0 + (1. - m.f0) * pw(1. - sat(dot(v, h)), 5.); c += uKeyCol * shadow * s * (f * min(ggx(sat(dot(n, h)), a) * vis(s, nv, a), 24.) + m.body * .3183) * smoothstep(0., .08, gl); }
  if (dot(m.inside, vec3(1.)) > 0.) { vec3 q = refract(-v, n, .62); c += m.inside * (env(normalize(q + reflect(-v, n) * .15), .28) * .75 + env(reflect(q, n), .5) * .25) * mix(.35, 1., ao); }
  if (m.coat > 0.) { float cv = sat(dot(ng, v)), f = min(1., (.04 + .96 * pw(1. - cv, 5.)) * m.coat); vec3 cr = reflect(-v, ng); c = c * (1. - f) + env(cr, m.coatRough) * f * mix(.35, 1., ao); if (shadow > 0.) { h = normalize(key + v); float s = sat(dot(ng, key)), a = m.coatRough * m.coatRough + .004; c += uKeyCol * shadow * s * f * min(ggx(sat(dot(ng, h)), a) * .25, 60.); } }
  return c + m.glow;
}
`;
const FS = /* glsl */ `${HEAD}
in vec3 vP, vN, vL; in vec2 vU; flat in vec3 vX, vY, vZ; flat in int vK; in float vAo; in vec4 vS; flat in vec4 vR; out vec4 o;
uniform vec3 uEye; uniform float uGain; uniform vec4 uFlip; uniform sampler2D uPano; uniform vec3 uPanoAt; uniform vec2 uPanoK;
${NOISE}${LENS}${CURVE}${LIGHT}${MATS}${PANO}
void main() {
  vec3 eye = uFlip.y > .5 ? vec3(uEye.x, 2. * uFlip.x - uEye.y, uEye.z) : uEye, v = eye - vP; float dist = length(v); v /= dist; vec3 n = normalize(vN); if (dot(n, v) < 0. && !gl_FrontFacing) n = -n;
  Mat m = surface(vK, n, v, vP, vL, vU, vX, vY, vZ, vR); vec3 key = normalize(uKeyAt - vP); float s = shade(vS, sat(dot(n, key)));
  vec3 c = lit(m, v, n, vAo, s, key) * uGain;
  if (uFlip.y > .5) { // seen in the black lacquer of the table
    vec3 p = vec3(vP.x, 2. * uFlip.x - vP.y, vP.z), d = p - uEye, hit = uEye + d * ((uFlip.x - uEye.y) / d.y); if (dot(hit.xz, hit.xz) > uFlip.z * uFlip.z) discard;
    float cv = sat(normalize(uEye - hit).y), f = .045 + .955 * pw(1. - cv, 4.2), deepness = exp(-(uFlip.x - p.y) * 1.1); vec3 own = light3(texture(uPano, panoAt(normalize(hit - uPanoAt))).rgb) * uPanoK.x; o = vec4(mix(own, c, f * uFlip.w * deepness), blur(length(uEye - hit))); return;
  }
  o = vec4(c, blur(dist));
}`;
const FS_SHADE = /* glsl */ `${HEAD}
out vec4 o; void main() { o = vec4(1.); }`;
const VS_SHADE = /* glsl */ `${HEAD}${RIG}
void main() { rig(); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(posed(bead(position) * rx.y), 1.); }`;

/** the light of one scene: what is reflected, one lamp, one shadow. Shared by everything that stands in it */
export class Light {
  readonly u = {
    uEnv: { value: null as Texture | null }, uEnvTurn: { value: new Matrix3() }, uEnvK: { value: 1 }, uKeyAt: { value: new Vector3(-2.4, 3.6, 3.4) }, uKeyCol: { value: new Vector3(2.6, 2.3, 1.95) }, uBounce: { value: new Vector3(.22, .07, .035) },
    uShade: { value: null as Texture | null }, uShadeOn: { value: 0 }, /** how dark a shadow is: what floats far away throws a soft one */ uShadeK: { value: 1 }, uShadePx: { value: 1 / 1024 }, uSun: { value: new Matrix4() }, uEye: { value: new Vector3() }, uLens: { value: new Vector4(5, 0, 1, 0) }, uGain: { value: 1 },
    uEnamel: { value: new Vector3(.86, .035, .055) }, uWords: { value: null as Texture | null }, uWordsOn: { value: 0 }, uWordsAt: { value: new Vector4(.9, .45, .5, .5) }, /** seconds since somebody began to write */ uNow: { value: 0 }, /** how high the enamel stands on the petals, and how hot it is */ uMelt: { value: new Vector2(9, 0) }, uString: { value: new Vector2(9, 0) }, /** one of the words glows: its middle, and how much */ uPick: { value: new Vector4() }, uPrint: { value: null as Texture | null }, uPhotoK: { value: 1 }, uDoor: { value: new Vector4() },
  };
  private map?: WebGLRenderTarget; private cam = new OrthographicCamera(); private scene = new Scene(); readonly casts: Mesh[] = [];
  constructor(private stage: Stage) { this.scene.matrixWorldAutoUpdate = false; const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, RGBAFormat); t.needsUpdate = true; this.u.uWords.value = t; this.u.uPrint.value = t; }
  turnEnv(y: number, x = 0) { const c = Math.cos(y), s = Math.sin(y), p = Math.cos(x), q = Math.sin(x); this.u.uEnvTurn.value.set(c, 0, s, q * s, p, -q * c, -p * s, q, p * c); }
  /** size of the shadow picture, and how much space around the middle it sees */
  shadow(size: number, wide: number, mid = new Vector3(), far = 14) {
    if (!this.map) { this.map = new WebGLRenderTarget(size, size, { depthBuffer: true }); const d = new DepthTexture(size, size, UnsignedIntType); d.compareFunction = LessEqualCompare; d.minFilter = d.magFilter = LinearFilter; this.map.depthTexture = d; this.u.uShade.value = d; this.u.uShadePx.value = 1 / size; this.u.uShadeOn.value = 1; }
    const c = this.cam; c.left = c.bottom = -wide; c.right = c.top = wide; c.near = .1; c.far = far; c.position.copy(this.u.uKeyAt.value).sub(mid).setLength(far * .5).add(mid); c.up.set(0, 1, .01); c.lookAt(mid); c.updateMatrixWorld(true); c.updateProjectionMatrix(); this.u.uSun.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  cast(m: Mesh, mat: RawShaderMaterial) { const c = new Mesh(m.geometry, mat); c.frustumCulled = false; c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.userData.of = m; this.scene.add(c); this.casts.push(c); }
  /** draws the shadow for this picture */
  before(eye: Vector3) {
    this.u.uEye.value.copy(eye); if (!this.map) return; const { gl } = this.stage; for (const c of this.casts) { const of = c.userData.of as Mesh; c.visible = of.visible && of.parent?.visible !== false; of.updateWorldMatrix(true, false); c.matrixWorld.copy(of.matrixWorld); }
    gl.setRenderTarget(this.map); gl.clear(); gl.render(this.scene, this.cam);
  }
  dispose() { this.map?.depthTexture?.dispose(); this.map?.dispose(); }
}

/** a machine: all its parts in one go */
export type Mirror = { y: number; r: number; k?: number; pano: { value: Texture | null }; at: { value: Vector3 }; gain: { value: Vector2 } };
export function jewel(rig: Rig, light: Light, o: { shadow?: boolean; both?: boolean; mirror?: Mirror } = {}) {
  const uRig = { value: rig.tex }, q = o.mirror, m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { ...light.u, uRig, uFlip: { value: new Vector4(q?.y ?? 0, q ? 1 : 0, q?.r ?? 1, q?.k ?? 1) }, uPano: q?.pano ?? { value: null }, uPanoAt: q?.at ?? { value: new Vector3() }, uPanoK: q?.gain ?? { value: new Vector2(1, 1) } }, side: o.both ? DoubleSide : q ? BackSide : FrontSide, blending: NoBlending }), mesh = new Mesh(rig.geo, m); mesh.frustumCulled = false;
  if (q) mesh.renderOrder = -5; else if (o.shadow !== false) light.cast(mesh, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS_SHADE, fragmentShader: FS_SHADE, uniforms: { uRig }, side: DoubleSide, blending: NoBlending }));
  return mesh;
}
export { CustomBlending };
