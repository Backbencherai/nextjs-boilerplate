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
out vec4 o;
void main(){
  vec4 t = texture(uImg, vU);
  float f = 1.;
  if (uTone.z > 0.) { vec2 e = min(vU, 1. - vU); f = smoothstep(0., uTone.z, e.x)*smoothstep(0., uTone.z, e.y); }
  o = vec4(t.rgb*uTone.x + t.rgb*vec3(1., .72, .55)*uTone.w, t.a)*uTone.y*f;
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
uniform vec4 uMove;    /* time, how far the words float in front, how visible they are, kind: 0 card, 1 halo, 2 star */
uniform vec3 uHub;     /* what they all turn around */
uniform float uTurn, uNear;
out vec2 vT;
out vec2 vQ;
out vec3 vF;           /* the colour it has while it is still a star */
out vec2 vK;           /* how visible, how much of a star */
void main(){
  int pi = int(aA.w + .5);
  vec4 rc = texelFetch(uRects, ivec2(pi, 0), 0);
  float asp = texelFetch(uRects, ivec2(pi, 1), 0).x*aB.x;
  vT = vec2(aC.x < 0. ? rc.x : rc.z, aC.y > 0. ? rc.y : rc.w);
  float q = clamp((uWhen.w - uWhen.x - aB.y*uWhen.y)/uWhen.z, 0., 1.);
  float e = q*q*q*(q*(q*6. - 15.) + 10.);

  /* a star: somewhere far out, slowly twinkling */
  float a0 = aB.z*6.2832 + aB.w*37.;
  float r0 = 2.2 + 9.5*pow(fract(aB.w*7.31 + aB.z*3.7), .8);
  vec3 S = uHub + vec3(cos(a0)*r0*1.15, sin(a0)*r0*.95, -7. + 13.*fract(aB.z*13.7 + aB.w));
  float tw = .55 + .45*sin(uMove.x*(1.2 + 2.*aB.w) + aB.z*60.);

  vec2 off = vec2(aC.x*asp, aC.y)*.5;
  vec3 T; vec2 ax = vec2(1., 0.); float h = aA.z*uAt.w;
  vQ = vec2(.5);
  if (uMove.w < .5) {
    float d = textureLod(uDepth, uDep.xy + aA.xy*uDep.zw, 0.).r;
    T = uAt.xyz + vec3((aA.x - .5)*ASP, .5 - aA.y, (d - .5)*uDeep.x + uDeep.y + uMove.y*(.15 + aB.z))*uAt.w;
    vQ = aA.xy + vec2(off.x/ASP, -off.y)*aA.z;
  } else if (uMove.w < 1.5) {
    /* the halo: rings of words that go round behind his head */
    float w = aA.x + uMove.x*(aB.w > .5 ? .05 : -.035)*(1.3 - aA.y);
    T = uAt.xyz + vec3(sin(w)*aA.y, cos(w)*aA.y, 0.)*uAt.w;
    ax = vec2(cos(w), -sin(w));
  } else { T = S; e = 0.; q = 0.; }

  vec3 P = mix(S, T, e);
  /* all of them turn like a galaxy while they fall into place */
  float sp = (1. - e)*(1. - e)*1.7 + uTurn*(1. - e);
  mat2 R = mat2(cos(sp), sin(sp), -sin(sp), cos(sp));
  P.xy = uHub.xy + R*(P.xy - uHub.xy);
  P.z += sin(q*3.14159)*1.6*(aB.w - .25);

  float fly = 1. - smoothstep(.72, 1., q);
  float size = mix(mix(.050, .15 + .10*aB.w, smoothstep(0., .25, q)), h, smoothstep(.35, 1., q));
  vec2 x = normalize(mix(vec2(1., 0.), ax, e));
  P.xy += (x*off.x + vec2(-x.y, x.x)*off.y)*size;
  vF = mix(vec3(1., .84, .72), vec3(1., .56, .66), aB.z)*(uMove.w > .5 && uMove.w < 1.5 ? 1.25 : 1.);
  float al = mix(mix(.34*tw, .85, smoothstep(0., .2, q)), 1., 1. - fly);
  vK = vec2(al*uMove.z, uMove.w > .5 ? 1. : fly);
  gl_Position = uVP*vec4(P, 1.);
  /* nothing hits the lens */
  vK.x *= smoothstep(.12, .50, gl_Position.w/uNear);
}`;
export const TEXT_FS = HEAD + /* glsl */ `
in vec2 vT;
in vec2 vQ;
in vec3 vF;
in vec2 vK;
uniform sampler2D uAtlas, uImg;
uniform vec2 uGain;    /* how bright the picture is inside a letter, and how much of the light from the middle */
out vec4 o;
void main(){
  float a = clamp(texture(uAtlas, vT, -.55).r*1.45, 0., 1.);
  vec4 t = texture(uImg, vQ);
  vec3 c = t.rgb/max(t.a, .02);
  c = c*uGain.x + c*vec3(1., .72, .55)*uGain.y;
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
  o = vec4(c*uGo.w, 1.);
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
    vec4 day = textureGrad(uDay, u, gx*vec2(.25, 1.), gy*vec2(.25, 1.));      /* clouds are in the alpha */
    vec3 night = textureGrad(uNight, u, gx*vec2(.25, 1.), gy*vec2(.25, 1.)).rgb;
    vec2 b = vec2((lo - uBox.x)/(uBox.y - uBox.x), (uBox.w - la)/(uBox.w - uBox.z));
    vec2 be = min(b, 1. - b);
    float k = smoothstep(0., .14, be.x)*smoothstep(0., .14, be.y);
    if (k > 0.) night = mix(night, texture(uHere, b).rgb, k);
    float d = dot(n, S);
    float dk = smoothstep(-.10, .22, d);
    vec3 sea = day.rgb*vec3(.13, .17, .30) + vec3(.004, .008, .020);
    vec3 nc = sea + night*night*vec3(2.6, 1.9, 1.15)*(1. - day.a*.55) + day.a*vec3(.050, .058, .095);
    vec3 dc = mix(day.rgb*1.15, vec3(1.), day.a*.85)*(.05 + 1.05*max(d, 0.));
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
float fb(vec2 p){ return n1(p)*.52 + n1(p*2.07 + 3.1)*.26 + n1(p*4.3 + 9.2)*.14 + n1(p*8.9 + 1.7)*.08; }
void main(){
  vec2 p = vP*vec2(uAir.z, 1.);
  float m = 0.; vec3 c = vec3(0.);
  for (int i = 0; i < 2; i++) {
    float z = float(i);
    vec2 q = p*(1.25 - z*.5) + vec2(z*7.3, -uAir.y*(1.6 + z*1.7));
    float f = fb(q + fb(q*.7)*.6);
    float up = fb(q + vec2(-.10, .16));
    float d = smoothstep(1.02 - uAir.x*1.05, 1.34 - uAir.x*1.05, f + .28);
    vec3 col = mix(vec3(.10, .055, .12), vec3(.62, .44, .56), clamp(.5 + (f - up)*3.2, 0., 1.))*(.75 + .45*z);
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
  float k = uIn.x*edge;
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
out vec4 o;
float wide(float y, float m){
  y = clamp(y, -1., 1.);
  return sqrt(max(0., 1. - y*y))*pow(max((1. - y)*.5, 1e-4), m*.5)*(1. + m*.17);
}
float heart(vec2 p){ p.x = abs(p.x); p.y += .52; if (p.y + p.x > 1.) return sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - .35355; vec2 a = p - vec2(0., 1.), b = p - .5*max(p.x + p.y, 0.); return sqrt(min(dot(a, a), dot(b, b)))*sign(p.x - p.y); }
void main(){
  vec2 p = vP*1.5;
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
