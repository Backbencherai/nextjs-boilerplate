/* What the heavens are drawn with. Everything is premultiplied: colour that is light has no alpha. */

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
const float ASP = 2./3.;   /* every card is two wide and three high */
`;

/* ── a god: the picture, very softly, on its own relief ── */
export const CARD_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aG;
uniform mat4 uVP;
uniform vec4 uAt;     /* middle of the card, and how tall it is */
uniform vec4 uRect;   /* which part of the card this picture shows */
uniform vec4 uDep;    /* where its relief is in the depth sheet */
uniform vec2 uDeep;   /* how deep the relief is, how far in front it stands */
uniform sampler2D uDepth;
out vec2 vU;
void main(){
  vU = aG;
  vec2 q = mix(uRect.xy, uRect.zw, aG);
  float d = textureLod(uDepth, uDep.xy + clamp(q, .02, .98)*uDep.zw, 0.).r;
  gl_Position = uVP*vec4(uAt.xyz + vec3((q.x - .5)*ASP, .5 - q.y, (d - .5)*uDeep.x + uDeep.y)*uAt.w, 1.);
}`;
export const CARD_FS = HEAD + /* glsl */ `
in vec2 vU;
uniform sampler2D uImg;
uniform vec4 uTone;   /* brightness, opacity, soft edge, how much light falls on it from the middle */
uniform vec4 uRim;    /* the light behind it: its colour, and how strongly it catches the edges */
uniform vec4 uHaze;   /* the air between us: its colour, how much of it */
uniform float uWipe;  /* how far it is written, from the seat to the crown; the words arrive in the same order */
out vec4 o;
void main(){
  vec4 t = texture(uImg, vU);
  float f = 1.;
  if (uTone.z > 0.) { vec2 e = min(vU, 1. - vU); f = smoothstep(0., uTone.z, e.x)*smoothstep(0., uTone.z, e.y); }
  vec3 c = t.rgb*uTone.x + t.rgb*vec3(1., .72, .55)*uTone.w;
  if (uRim.w > 0.) {
    float in_ = textureLod(uImg, vU, 4.6).a*.6 + textureLod(uImg, vU + vec2(0., .012), 3.4).a*.4;
    c += uRim.rgb*pow(clamp(1. - in_, 0., 1.), 1.6)*t.a*uRim.w*1.5;
  }
  c = mix(c, uHaze.rgb*t.a, uHaze.w);
  f *= smoothstep(0., .32, uWipe - (1. - vU.y)*.72);
  o = vec4(c, t.a)*uTone.y*f;
}`;

/* ── the same picture, seen only through 22,000 words ── */
export const TEXT_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
layout(location=1) in vec4 aA;   /* where on the card, how tall, which language */
layout(location=2) in vec4 aB;   /* stretch, when it arrives, two numbers of its own */
uniform mat4 uVP;
uniform sampler2D uRects, uDepth;
uniform vec4 uAt, uDep;
uniform vec2 uDeep;
uniform vec4 uWhen;    /* when this god starts and how long it takes, how long one word flies, how far along everything is */
uniform vec4 uMove;    /* time, how far the words float in front, how visible they are,
                          kind: 0 card, 1 halo, 2 on their way (every one of them has been placed, see flock.ts) */
