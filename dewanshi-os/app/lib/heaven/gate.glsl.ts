/* The way in: a golden gate in the night, the light behind its doors, and the sky it leads to.
   Like everything here it is premultiplied: colour that is light has no alpha. */

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
`;
const NOISE = /* glsl */ `
float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
`;

/* ── a flat picture: on the whole screen, or standing in the world ── */
export const FLAT_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
uniform mat4 uVP;
uniform vec4 uAt;     /* middle, half its height */
uniform vec2 uFlat;   /* on the screen instead of in the world; how wide it is for its height */
out vec2 vP;
out vec4 vC;
void main(){
  vP = aC;
  gl_Position = uFlat.x > .5 ? vec4(uAt.xy + aC*vec2(uAt.z, uAt.w), 0., 1.) : uVP*vec4(uAt.xyz + vec3(aC.x*uFlat.y, aC.y, 0.)*uAt.w, 1.);
  vC = gl_Position;
}`;

/* ── a sky far away, painted; its clouds come towards us and its sun has beams ── */
export const SEA_FS = HEAD + NOISE + /* glsl */ `
in vec4 vC;
uniform sampler2D uImg;
uniform vec4 uSunAt;   /* the sun: where it is on the screen (−1…1), and in the picture (0…1) */
uniform vec4 uFit;     /* how much of the picture one screen height shows, the shape of the picture, the shape of the screen, time */
uniform vec4 uTone;    /* brightness, the sun, its beams, how many stars */
uniform vec4 uMood;    /* its colour, how visible it is */
uniform float uFlow;   /* how fast the clouds come */
out vec4 o;
float star(vec2 p, float n, float seed){
  vec2 q = p*n, g = floor(q), f = fract(q) - .5;
  float r = h1(g + seed);
  if (r < .86) return 0.;
  vec2 c = (vec2(h1(g + seed + 3.1), h1(g + seed + 7.7)) - .5)*.6;
  float d = dot(f - c, f - c), s = .0011*(.3 + 2.2*pow(h1(g + seed + 11.3), 5.));
  return max(s/(d + s) - .03, 0.)*(.55 + .45*sin(uFit.w*(1. + 3.*h1(g + 5.)) + r*90.));
}
void main(){
  vec2 p = vC.xy/vC.w;
  vec2 q = vec2((p.x - uSunAt.x)*uFit.z, p.y - uSunAt.y);
  vec2 d = vec2(q.x/uFit.y, -q.y)*.5*uFit.x;
  vec2 uv = uSunAt.zw + d;
  /* two pictures that take turns: each one drifts towards us and starts again while nobody looks at it */
  vec2 v = d*(.34*smoothstep(.01, .26, d.y) + .05)*uFlow;
  float a = fract(uFit.w*.042), b = fract(a + .5);
  vec3 c = mix(texture(uImg, uv - v*a).rgb, texture(uImg, uv - v*b).rgb, abs(2.*a - 1.));
  float r = length(q);
  vec2 dir = q/max(r, 1e-3);
  float up = smoothstep(-.10, .5, q.y);
  float ray = n1(dir*3.4 + vec2(uFit.w*.045, 3.))*.62 + n1(dir*8.6 - vec2(uFit.w*.06, 9.))*.38;
  ray = smoothstep(.42, .86, ray);
  c += vec3(1., .70, .46)*ray*exp(-r*.95)*smoothstep(.06, .5, r)*(.35 + .65*up)*uTone.z;
  c += (vec3(1., .76, .56)*exp(-r*r*7.)*.42 + vec3(1., .54, .40)*exp(-r*2.1)*.26)*uTone.y;
  if (uTone.w > 0.) {
    float dark = smoothstep(.34, .10, dot(c, vec3(.4, .4, .2)))*smoothstep(-.02, .16, -d.y);
    vec2 sp = q*.5;
    c += vec3(1., .92, .84)*(star(sp, 26., 0.) + star(sp + .3, 44., 17.)*.7)*dark*uTone.w;
  }
  o = vec4(c*uMood.rgb*uTone.x, 1.)*uMood.a;
}`;

