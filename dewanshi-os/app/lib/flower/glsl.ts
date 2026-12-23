/* The shaders. Everything that moves is worked out on the graphics card. */

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uBlades;
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uTime, uOpen, uGrow, uTilt, uBuild, uBeat;
uniform float uFoot;      /* how high on the screen the stem comes out of the dark */
const float PI = 3.14159265;
const float STEM = 3.9;
const vec3 LIGHT = vec3(-.42, .70, .58);

struct Pt { vec3 p, r, u, n; };

vec3 stemAt(float y){
  return vec3(.17*sin(y*.62), y, .08*sin(y*.95) + tan(uTilt)*y*exp(y*1.5));
}
float widthAt(float u){ return pow(u, .42)*sqrt(max(0., 1.-pow(u, 5.))); }
vec3 nod(vec3 p){
  float c = cos(uTilt), s = sin(uTilt);
  return vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c);
}
/* outer petals let go first, the heart of the flower last */
float openOf(float ord){ return clamp(uOpen*1.55 - (1.-ord)*.55, 0., 1.12); }

/* a point on a petal or leaf: u runs from its base to its tip, x is the distance from its middle */
Pt blade(int id, float u, float x){
  vec4 a = texelFetch(uBlades, ivec2(0, id), 0);
  vec4 b = texelFetch(uBlades, ivec2(1, id), 0);
  vec4 c = texelFetch(uBlades, ivec2(2, id), 0);
  vec4 d = texelFetch(uBlades, ivec2(3, id), 0);
  bool leaf = b.y < -.1;
  float open = leaf ? 1. : a.w > .5 ? clamp(uOpen*1.5, 0., 1.) : openOf(d.w);
  float A = mix(c.x, c.y, open) + sin(uTime*.9 + d.z*1.7)*.016 + sin(uTime*.37 + a.x*2.)*.012 + uBeat*.02*(1.-d.w);
  float K = mix(c.z, c.w, open);
  float tip = d.x*open;
  float L = a.y*(leaf ? 1. : uGrow);
  float r = b.x, y = leaf ? 0. : b.y;
  float du = u/6.;
  for (int i = 0; i < 6; i++) {
    float s = (float(i) + .5)*du;
    float f = A + K*s + tip*s*s*s;
    r += L*du*sin(f);
    y += L*du*cos(f);
  }
  float f = A + K*u + tip*u*u*u;
  vec3 er = vec3(cos(a.x), 0., sin(a.x));
  vec3 es = vec3(-er.z, 0., er.x);
  vec3 T = er*sin(f) + vec3(0., cos(f), 0.);
  vec3 N = vec3(0., sin(f), 0.) - er*cos(f);
  float R = mix(max(r, .09), a.z*(leaf ? 1.5 : mix(1.2, 2.2, d.w)), clamp(open, 0., 1.));
  float w = clamp(x/R, -1.5, 1.5);
  Pt o;
  o.p = er*r + vec3(0., y, 0.) + es*R*sin(w) + N*R*(1.-cos(w));
  o.n = N*cos(w) - es*sin(w);
  o.r = es*cos(w) + N*sin(w);
  o.u = T;
  float xx = x/a.z;
  float am = d.y*open*u*u*(.25 + xx*xx);
  float ph = xx*5.5 + u*4. + d.z;
  o.p += o.n*am*sin(ph);
  o.n = normalize(o.n - o.r*am*cos(ph)*5.5/a.z*.8);
  if (leaf) {
    o.p += stemAt(b.y);
  } else {
    o.p = nod(o.p); o.n = nod(o.n); o.r = nod(o.r); o.u = nod(o.u);
  }
  return o;
}
Pt tube(float u, float ang){
  float y = -.07 - STEM*u;
  vec3 c = stemAt(y);
  vec3 t = normalize(stemAt(y + .02) - c);
  vec3 er = vec3(cos(ang), 0., sin(ang));
  Pt o;
  o.p = c + er*(.034 + .014*u);
  o.n = er;
  o.r = t;
  o.u = vec3(-er.z, 0., er.x);
  return o;
}
vec3 petalCol(float u, float ord){
  vec3 c = mix(vec3(.50, .015, .13), vec3(.90, .17, .35), smoothstep(0., .60, u));
  c = mix(c, vec3(.98, .37, .50), smoothstep(.35, .85, u)*mix(.35, 1., ord));
  return mix(c, vec3(1., .66, .74), smoothstep(.72, 1., u)*mix(.25, .85, ord));
}
vec3 leafCol(float u){ return mix(vec3(.16, .42, .28), vec3(.56, .86, .62), u); }
vec3 lit(vec3 base, vec3 n, vec3 p, float u, float ord){
  vec3 v = normalize(uEye - p);
  n *= dot(n, v) >= 0. ? 1. : -1.;
  vec3 l = normalize(LIGHT);
  float d = dot(n, l);
  float ao = mix(.34, 1., smoothstep(0., .62, u))*mix(.80, 1., ord);
  float rim = pow(1. - abs(dot(n, v)), 3.);
  /* light from the window, light through the petal, and a little of its own from the heart */
  vec3 c = base*ao*(vec3(.44, .27, .33) + vec3(.60, .60, .58)*max(d, 0.) + vec3(.56, .30, .36)*max(-d, 0.));
  c += base*vec3(1.05, .55, .68)*(1. - ord)*(1. - ord)*.42*uOpen;
  return c + vec3(1., .55, .66)*rim*.13*ao;
}
`;

export const MESH_VS = COMMON + /* glsl */ `
layout(location=0) in vec2 aG;
uniform int uCount;
uniform float uBack;
out vec3 vC;
out vec3 vN;
out vec3 vP;
out vec4 vI;
void main(){
  int id = gl_InstanceID;
  float u = aG.x;
  Pt q;
  vec4 d = vec4(0.);
  float green = 1.;
  if (id >= uCount) {
    q = tube(u, aG.y*PI);
    vC = leafCol(.12 + .2*(1.-u));
    d.w = 1.;
    u = .8;
  } else {
    vec4 a = texelFetch(uBlades, ivec2(0, id), 0);
    d = texelFetch(uBlades, ivec2(3, id), 0);
    green = a.w;
    q = blade(id, u, aG.y*a.z*widthAt(max(u, .0005)));
    vC = a.w > .5 ? leafCol(u*.7) : petalCol(u, d.w);
  }
  vN = q.n;
  vP = q.p;
  float need = id >= uCount ? (1.-aG.x)*.3 + .05 : green > .5 ? .36 + .2*u : .50 + .28*u;
  gl_Position = uVP*vec4(q.p, 1.);
  vI = vec4(u, aG.y, d.w, uBack*smoothstep(need, need + .22, uBuild)*smoothstep(uFoot, uFoot + .24, gl_Position.y/max(gl_Position.w, .001)));
}`;

export const MESH_FS = COMMON + /* glsl */ `
in vec3 vC;
in vec3 vN;
in vec3 vP;
in vec4 vI;
uniform float uDim;
out vec4 o;
void main(){
  float n = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  if (vI.w <= n) discard;
  float vein = .5 + .5*sin(vI.y*46. + sin(vI.x*9.)*1.5);
  vec3 c = lit(vC*mix(.88, 1.05, vein), normalize(vN), vP, vI.x, vI.z);
  o = vec4(c*uDim, 1.);
}`;

export const WORD_VS = COMMON + /* glsl */ `
layout(location=0) in vec2 aC;
layout(location=1) in vec4 aA;
layout(location=2) in vec4 aB;
uniform sampler2D uRects;
uniform sampler2D uAtA, uDirA, uAtB, uDirB;
uniform ivec2 uKind;      /* 0 flower, 1 a shape in the world, 2 a shape fixed to the screen */
uniform ivec2 uTint;      /* 0 pink, 1 the photo, 2 white */
uniform vec4 uPlaceA, uPlaceB; /* x, y, z, scale */
uniform vec4 uPage;       /* photo: width, height of the page, then how it is cropped */
uniform float uMorph, uSwirl, uAir, uGlow, uAspect, uInk, uSide;
uniform vec3 uRight, uUp, uDir;
uniform vec4 uPtr;        /* pointer in screen space, how strong */
uniform vec4 uRing;       /* where a tap landed, how far the ring has gone, how strong */
uniform int uPick, uHot, uLang;
uniform float uLit;
out vec2 vT;
out vec3 vC;
out vec3 vS;
out vec2 vPh;
out float vF;             /* 1 while a word is in the air, 0 once it is part of something */
flat out vec3 vId;