uniform float uNear;
out vec2 vT;
out vec2 vQ;
out vec3 vF;           /* the colour it has while it is still only light */
out vec3 vK;           /* how visible, how much of a light, how much it flashes when it finds its place */
void main(){
  int pi = int(aA.w + .5);
  vec4 rc = texelFetch(uRects, ivec2(pi, 0), 0);
  float asp = texelFetch(uRects, ivec2(pi, 1), 0).x*(uMove.w > 1.5 ? 1. : aB.x);
  vT = vec2(aC.x < 0. ? rc.x : rc.z, aC.y > 0. ? rc.y : rc.w);
  vQ = vec2(.5);
  vec2 off = vec2(aC.x*asp, aC.y)*.5;
  float t = uMove.x, a = aB.z, b = aB.w;

  /* where it is and which language; how tall, turned about the upright axis, tilted, how visible */
  if (uMove.w > 1.5) {
    float c = cos(aB.z), s = sin(aB.z);
    vec3 P = aA.xyz + (vec3(cos(aB.y)*c, s, sin(aB.y)*c)*off.x + vec3(-s*cos(aB.y), c, 0.)*off.y)*aB.x;
    vF = mix(vec3(1.50, 1.36, 1.05), vec3(1.55, 1.18, .82), fract(aA.w*.37));
    vK = vec3(aB.w*uMove.z, 1., 0.);
    gl_Position = uVP*vec4(P, 1.);
    return;
  }

  vF = mix(vec3(1., .86, .66), vec3(1., .68, .56), a*a);
  float raw = (uWhen.w - uWhen.x - aB.y*uWhen.y)/uWhen.z;
  float q = clamp(raw, 0., 1.);
  float e = q*q*(3. - 2.*q);
  vec2 ax = vec2(1., 0.); float h = aA.z*uAt.w;
  vec3 P;
  float seen;
  if (uMove.w < .5) {
    float d = textureLod(uDepth, uDep.xy + aA.xy*uDep.zw, 0.).r;
    P = uAt.xyz + vec3((aA.x - .5)*ASP, .5 - aA.y, (d - .5)*uDeep.x + uDeep.y + uMove.y*(.15 + a))*uAt.w;
    vQ = aA.xy + vec2(off.x/ASP, -off.y)*aA.z;
    /* they light up where they belong, as soon as the ribbon has passed */
    h *= smoothstep(.45, .95, q);
    seen = smoothstep(.45, .85, q);
  } else {
    /* the halo: rings of words that go round behind his head, and open like a flower */
    float w = aA.x + t*(b > .5 ? .05 : -.035)*(1.3 - aA.y) + (1. - e)*2.2;
    P = uAt.xyz + vec3(sin(w)*aA.y, cos(w)*aA.y, 0.)*uAt.w*(1. + (1. - e)*.8);
    ax = vec2(cos(w), -sin(w));
    h *= mix(1.6, 1., e);
    seen = smoothstep(0., .22, q);
  }
  P.xy += (ax*off.x + vec2(-ax.y, ax.x)*off.y)*h;
  vK = vec3(seen*uMove.z, uMove.w > .5 ? 1. : 0., smoothstep(.80, .97, q)*smoothstep(1.55, 1., raw)*(uMove.w > .5 ? 0. : 1.));
  gl_Position = uVP*vec4(P, 1.);
  /* nothing hits the lens */
  vK.x *= smoothstep(.12, .50, gl_Position.w/uNear);
}`;
export const TEXT_FS = HEAD + /* glsl */ `
in vec2 vT;
in vec2 vQ;
in vec3 vF;
in vec3 vK;
uniform sampler2D uAtlas, uImg;
uniform vec2 uGain;    /* how bright the picture is inside a letter, and how much of the light from the middle */
uniform float uSheen;  /* a soft light that wanders over them */
uniform vec4 uRim;     /* the light behind it: its colour, and how strongly it catches the edges */
uniform vec4 uHaze;    /* the air between us: its colour, how much of it */
uniform float uShade;  /* words that are on their way: light, with a soft shade around them, so they can be read on a bright sky */
out vec4 o;
void main(){
  float a = clamp(texture(uAtlas, vT, -.55).r*1.45, 0., 1.);
  if (uShade > 0.) {
    float s = smoothstep(0., .5, texture(uAtlas, vT, 2.2).r)*uShade*(1. - a);
    o = vec4(vF*a + vec3(.30, .11, .20)*s, a*.9 + s)*vK.x;
    return;
  }
  vec4 t = texture(uImg, vQ);
  vec3 c = t.rgb/max(t.a, .02);
  c = c*uGain.x + c*vec3(1., .72, .55)*uGain.y;
  if (uRim.w > 0. && vK.y < .99) {
    float in_ = textureLod(uImg, vQ, 4.6).a*.6 + textureLod(uImg, vQ + vec2(0., .012), 3.4).a*.4;
    c += uRim.rgb*pow(clamp(1. - in_, 0., 1.), 1.6)*uRim.w*1.8;
  }
  float sh = abs(fract(vQ.x*.30 + vQ.y*.62 - uSheen) - .5);
  c *= 1. + .62*smoothstep(.10, 0., sh);
  c += vec3(1., .74, .38)*vK.z*.62;
  c = mix(c, uHaze.rgb, uHaze.w);
  a *= vK.x*mix(smoothstep(.04, .5, t.a), 1., vK.y);
  if (a < .004) discard;
  o = vec4(mix(c, vF, vK.y)*a, a*(1. - .75*vK.y));
}`;

/* ── light behind a head ── */
export const PLANE_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
uniform mat4 uVP;
uniform vec4 uAt;     /* middle, half its size */
uniform vec2 uFlat;   /* on the screen instead of in the world, and how wide it is */
out vec2 vP;
void main(){
  vP = aC;
  gl_Position = uFlat.x > .5 ? vec4(uAt.xy + aC*vec2(uAt.z, uAt.w), 0., 1.) : uVP*vec4(uAt.xyz + vec3(aC.x*uFlat.y, aC.y, 0.)*uAt.w, 1.);
}`;
export const AURA_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform vec4 uGlow;   /* how bright, time, rays, seed */
out vec4 o;
void main(){
  float r = length(vP), a = atan(vP.y, vP.x);
  float g = exp(-r*r*6.5)*.42 + exp(-r*r*2.2)*.16;
  float ray = pow(.5 + .5*sin(a*18. + uGlow.y*.10 + uGlow.w), 3.)*.5 + pow(.5 + .5*sin(a*11. - uGlow.y*.07), 4.)*.5;
  g += ray*exp(-r*2.6)*smoothstep(.12, .45, r)*uGlow.z;
  float ring = exp(-pow((r - .415)*34., 2.))*.5 + exp(-pow((r - .455)*80., 2.))*.35;
  vec3 c = mix(vec3(1., .74, .42), vec3(1., .36, .46), smoothstep(.1, .8, r))*g + vec3(1., .80, .52)*ring*uGlow.z*.45;
  o = vec4(c*uGlow.x*smoothstep(1., .55, r), 0.);
}`;

/* ── space: gas, dust and thousands of stars; at speed they become lines ── */
export const FULL2_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
out vec2 vP;
void main(){ vP = aC; gl_Position = vec4(aC, 0., 1.); }`;
export const SPACE_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uNeb;
uniform vec4 uGo;      /* how far it has fallen, how fast, time, how bright */
uniform vec4 uSee;     /* aspect, zoom, drift x, how much gas */
out vec4 o;
float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
vec3 stars(vec2 p, float n, float run, float seed, float big){
  float st = 1. + run*9.;
  vec2 q = vec2(p.x, p.y/st)*n;
  vec2 g = floor(q), f = fract(q) - .5;
  float r = h1(g + seed);
  if (r < .80) return vec3(0.);
  vec2 c = (vec2(h1(g + seed + 3.1), h1(g + seed + 7.7)) - .5)*.62;
  vec2 d = (f - c)*vec2(1., st);
  float len = run*2.6;
  d.y = max(abs(d.y) - len, 0.);
  float s = big*(.35 + 1.3*pow(h1(g + seed + 11.3), 6.));
  float tw = mix(.65 + .35*sin(uGo.z*(1. + 3.*h1(g + 5.)) + r*90.), 1., run);
  float v = s*s/(dot(d, d) + s*s*.6);
  v = max(v - .02, 0.)*tw*(1. - .55*run);
  return mix(vec3(1., .82, .74), vec3(.78, .86, 1.), h1(g + 2.2))*v*smoothstep(.5, .34, max(abs(f.x), abs(f.y)*.98));
}
void main(){
  vec2 p = vP*vec2(uSee.x, 1.)*.5/uSee.y;
  float y = uGo.x;
  vec2 u = vec2(.5 + p.x*.62 + uSee.z*.02, .5 - p.y*.62 + y*.045);
  vec3 n = texture(uNeb, u).rgb;
  vec3 n2 = texture(uNeb, u*.43 + vec2(.31, .17)).rgb;
  vec3 c = (n*n*1.15 + n2*n2*.35)*uSee.w;
  c += stars(p + vec2(uSee.z*.03, -y*.30), 26., uGo.y, 0., .040)*1.0;
  c += stars(p + vec2(uSee.z*.06, -y*.62), 15., uGo.y, 41., .034)*1.2;
  c += stars(p + vec2(uSee.z*.10, -y*1.15), 8., uGo.y, 83., .026)*1.5*(.25 + .75*uGo.y);
  /* the same dark the flower grows in, so nobody sees one become the other */
  o = vec4(c*uGo.w + vec3(.016, .006, .011), 1.);
}`;

/* ── a picture that floats by: a galaxy, a planet, the moon ── */
export const PASS_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uImg;
uniform vec4 uTone;   /* brightness, how round its edge is (0: only its light), softness, turn */
out vec4 o;
void main(){
  float s = sin(uTone.w), k = cos(uTone.w);
  vec2 q = mat2(k, s, -s, k)*vP;
  vec3 c = texture(uImg, vec2(q.x, -q.y)*.5 + .5).rgb;
  float l = max(c.r, max(c.g, c.b));
  float e = smoothstep(1., .9, max(abs(q.x), abs(q.y)));
  float a = uTone.y > 0. ? smoothstep(uTone.y, uTone.y - uTone.z, length(q)) : 0.;
  a = max(a, smoothstep(.03, .16, l)*uTone.z*4.);
  o = vec4(c*uTone.x, min(a, 1.))*e*min(uTone.x, 1.);
}`;