/* ── something painted that hangs in the air: a cloud, a palace, a lamp, a halo ── */
export const PUFF_FS = HEAD + /* glsl */ `
in vec2 vP;
in vec4 vC;
uniform sampler2D uImg;
uniform vec4 uTone;    /* brightness, how visible, how much of it is lost in the haze, how near it may come */
uniform vec4 uHaze;    /* the colour of the haze; how much more it glows than it covers */
uniform vec3 uTurn;    /* turned by; mirrored (−1) or not (1); a cloud's own shape, which slowly changes (0: not a cloud) */
out vec4 o;
void main(){
  float s = sin(uTurn.x), k = cos(uTurn.x);
  vec2 q = mat2(k, s, -s, k)*vP*vec2(uTurn.y, 1.);
  if (uTurn.z > 0.) {
    float w = uTurn.z;
    q += vec2(sin(q.y*2.6 + w*3.1) + .5*sin(q.y*5.9 - w*1.7), .9*sin(q.x*3.3 + w*2.3) + .5*sin(q.x*7.1 - w*4.1))*.065;
  }
  vec4 t = texture(uImg, vec2(q.x, -q.y)*.5 + .5);
  vec2 e = 1. - abs(q);
  t *= smoothstep(0., .06, min(e.x, e.y));
  vec3 c = mix(t.rgb*uTone.x, uHaze.rgb*t.a, uTone.z);
  /* nothing hits the lens: what comes very close melts away */
  float n = smoothstep(uTone.w*.3, uTone.w, vC.w);
  o = vec4(c, t.a*(1. - uHaze.w))*uTone.y*n;
}`;

/* ── the gate: gold on its own relief, with the doorway cut out ── */
export const GATE_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aG;
uniform mat4 uVP;
uniform vec4 uAt;      /* middle, how tall */
uniform vec3 uForm;    /* width for its height, how deep the relief is, what depth its doors have */
uniform sampler2D uDepth;
out vec2 vU;
void main(){
  vU = aG;
  float d = textureLod(uDepth, aG, 0.).r - uForm.z;
  vec3 P = uAt.xyz + vec3((aG.x - .5)*uForm.x, .5 - aG.y, d*uForm.y)*uAt.w;
  /* what stands out is a little smaller, so from straight ahead this is the flat picture, to the pixel */
  P.xy *= 1. - P.z/18.6603;
  gl_Position = uVP*vec4(P, 1.);
}`;
export const GATE_FS = HEAD + /* glsl */ `
in vec2 vU;
uniform sampler2D uImg;
uniform vec4 uDoor;    /* the doorway in the picture: left, top, right, bottom */
uniform vec4 uLit;     /* how far it is open, its heartbeat, brightness, how visible */
uniform vec2 uSheen;   /* a light that wanders over the gold; the shape of the picture */
out vec4 o;
void main(){
  vec4 t = texture(uImg, vU);
  vec2 a = step(uDoor.xy, vU)*step(vU, uDoor.zw);
  vec2 m = (uDoor.xy + uDoor.zw)*.5, h = (uDoor.zw - uDoor.xy)*.5;
  float e = length(max(abs(vU - m) - h, 0.)*vec2(uSheen.y, 1.));
  float near = exp(-e*7.);
  float gold = max(t.r - t.b*.7, 0.);
  float w = abs(fract(vU.x*.55 + vU.y*.40 - uSheen.x) - .5);
  vec3 c = t.rgb*(uLit.z + near*(uLit.x*.30*vec3(1., .82, .66) + uLit.y*.22));
  c += vec3(1., .70, .38)*gold*(pow(max(1. - w*7., 0.), 2.)*.42 + near*uLit.x*.10);
  o = vec4(c, t.a)*uLit.w*(1. - a.x*a.y);
}`;

/* ── one of its doors, turning on its hinges ── */
export const LEAF_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
uniform mat4 uVP;
uniform vec4 uAt;      /* the hinge: x, y of its middle, z; half its height */
uniform vec4 uLeaf;    /* how wide (to the left: negative), how far it is open, and where hinge and edge are in the picture */
uniform vec2 uV;       /* top and bottom in the picture */
out vec3 vU;
void main(){
  float s = aC.x*.5 + .5;
  vU = vec3(mix(uLeaf.z, uLeaf.w, s), mix(uV.y, uV.x, aC.y*.5 + .5), s);
  gl_Position = uVP*vec4(uAt.x + uLeaf.x*cos(uLeaf.y)*s, uAt.y + aC.y*uAt.w, uAt.z - abs(uLeaf.x)*sin(uLeaf.y)*s, 1.);
}`;
export const LEAF_FS = HEAD + /* glsl */ `
in vec3 vU;
uniform sampler2D uImg;
uniform vec4 uLit;     /* how far open (0…1), its heartbeat, brightness, how visible */
out vec4 o;
void main(){
  vec3 t = texture(uImg, vU.xy).rgb;
  float l = dot(t, vec3(.4, .4, .2));
  float edge = smoothstep(.90, 1., vU.z);
  /* it turns away from the lamps in front, and into the light behind */
  vec3 c = t*mix(uLit.z*(1. + .18*uLit.y*pow(vU.z, 3.)), .40 + .85*pow(vU.z, 2.2), uLit.x);
  c += vec3(1., .66, .34)*l*l*uLit.x*(.18 + .5*vU.z);
  c += vec3(1., .78, .48)*edge*(.10*uLit.y + .30*uLit.x);
  o = vec4(c, 1.)*uLit.w;
}`;