const vec3 REF = vec3(0., .88, -.47);

void put(vec2 c, float asp, out vec3 P, out vec3 O, out vec3 col, out float al, out float add){
  int b = int(floor(aA.y + .5));
  float h = aB.x, u = aA.z, v = aA.w;
  add = 0.;
  if (b >= 0) {
    vec4 a = texelFetch(uBlades, ivec2(0, b), 0);
    vec4 d = texelFetch(uBlades, ivec2(3, b), 0);
    float x = v*a.z*widthAt(max(u, .0005));
    Pt q = blade(b, u, x);
    float face = dot(q.n, uEye - q.p) >= 0. ? 1. : -1.;
    float turn = dot(q.u, REF) >= 0. ? 1. : -1.;
    Pt k = blade(b, clamp(u + c.y*turn*h*.5/a.y, .002, 1.), x + c.x*turn*face*h*asp*.5);
    O = q.p;
    P = k.p + k.n*face*.004;
    vec3 base = a.w > .5 ? leafCol(.35 + .65*u) : petalCol(min(1., u + .10), d.w);
    base = mix(base, a.w > .5 ? vec3(.86, 1., .88) : vec3(1., .86, .88), .05 + .20*aB.z*aB.w);
    col = lit(base*(1.10 + .42*aB.w), q.n, q.p, u, d.w);
    al = 1.;
  } else if (b == -1) {
    Pt q = tube(u, v*PI);
    float face = 1.;
    O = q.p;
    P = q.p + q.r*c.x*h*asp*.5 + q.u*c.y*h*.5 + q.n*.004;
    col = lit(leafCol(.75)*(1.05 + .4*aB.w), q.n, q.p, .9, 1.);
    al = smoothstep(-.05, .25, dot(q.n, normalize(uEye - q.p)));
  } else {
    float a = u*6.2832 + uTime*(.02 + .03*aB.z)*(aB.w > .5 ? 1. : -1.);
    float r = 1.45 + .95*aB.z;
    O = vec3(cos(a)*r, v*3.4 - 2.4 + sin(uTime*.3 + u*30.)*.12, sin(a)*r);
    P = O + (uRight*c.x*asp + uUp*c.y)*h*.32;
    col = mix(vec3(1., .55, .66), vec3(1., .86, .70), aB.w)*1.1;
    al = uAir*(.10 + .26*aB.w)*(.6 + .4*sin(uTime*1.3 + u*90.));
    add = .7;
  }
}