/* ── the Earth: real pictures from NASA, by night, with the sun behind its shoulder ── */
export const EARTH_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uDay, uNight, uHere;   /* the whole world; and India, close */
uniform vec4 uTurnE;   /* longitude and latitude in the middle, how visible, time */
uniform vec4 uBox;     /* what part of the world the close picture shows: west, east, south, north (radians) */
uniform vec3 uSun;
out vec4 o;
void main(){
  vec2 p = vP*1.30;
  float r2 = dot(p, p), r = sqrt(r2);
  vec3 S = normalize(uSun);
  float px = fwidth(r);
  vec3 c = vec3(0.);
  float a = 0.;
  if (r < 1.) {
    vec3 n = vec3(p, sqrt(1. - r2));
    float sl = sin(uTurnE.y), cl = cos(uTurnE.y);
    vec3 w = vec3(n.x, n.y*cl + n.z*sl, n.z*cl - n.y*sl);
    float la = asin(clamp(w.y, -1., 1.)), lo = uTurnE.x + atan(w.x, w.z);
    vec2 u = vec2(lo/6.2831853 + .5, .5 - la/3.14159265);
    vec2 gx = dFdx(vec2(w.x, u.y)), gy = dFdy(vec2(w.x, u.y));
    /* two thirds are the world by day, the strip below it its clouds, and those throw a shadow */
    const vec2 A = vec2(1., 2./3.), B = vec2(1., 1./3.), Q = vec2(.25, 1.);
    float v = clamp(u.y, .003, .997);
    vec3 day = textureGrad(uDay, vec2(u.x, v)*A, gx*Q*A, gy*Q*A).rgb;
    float cloud = textureGrad(uDay, vec2(u.x, v)*B + vec2(0., A.y), gx*Q*B, gy*Q*B).g;
    float shade = textureGrad(uDay, vec2(u.x - .0022, v - .0036)*B + vec2(0., A.y), gx*Q*B, gy*Q*B).g;
    day *= 1. - .5*shade*(1. - cloud);
    vec3 night = textureGrad(uNight, u, gx*vec2(.25, 1.), gy*vec2(.25, 1.)).rgb;
    vec2 b = vec2((lo - uBox.x)/(uBox.y - uBox.x), (uBox.w - la)/(uBox.w - uBox.z));
    vec2 be = min(b, 1. - b);
    float k = smoothstep(0., .14, be.x)*smoothstep(0., .14, be.y);
    if (k > 0.) night = mix(night, texture(uHere, b).rgb, k);
    float d = dot(n, S);
    float dk = smoothstep(-.10, .22, d);
    /* by moonlight, with everybody's lamps on: brightest at home */
    float moon = dot(night, vec3(.25, .5, .25)), lamp = max(night.r*1.25 - night.b, 0.);
    if (k > 0.) { vec3 far = textureLod(uHere, b, 2.4).rgb; lamp += .8*k*max(far.r*1.25 - far.b, 0.); }
    vec3 sea = day*vec3(.15, .19, .33) + moon*vec3(.15, .20, .38) + vec3(.004, .009, .024);
    vec3 lamps = vec3(1., .66, .31)*(lamp*2.4 + lamp*lamp*4.5)*(1. + .8*max(k, 0.));
    vec3 nc = sea + lamps*(1. - cloud*.5) + cloud*vec3(.060, .068, .110);
    vec3 dc = mix(day*1.15, vec3(1.), cloud*.88)*(.05 + 1.05*max(d, 0.));
    c = mix(nc, dc, dk);
    c += vec3(1., .42, .22)*exp(-pow((d - .02)*9., 2.))*.20*(1. - .5*n.z);
    float rim = pow(1. - n.z, 3.2);
    c += mix(vec3(.10, .20, .52), vec3(.42, .66, 1.), dk)*rim*(.42 + 1.1*smoothstep(-.35, .45, d));
    a = smoothstep(1., 1. - px*1.6, r);
    c *= a;
  }
  /* the air around it */
  float out_ = max(r - 1., 0.);
  vec2 dir = p/max(r, 1e-3);
  float lit = smoothstep(-.55, .95, dot(dir, normalize(S.xy)));
  vec3 air = mix(vec3(.12, .22, .60), vec3(.50, .70, 1.), lit)*(exp(-out_*30.)*.75 + exp(-out_*8.)*.22)*(.12 + 1.15*lit*lit);
  c += air*(1. - a)*smoothstep(1.30, 1.10, r);
  o = vec4(c, a)*uTurnE.z;
}`;

/* ── falling through clouds ── */
export const CLOUD_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform vec4 uAir;   /* how thick, how far down, aspect, how light */
out vec4 o;
float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
const mat2 M = mat2(.8, .6, -.6, .8);
/* round billows instead of smoke: the folds are where the noise turns round */
float fb(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a*(1. - abs(n1(p)*2. - 1.)*.92); p = M*p*2.13 + 3.7; a *= .5; }
  return v;
}
void main(){
  vec2 p = vP*vec2(uAir.z, 1.);
  float m = 0.; vec3 c = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float z = float(i);
    /* the near ones are larger and rush by faster */
    vec2 q = p*(1.9 - z*.55) + vec2(z*7.3 + 1.7, -uAir.y*(1.1 + z*1.35));
    float big = n1(q*.62 + z*3.)*.62 + n1(q*1.31 + 9.)*.38;
    float f = fb(q*1.15 + big);
    float d0 = big*.75 + f*.52;
    float d = smoothstep(1.16 - uAir.x*1.02, 1.42 - uAir.x*.92, d0 + .16);
    float up = fb((q + vec2(-.12, .20))*1.15 + big);
    float lit = clamp(.46 + (f - up)*2.6, 0., 1.);
    vec3 col = mix(vec3(.085, .070, .135), vec3(.70, .60, .74), lit*lit*(.55 + .45*f));
    col += vec3(.30, .13, .16)*pow(f, 3.)*.30;
    col *= .62 + .24*z;
    c = mix(c, col, d); m = mix(m, 1., d);
  }
  o = vec4(c*uAir.w*m, m);
}`;