/* ── light that comes out of an opening: how much of the way back to the sun lies inside it ── */
export const RAYS_FS = HEAD + NOISE + /* glsl */ `
in vec2 vP;
uniform vec4 uDoor;    /* the opening on the screen: its middle, half its width and height, in half screen heights */
uniform vec4 uGlow;    /* how strong, how soon it fades, time, the shape of the screen */
uniform vec3 uFrom;    /* where in the opening the sun stands; how much of the light is left inside of it, so heaven can be seen */
out vec4 o;
void main(){
  vec2 p = vec2(vP.x*uGlow.w, vP.y) - uDoor.xy - uFrom.xy;
  vec2 lo = -uDoor.zw - uFrom.xy, hi = uDoor.zw - uFrom.xy;
  vec2 b = vec2(p.x > 0. ? hi.x/max(p.x, 1e-4) : lo.x/min(p.x, -1e-4), p.y > 0. ? hi.y/max(p.y, 1e-4) : lo.y/min(p.y, -1e-4));
  float f = clamp(min(b.x, b.y), 0., 1.);
  vec2 dir = p/max(length(p), 1e-3);
  float str = n1(dir*4.2 + vec2(uGlow.z*.10, 2.))*.6 + n1(dir*11. - vec2(uGlow.z*.13, 5.))*.4;
  str = mix(.30, 1.35, smoothstep(.28, .80, str));
  vec2 e = max(abs(vec2(vP.x*uGlow.w, vP.y) - uDoor.xy) - uDoor.zw, 0.);
  float g = pow(f, 1.25)*exp(-length(e)*uGlow.y)*mix(str, 1., f*f)*mix(1., uFrom.z, smoothstep(.90, 1., f));
  vec3 c = mix(vec3(1., .38, .22), vec3(1., .74, .50), pow(f, .8))*g;
  /* fine grain, so the wide soft light has no steps in it */
  c += (h1(gl_FragCoord.xy*.013) - .5)*.006*step(.002, g);
  o = vec4(max(c, 0.)*uGlow.x, 0.);
}`;