void shaped(int slot, int kind, int tint, vec4 at, vec4 dir, vec4 place, vec2 c, float asp, out vec3 P, out vec3 O, out vec3 col, out float al, out float add, out float ph, out vec2 puv){
  float h = at.w*place.w;
  float sy = sin(dir.x), cy = cos(dir.x), sp = sin(dir.y), cp = cos(dir.y), sr = sin(dir.z), cr = cos(dir.z);
  vec3 n = vec3(sy*cp, sp, cy*cp);
  vec3 r0 = vec3(cy, 0., -sy), u0 = vec3(-sp*sy, cp, -sp*cy);
  vec3 r = r0*cr + u0*sr, u = u0*cr - r0*sr;
  O = at.xyz*place.w + place.xyz;
  vec3 off = (r*c.x*asp*dir.w + u*c.y)*h*.5;
  puv = vec2((at.x + off.x/place.w)/uPage.x + .5, .5 - (at.y + off.y/place.w)/uPage.y);
  ph = tint == 1 ? 1. : 0.;
  al = at.w > .0 ? 1. : 0.;
  add = 0.;
  if (kind == 2) {
    vec3 q = O;
    O = uEye + uDir*place.z + uRight*q.x + uUp*q.y;
    P = O + (uRight*c.x*asp*dir.w + uUp*c.y)*h*.5;
    col = vec3(1.04, 1., .985);
    return;
  }
  P = O + off;
  float f = dot(n, normalize(uEye - O));
  if (tint == 2) {
    col = mix(vec3(1., .93, .94), vec3(1., .72, .80), aB.z*.5);
    al *= smoothstep(-.2, .3, f)*.88 + .12;
  } else if (tint == 0) {
    vec3 base = mix(vec3(.96, .30, .44), vec3(1., .74, .80), aB.w);
    float d = dot(n, normalize(LIGHT));
    col = base*(vec3(.52, .40, .44) + .52*max(d, 0.)) + vec3(1., .85, .88)*pow(max(d, 0.), 18.)*.35 + vec3(1., .5, .6)*pow(1.-abs(f), 3.)*.3;
    al *= smoothstep(-.02, .16, f);
  } else col = vec3(1.);
}