/* ── the two of them, on the wet curve of his eye ── */
export const IRIS_FS = HEAD + /* glsl */ `
in vec2 vU;
uniform sampler2D uEye, uPic;
uniform vec4 uCropP;
uniform vec4 uIn;      /* how clear, time, how wet, beat */
uniform vec4 uPart;    /* which part of the eye picture lies under this */
uniform float uLid;    /* how far down the upper lid covers it (−1: not at all) */
out vec4 o;
void main(){
  vec2 p = vU*2. - 1.;
  float r = length(p);
  if (r > 1.) discard;
  vec4 e = texture(uEye, mix(uPart.xy, uPart.zw, vU));
  /* a mirror that bulges towards you */
  float z = sqrt(max(0., 1. - r*r));
  vec2 q = p*(.86 + .14*r*r);
  q += vec2(sin(uIn.y*1.3 + p.y*3.), cos(uIn.y*1.1 + p.x*3.))*.006*uIn.z;
  vec3 f = texture(uPic, uCropP.xy + clamp(q*.5 + .5 + .0, 0., 1.)*uCropP.zw).rgb;
  float edge = smoothstep(1., .70, r);
  float l = max(e.r, max(e.g, e.b));
  float shine = smoothstep(.62, .92, l);
  vec3 c = f*(1.08 + .10*uIn.w)*mix(.55, 1., z) + e.rgb*.18;
  c = mix(c, max(c, e.rgb), shine);
  /* the lid and its lashes lie on top, and throw a little shadow */
  float ly = uLid + .30*p.x*p.x;
  c *= mix(.50, 1., smoothstep(ly, ly + .55, p.y));
  float k = uIn.x*edge*smoothstep(ly - .04, ly + .10, p.y);
  o = vec4(c*k, k);
}`;