/* ── gold dust: in the air around us, or out of the door ── */
export const DUST_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
layout(location=1) in vec4 aR;
uniform mat4 uVP;
uniform vec4 uBox;     /* the middle of the air around us, time */
uniform vec4 uSize;    /* how wide, high and deep it is, how large a grain */
uniform vec4 uGap;     /* the gap: x, its lower end, its height, half its width */
uniform vec3 uMode;    /* in the air (0) or out of the door (1), how visible, how fast */
uniform vec2 uF;
out vec2 vP;
out float vA;
void main(){
  float t = uBox.w, a;
  vec3 P;
  if (uMode.x < .5) {
    vec3 m = aR.xyz*uSize.xyz + vec3(sin(t*.31 + aR.w*40.)*.3, t*(.12 + .3*aR.w)*uMode.z, cos(t*.27 + aR.x*50.)*.3);
    P = uBox.xyz + mod(m - uBox.xyz, uSize.xyz) - uSize.xyz*.5;
    vec3 e = abs(P - uBox.xyz)/uSize.xyz*2.;
    a = smoothstep(1., .7, e.y)*smoothstep(1., .8, e.z);
  } else {
    float k = fract(aR.x + t*(.05 + .08*aR.y)*uMode.z);
    float side = aR.z > .5 ? 1. : -1.;
    P = vec3(uGap.x + side*(uGap.w*aR.w + k*(.2 + 2.1*aR.w*aR.w) + .10*sin(t*.9 + aR.y*30.)*k), uGap.y + uGap.z*fract(aR.z*7.7) + k*(.4 + 1.9*aR.y), .1 + k*(.3 + 4.*aR.x*aR.w));
    a = smoothstep(0., .10, k)*smoothstep(1., .4, k);
  }
  a *= .55 + .45*sin(t*(1.5 + 3.*aR.y) + aR.x*60.);
  vec4 q = uVP*vec4(P, 1.);
  float s = uSize.w*(.45 + 1.3*aR.y*aR.y*aR.y);
  vP = aC;
  vA = a*uMode.y*smoothstep(1., 4., q.w);
  gl_Position = q + vec4(aC*s*uF, 0., 0.);
}`;
export const DUST_FS = HEAD + /* glsl */ `
in vec2 vP;
in float vA;
out vec4 o;
void main(){
  float r = dot(vP, vP);
  float g = exp(-r*22.)*1.2 + exp(-r*5.)*.32;
  o = vec4(mix(vec3(1., .62, .34), vec3(1., .93, .76), exp(-r*14.))*g*vA*smoothstep(1., .6, r), 0.);
}`;

/* ── petals, thrown by the gods: marigold, rose and jasmine ── */
export const PETAL_VS = HEAD + /* glsl */ `
layout(location=0) in vec2 aC;
layout(location=1) in vec4 aR;
uniform mat4 uVP;
uniform vec4 uBox;     /* the middle of the air around us, time */
uniform vec4 uSize;    /* how wide, high and deep it is, how large a petal */
uniform vec4 uMode;    /* how visible, how fast they fall; the shape of the screen; how much they leave uFree alone */
uniform vec4 uFree;    /* what is written there: its middle and half its size, on the screen */
out vec2 vP;
out vec4 vK;           /* its light, how visible, which flower, a number of its own */
void main(){
  float t = uBox.w, v = .55 + .45*aR.w;
  vec3 m = aR.xyz*uSize.xyz + vec3(sin(t*.8*v + aR.x*40.)*.42, -t*v*uMode.y, cos(t*.7*v + aR.y*40.)*.42);
  vec3 P = uBox.xyz + mod(m - uBox.xyz, uSize.xyz) - uSize.xyz*.5;
  vec3 x = normalize(vec3(sin(aR.x*50.), cos(aR.y*70.), sin(aR.z*90.) + .2));
  float w = t*(.9 + 1.9*aR.w) + aR.x*20., s = sin(w), c = cos(w);
  vec3 l = vec3(aC.x*.72, aC.y, 0.);
  /* a petal is a little hollow */
  l.z = (aC.x*aC.x + aC.y*aC.y*.6 - .5)*.34;
  vec3 r = l*c + cross(x, l)*s + x*dot(x, l)*(1. - c);
  vec3 n = vec3(0., 0., 1.)*c + cross(x, vec3(0., 0., 1.))*s + x*x.z*(1. - c);
  vec4 q = uVP*vec4(P + r*uSize.w*(.7 + .6*aR.z), 1.);
  vec3 e = abs(P - uBox.xyz)/uSize.xyz*2.;
  /* no petal behind a word */
  vec4 f = uVP*vec4(P, 1.);
  vec2 g = abs(f.xy/f.w - uFree.xy) - uFree.zw - uSize.w*7.46/f.w*vec2(1./uMode.z, 1.);
  float clear = 1. - uMode.w*(1. - smoothstep(0., .05, max(g.x*uMode.z, g.y)));
  vP = aC;
  vK = vec4(.60 + .55*abs(dot(n, normalize(vec3(.25, .75, .6)))) + .25*pow(1. - abs(n.z), 2.), uMode.x*clear*smoothstep(1., .8, e.y)*smoothstep(1., .85, e.z)*smoothstep(1.4, 4., q.w), fract(aR.w*7.3 + aR.y), aR.x);
  gl_Position = q;
}`;
export const PETAL_FS = HEAD + /* glsl */ `
in vec2 vP;
in vec4 vK;
out vec4 o;
void main(){
  float y = vP.y*.5 + .5;
  float w = pow(max(sin(3.14159*pow(y, .72)), 0.), .62)*.92;
  /* the little notch at its tip */
  float tip = 1. - .10*exp(-vP.x*vP.x*22.);
  float d = min(w - abs(vP.x), (tip - y)*2.);
  float px = max(fwidth(d), 1e-4);
  float a = smoothstep(0., px*1.5, d);
  if (a < .01) discard;
  vec3 c = vK.z < .5 ? mix(vec3(.93, .30, .03), vec3(1., .64, .10), y) : vK.z < .82 ? mix(vec3(.60, .03, .15), vec3(.95, .24, .38), y) : mix(vec3(.90, .84, .62), vec3(1., .97, .92), y);
  c *= vK.x*(.80 + .20*sin(vP.x*16. + vK.w*9.)*.5 + .12*(1. - abs(vP.x)));
  a *= vK.y;
  o = vec4(c*a, a);
}`;