void main(){
  int pi = int(aA.x + .5);
  vec4 rc = texelFetch(uRects, ivec2(pi, 0), 0);
  float asp = texelFetch(uRects, ivec2(pi, 1), 0).x;
  ivec2 tx = ivec2(gl_InstanceID % 256, gl_InstanceID / 256);
  vec4 atA = texelFetch(uAtA, tx, 0), atB = texelFetch(uAtB, tx, 0);
  vId = vec3(float((gl_InstanceID + 1) & 255), float(((gl_InstanceID + 1) >> 8) & 255), 0.)/255.;

  float q = clamp((uBuild - aB.y)/.07, 0., 1.);
  float m = clamp(uMorph*1.7 - aB.z*.7, 0., 1.);
  if (uKind.y > 0 && atB.w < 0.) m = 0.;
  if (q <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  m = m*m*(3. - 2.*m);

  vec3 P = vec3(0.), O = vec3(0.), col = vec3(1.);
  float al = 0., add = 0., ph = 0.;
  vec2 puv = vec2(0.);
  float loose = aA.y < -1.5 ? 1. : 0.;
  vF = max(smoothstep(0., .2, m)*(1. - smoothstep(.8, 1., m)), loose*max(uKind.x == 0 ? 1. - m : 0., uKind.y == 0 ? m : 0.));
  if (m < 1.) {
    if (uKind.x == 0) put(aC, asp, P, O, col, al, add);
    else shaped(0, uKind.x, uTint.x, atA, texelFetch(uDirA, tx, 0), uPlaceA, aC, asp, P, O, col, al, add, ph, puv);
  }
  if (m > 0.) {
    vec3 P2, O2, col2; float al2, add2, ph2 = 0.; vec2 puv2 = vec2(0.);
    if (uKind.y == 0) put(aC, asp, P2, O2, col2, al2, add2);
    else shaped(1, uKind.y, uTint.y, atB, texelFetch(uDirB, tx, 0), uPlaceB, aC, asp, P2, O2, col2, al2, add2, ph2, puv2);
    if (m >= 1.) { P = P2; O = O2; }
    else {
      /* fly in an arc, turning around the middle, and never through the same point twice */
      float arc = sin(m*PI);
      vec3 out3 = normalize(vec3(aB.z - .5, aB.w - .5, fract(aB.z*17.3) - .2))*uSwirl*(.35 + .9*fract(aB.w*9.1));
      vec3 O3 = mix(O, O2, m) + out3*arc;
      float sp = arc*uSwirl*(aB.w > .5 ? .55 : -.55);
      mat2 R = mat2(cos(sp), -sin(sp), sin(sp), cos(sp));
      vec3 e = mix(P - O, P2 - O2, m);
      vec3 face = (uRight*aC.x*asp + uUp*aC.y)*.020;
      P = O3 + mix(e, face, arc*.75);
      O = O3;
      P.xz = R*P.xz;
      O.xz = R*O.xz;
    }
    col = mix(col, col2, m); al = mix(al, al2, m); add = mix(add, add2, m); ph = mix(ph, ph2, m); puv = ph2 > 0. ? puv2 : puv;
    /* a crowd of them in the air must not burn white */
    if (m < 1.) al *= 1. - .52*sin(m*PI);
  }

  /* being written: big and easy to read on the way in, tiny once it is part of the flower */
  if (q < 1.) {
    float e = q*q*(3. - 2.*q);
    float side = aB.z < .5 ? -1. : 1.;
    vec3 from = vec3(side*(3.2 + 2.6*fract(aB.z*7.7))*uSide, O.y*.55 + (aB.w - .5)*2.5 - .85, 1.2 + 1.8*fract(aB.w*5.3));
    float sp = (1. - e)*side*.9;
    vec3 c3 = mix(from, O, e);
    c3.y += sin(q*PI)*.35*(aB.w - .3);
    c3.xz = mat2(cos(sp), -sin(sp), sin(sp), cos(sp))*c3.xz;
    float hf = mix(.115 + .075*aB.w, .05, e);
    vec3 fl = (uRight*aC.x*asp + uUp*aC.y)*hf*.5;
    P = c3 + mix(fl, P - O, e*e*e);
    O = c3;
    col = mix(mix(vec3(1., .86, .90), col, aA.y > -.5 && aA.y < 45.5 ? .62 : .35), col, e*e);
    al *= smoothstep(0., .12, q)*mix(mix(.95, .50, smoothstep(.45, .8, uBuild)), 1., e*e);
    vF = max(vF, 1. - e*e*e);
    add = mix(.12, add, e);
  }

  vec4 clip = uVP*vec4(P, 1.);
  vec4 mid = uVP*vec4(O, 1.);
  vec2 nd = mid.xy/max(mid.w, .001);
  float still = max(uKind.x == 0 ? 1. - smoothstep(0., .2, m) : 0., uKind.y == 0 ? smoothstep(.8, 1., m) : 0.);
  al *= mix(1., smoothstep(uFoot, uFoot + .24, nd.y), still*(1. - vF));

  /* words lift towards a finger */
  if (uPtr.z > .001 && q >= 1.) {
    vec2 dd = (nd - uPtr.xy)*vec2(uAspect, 1.);
    float g = exp(-dot(dd, dd)*uPtr.w)*uPtr.z;
    vec3 away = normalize(uEye - O);
    P += away*g*(.10 + .16*aB.w) + (uRight*(aB.z - .5) + uUp*(aB.w - .5))*g*.10;
    col += vec3(1., .72, .78)*g*.55;
    clip = uVP*vec4(P, 1.);
  }
  /* a tap sends a ring of light through the petals */
  if (uRing.w > .001) {
    float dd = length((nd - uRing.xy)*vec2(uAspect, 1.)) - uRing.z;
    col += vec3(1., .72, .78)*exp(-dd*dd*90.)*uRing.w;
  }
  float lift = min(.05, .011*length(uEye - P));
  if (uHot >= 0) {
    /* the word we are looking at is always whole, also where its petal folds */
    if (gl_InstanceID == uHot) { col = vec3(1.7, 1.62, 1.5); al = 1.; lift *= 7.; }
    else col *= .62;
  }
  /* one language stands out from all the others */
  if (uLit > .001) {
    if (pi == uLang) {
      col = mix(col, vec3(1.8, 1.62, 1.36), uLit);
      P = O + (P - O)*(1. + .45*uLit);
      clip = uVP*vec4(P, 1.);
      lift *= 1. + 10.*uLit;
    } else col *= 1. - .62*uLit;
  }
  col += col*uBeat*.22;

  /* a hair in front of the petal it is written on, and never in front of the next one */
  vec4 front = uVP*vec4(P + normalize(uEye - P)*lift, 1.);
  clip.z = front.z/front.w*clip.w;
  gl_Position = clip;
  vT = vec2(aC.x < 0. ? rc.x : rc.z, aC.y > 0. ? rc.y : rc.w);
  vC = col*uGlow;
  vS = vec3(al*uInk, add, ph);
  vPh = puv;
}`;

export const WORD_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uAtlas, uPhoto;
uniform vec4 uCrop;
uniform vec4 uPage;
uniform int uPick;
uniform vec4 uRoom[3];    /* where text stands: middle and half size, in screen space */
uniform vec3 uRoomK;      /* the screen in pixels, and how strict to be */
in vec2 vT;
in vec3 vC;
in vec3 vS;
in vec2 vPh;
in float vF;
flat in vec3 vId;
out vec4 o;
void main(){
  if (uPick == 1) { if (vS.x < .3) discard; o = vec4(vId, 1.); return; }
  float a = clamp(texture(uAtlas, vT, -.55).r*1.45, 0., 1.);
  vec3 c = vC;
  if (vS.z > 0.) {
    vec3 p = texture(uPhoto, uCrop.xy + clamp(vPh, 0., 1.)*uCrop.zw).rgb;
    c = mix(c, p*1.5 + .03, vS.z);
    vec2 k = max(abs(vPh - .5)*uPage.xy - uPage.xy*.5 + .10, 0.);
    a *= mix(1., 1. - smoothstep(.09, .105, length(k)), smoothstep(.8, 1., vS.z));
  }
  a *= vS.x;
  /* a word in the air fades out before it reaches something you are meant to read */
  if (vF*uRoomK.z > .001) {
    vec2 n = gl_FragCoord.xy/uRoomK.xy*2. - 1.;
    float k = 1.;
    for (int i = 0; i < 3; i++) {
      if (uRoom[i].z <= 0.) continue;
      vec2 d = max(abs(n - uRoom[i].xy) - uRoom[i].zw, 0.)*vec2(uRoomK.x/uRoomK.y, 1.);
      k *= smoothstep(.012, .085, length(d));
    }
    a *= mix(1., k, vF*uRoomK.z);
  }
  if (a < .004) discard;
  o = vec4(c*a, a*(1. - vS.y));
}`;

/* the photo the words turn into; it has depth, so it moves a little when you do */
export const PAGE_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 aC;
uniform mat4 uVP;
uniform vec4 uPlace;
uniform vec4 uPage;
out vec2 vU;
void main(){
  vU = vec2(aC.x*.5 + .5, .5 - aC.y*.5);
  gl_Position = uVP*vec4(uPlace.xyz + vec3(aC*uPage.xy*.5*uPlace.w, -.012), 1.);
}`;
export const PAGE_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uPhoto, uDepth;
uniform vec4 uCrop;
uniform vec4 uPage;
uniform vec3 uLook; /* parallax x, y, alpha */
in vec2 vU;
out vec4 o;
void main(){
  vec2 p = vU;
  for (int i = 0; i < 4; i++) {
    float d = texture(uDepth, uCrop.xy + p*uCrop.zw).r - .55;
    p = vU + uLook.xy*d;
  }
  vec3 c = texture(uPhoto, uCrop.xy + clamp(p, 0., 1.)*uCrop.zw).rgb;
  vec2 q = abs(vU - .5)*uPage.xy;
  float r = .10;
  vec2 k = q - uPage.xy*.5 + r;
  float e = length(max(k, 0.)) - r;
  float a = (1. - smoothstep(-.006, .004, e))*uLook.z;
  o = vec4(c*a, a);
}`;

/* the smooth body under a shape */
export const SOLID_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
uniform mat4 uVP;
uniform vec4 uPlace;
out vec3 vP;
out vec3 vN;
void main(){ vN = aN; vP = aP*uPlace.w + uPlace.xyz; gl_Position = uVP*vec4(vP, 1.); }`;
export const SOLID_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vP;
in vec3 vN;
uniform vec3 uEye, uCol, uRim;
uniform float uK, uBeat;
out vec4 o;
void main(){
  float n = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  if (uK <= n) discard;
  vec3 q = normalize(vN), v = normalize(uEye - vP), l = normalize(vec3(-.42, .70, .58));
  float d = max(dot(q, l), 0.), f = 1. - max(dot(q, v), 0.);
  vec3 c = uCol*(.55 + .85*d) + uRim*(pow(f, 3.2)*.42 + pow(max(dot(reflect(-l, q), v), 0.), 22.)*.22);
  o = vec4(c*(1. + uBeat*.25), 1.);
}`;

export const FULL_VS = /* glsl */ `#version 300 es
layout(location=0) in vec2 aC;
out vec2 vU;
void main(){ vU = aC*.5 + .5; gl_Position = vec4(aC, 0., 1.); }`;

/* the air around the flower */
export const SKY_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vU;
uniform vec4 uSun;   /* where the flower's head is, how bright, how wide */
uniform float uAspect, uTime, uWarm;
out vec4 o;
void main(){
  vec2 d = (vU*2. - 1. - uSun.xy)*vec2(uAspect, 1.);
  float r = length(d);
  float g = exp(-r*r*uSun.w);
  float g2 = exp(-r*r*uSun.w*.42);
  vec3 dark = mix(vec3(.016, .006, .011), vec3(.050, .016, .036), uWarm);
  vec3 c = dark + vec3(.150, .028, .066)*g2*uSun.z + vec3(.130, .040, .060)*g*uSun.z;
  c += vec3(.075, .020, .034)*uWarm*pow(1. - vU.y, 2.4);
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime)*61., vec2(12.9898, 78.233)))*43758.5453);
  o = vec4(c + (n - .5)*.012, 1.);
}`;

export const BLUR_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uT;
uniform vec2 uStep;
uniform float uCut;
out vec4 o;
vec3 g(vec2 p){ vec3 c = texture(uT, p).rgb; float l = max(c.r, max(c.g, c.b)); return c*smoothstep(uCut, uCut + .35, l); }
void main(){
  vec3 c = g(vU)*.227;
  c += (g(vU + uStep*1.385) + g(vU - uStep*1.385))*.316;
  c += (g(vU + uStep*3.231) + g(vU - uStep*3.231))*.0703;
  o = vec4(c, 1.);
}`;