/* ── a tear ── */
export const DROP_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uBack, uPic;
uniform vec4 uCropP;
uniform vec4 uBk;      /* what is behind it: middle and size in that picture */
uniform vec4 uD;       /* how pointed, how visible, time, how much it trembles */
uniform vec4 uIn2;     /* the two of them inside, the heart inside, its beat, how bright what is behind */
uniform vec3 uTintB;
uniform float uSlim;   /* narrower than it is by itself */
out vec4 o;
float wide(float y, float m){
  y = clamp(y, -1., 1.);
  return sqrt(max(0., 1. - y*y))*pow(max((1. - y)*.5, 1e-4), m*.5)*(1. + m*.17);
}
float heart(vec2 p){ p.x = abs(p.x); p.y += .52; if (p.y + p.x > 1.) return sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - .35355; vec2 a = p - vec2(0., 1.), b = p - .5*max(p.x + p.y, 0.); return sqrt(min(dot(a, a), dot(b, b)))*sign(p.x - p.y); }
void main(){
  vec2 p = vP*1.5;
  p.x /= uSlim;
  float t = uD.z, wb = uD.w;
  /* surface tension: it never quite keeps still */
  p.x *= 1. + wb*.055*sin(t*9. + p.y*3.);
  p.y *= 1. - wb*.055*sin(t*9.);
  p.x += wb*.02*sin(t*6.3 + p.y*4.);
  float w = wide(p.y, uD.x);
  float e = 2e-3;
  float dw = (wide(p.y + e, uD.x) - wide(p.y - e, uD.x))/(2.*e);
  float dist = (abs(p.x) - w)/sqrt(1. + dw*dw);
  if (p.y > 1. || p.y < -1.) dist = max(dist, length(vec2(p.x, abs(p.y) - 1.)));
  float px = fwidth(p.y)*1.2;
  float a = smoothstep(px, -px, dist);
  vec2 hp = (p - vec2(0., -.24))/.62;
  float beat = 1. + uIn2.z*.16;
  /* light it gives off */
  vec3 glow = vec3(1., .42, .50)*(exp(-dot(p, p)*1.6)*.55 + exp(-dot(p, p)*4.)*.30)*uIn2.y*beat;
  if (a <= 0.) { o = vec4(glow*uD.y*smoothstep(1.5, .9, max(abs(vP.x), abs(vP.y))*1.5), 0.); return; }
  float cx = clamp(p.x/max(w, 1e-3), -1., 1.);
  float cz = sqrt(max(0., 1. - cx*cx));
  vec3 n = normalize(vec3(cx, -dw, cz));
  /* everything behind it, small and upside down */
  vec2 bu = uBk.xy - n.xy*uBk.zw*(.55 + .45*(1. - n.z));
  vec3 c = texture(uBack, bu).rgb*uTintB*uIn2.w;
  float rim = pow(1. - n.z, 2.2);
  c *= mix(1., .32, smoothstep(.25, .95, 1. - n.z));
  /* the two of them */
  vec2 q = (p - vec2(0., -.22))/.76;
  float r = length(q);
  vec3 f = texture(uPic, uCropP.xy + clamp(q*vec2(1., -1.)*(.50 + .04*r*r) + .5, 0., 1.)*uCropP.zw).rgb;
  c = mix(c, f*1.12, uIn2.x*smoothstep(1.02, .84, r));
  /* the heart that beats in it */
  vec2 h = hp/(.86*beat);
  float hd = heart(h*1.05 + vec2(0., .02));
  vec3 hc = vec3(1., .80, .74)*smoothstep(.05, -.10, hd)*1.25 + vec3(1., .36, .44)*exp(-max(hd, 0.)*4.2)*.85 + vec3(1., .30, .40)*exp(-r*r*1.1)*.35;
  c = mix(c, c*.55 + hc, uIn2.y);
  /* the light on it */
  float s1 = smoothstep(.955, .990, dot(n, normalize(vec3(-.52, .50, .69))));
  float s2 = smoothstep(.975, .995, dot(n, normalize(vec3(.58, -.42, .70))));
  float low = smoothstep(.35, .95, -n.y)*smoothstep(0., .5, n.z);
  c += vec3(1., .97, .95)*(s1*.95 + s2*.55)*(1. - .72*uIn2.x) + mix(vec3(.75, .86, 1.), vec3(1., .62, .66), uIn2.y)*(rim*.42*(.55 + .45*n.y*n.y) + low*.30);
  o = vec4(mix(glow, c, a)*uD.y, a*uD.y*mix(.92, 1., rim));
}`;

/* ── the drop of clear glass with the heart in it (painted) ── */
export const GLASS_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uImg;
uniform vec4 uTone;    /* brightness, how visible, time, how much it trembles */
out vec4 o;
void main(){
  vec2 q = vP;
  float t = uTone.z, wb = uTone.w;
  q.x *= 1. + wb*.045*sin(t*9. + q.y*3.);
  q.y *= 1. - wb*.045*sin(t*9.);
  q.x += wb*.014*sin(t*6.3 + q.y*4.);
  vec4 c = texture(uImg, vec2(q.x, -q.y)*.5 + .5);
  vec2 e = 1. - abs(q);
  c *= step(0., min(e.x, e.y));
  o = vec4(c.rgb*uTone.x, c.a)*uTone.y;
}`;

/* ── the garden, by night: dark soil that only the drop lights up ── */
export const SOIL_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform sampler2D uImg;
uniform vec4 uFoot;    /* where on the screen the hollow is, and how much of the picture one step across and down is */
uniform vec4 uTone;    /* how visible, moonlight, light from the drop, its beat */
uniform vec3 uHol;     /* where the hollow is in the picture; the shape of the picture */
out vec4 o;
void main(){
  vec2 d = vec2(vP.x - uFoot.x, uFoot.y - vP.y)*uFoot.zw;
  vec2 u = uHol.xy + d;
  if (u.y < 0.) discard;
  /* beyond its edges the ground goes on as its own mirror image, nearly in the dark */
  float x = mod(u.x, 2.); x = x > 1. ? 2. - x : x;
  vec4 t = texture(uImg, vec2(x, u.y > 1. ? 2. - u.y : u.y));
  float a = u.y > .9 ? 1. : t.a;
  /* one small light close above the ground: an oval pool that fades out softly */
  float r = length(d*vec2(uHol.z, 2.1));
  float pool = 1./pow(1. + r*r*11., 1.7) + .05*exp(-r*r*1.2);
  vec3 c = t.rgb*(uTone.y*vec3(.50, .56, .82) + pool*uTone.z*(1. + .3*uTone.w)*vec3(3.3, 1.86, 1.80));
  c = 1. - exp(-c*1.12);
  c *= smoothstep(1.3, .66, u.y);
  o = vec4(c*step(.0, a), a)*uTone.x;
}`;

/* ── where it touches the ground: rings of light, and the light that stays in the earth ── */
export const RING_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform vec4 uGlow;    /* first ring, second ring (0…1), the light in the ground, its beat */
out vec4 o;
float ring(float r, float t){
  if (t <= 0. || t >= 1.) return 0.;
  float e = 1. - pow(1. - t, 2.2);
  return exp(-pow((r - e*.92)*mix(16., 26., t), 2.))*pow(1. - t, 1.5);
}
void main(){
  float r = length(vP);
  float k = smoothstep(1., .8, r);
  float a = ring(r, uGlow.x)*1.1 + ring(r, uGlow.y)*.7;
  float b = uGlow.z*(1. + .55*uGlow.w);
  vec3 c = vec3(1., .74, .72)*a;
  c += vec3(1., .82, .74)*exp(-r*r*190.)*b*1.3 + vec3(1., .36, .46)*exp(-r*r*22.)*b*.62 + vec3(1., .26, .40)*exp(-r*r*5.)*b*.22;
  o = vec4(c*k, 0.);
}`;

/* ── the wet line a tear leaves on his cheek ── */
export const TRAIL_FS = HEAD + /* glsl */ `
in vec2 vP;
uniform vec4 uGlow;    /* how visible, how long it is compared to its width */
out vec4 o;
float h1(float p){ return fract(sin(p*127.1)*43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(h1(i), h1(i + 1.), f); }
void main(){
  float y = vP.y*.5 + .5;
  float l = y*uGlow.y;
  float w = mix(.95, .42, y)*(.78 + .30*n1(l*1.3));
  float x = (vP.x + .16*(n1(l*.9 + 7.) - .5))/w;
  float body = smoothstep(1., .30, abs(x));
  float lip = exp(-pow((x + .52)*3.4, 2.))*(.35 + .65*n1(l*2.1 + 3.)) - .55*exp(-pow((x - .55)*3., 2.));
  /* higher up it is nearly dry again */
  float k = smoothstep(1., .12, y)*smoothstep(0., .05, y)*(.55 + .45*n1(l*.7 + 11.));
  vec3 c = vec3(.74, .87, 1.)*max(lip, 0.)*.34 + vec3(.55, .70, .95)*.05;
  o = vec4(c*body, body*(.06 + .10*max(-lip, 0.)))*uGlow.x*k;
}`;