export const FINAL_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vU;
uniform sampler2D uT, uB;
uniform vec4 uFx; /* glow, vignette, split, flash */
uniform float uTime, uAspect, uFilm;
out vec4 o;
void main(){
  vec2 d = vU - .5;
  vec2 s = d*dot(d, d)*uFx.z;
  vec3 c = vec3(texture(uT, vU + s).r, texture(uT, vU).g, texture(uT, vU - s).b);
  c += texture(uB, vU).rgb*uFx.x;
  c += vec3(1., .90, .92)*uFx.w;
  c = c*(1.10 + c*.16)/(1. + c*.30);  /* soft shoulder, so highlights never clip flat */
  if (uFilm > 0.) {
    /* a softer one for a bright sky: gold stays gold, and only the sun is white */
    float l = max(c.r, max(c.g, c.b)), k = l > .58 ? .58 + .42*(1. - exp((.58 - l)/.42)) : l;
    c = mix(c, mix(c*(k/max(l, 1e-3)), k*vec3(1., .955, .885), smoothstep(.78, 1.9, l)*.72), uFilm);
  }
  c *= 1. - uFx.y*smoothstep(.25, .95, length(d*vec2(mix(1., uAspect, .5), 1.))*1.15);
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime*.7)*97., vec2(12.9898, 78.233)))*43758.5453);
  o = vec4(c + (n - .5)*.018, 1.);
}`;
