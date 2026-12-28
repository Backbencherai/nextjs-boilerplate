import { Color, FloatType, GLSL3, Group, Matrix4, Mesh, RawShaderMaterial, Vector3, Vector4, type BufferGeometry, type Texture, type WebGLRenderer } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { data, merge, tex } from "../engine/tex";
import { U } from "../sky/mood";
import { TURF } from "../story/grass";
import { shapes, type Piece, type Shapes } from "./load";
import { Cushions, isCushion } from "./cushions";
import { Garlands, isFlower } from "./garlands";
import { Roots } from "./roots";

/* The palace. Its light was painted beforehand, once for the whole sky, once for each sun and once for the lamps; here
   they are mixed. Every piece knows its own way to its place, so the palace can build itself. */
const lin = (hex: string) => { const c = new Color(); c.set(hex); return [c.r, c.g, c.b] as const; };
/** how a material answers to light: 0 like plaster, 1 like metal, .3 like paint that shines, 2 a coloured pane, 3 a lamp, 4 a leaf */
const KIND: Record<string, number> = { brass: 1, lamp: 3, door: .3, doorlight: .3, wood: .22, post: .3, cup: .35, dome: .12, trim: .08, stone: .1, leather: .25, leatherdark: .25, pinkshoe: .3, tea: .4, g_blue: 2, g_clear: 2, g_green: 2, g_pink: 2, g_red: 2, g_yellow: 2, leaf: 4, leaf2: 4, leaf3: 4, blade: 4, blade2: 4, magenta: 4, magenta2: 4, magenta3: 4, marigold: 4.1, saffron: 4.1, rock: .02, rock2: .02, rock3: .02, soil: .01, grass: .035, rope: .045 };
const PARTS = 6, W = 256;

const VERT = (soft: boolean) => `${HEAD}
in vec4 aP,aN;${soft ? "in vec4 aL,aK;" : "in vec2 aL;"}
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uLo,uSpan,uShift;uniform mat4 uPart[${PARTS}];uniform sampler2D uPiece;uniform vec4 uPaint[48];uniform float uBuild,uTime,uGrow;uniform vec3 cameraPosition;
out vec3 vN,vW,vV;flat out vec4 vC;${soft ? "out vec4 vL;out float vK;" : "out vec2 vL;"}out float vA;
vec3 turn(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){
  vec3 p=uLo+aP.xyz/65535.*uSpan,n=normalize(aN.xyz);int g=int(aP.w+.5);ivec2 at=ivec2(g%${W},(g/${W})*3);
  vec4 a=texelFetch(uPiece,at,0),b=texelFetch(uPiece,at+ivec2(0,1),0),c=texelFetch(uPiece,at+ivec2(0,2),0);vA=1.;
  // a: middle and moving part; b: when, how long, how it comes, chance; c: from where, how much it turns
  if(uBuild<b.x+b.y){
    float t=sat((uBuild-b.x)/b.y),i=1.-t,e=1.-i*i*i*(1.+(b.z>.5?-1.1*t*1.:0.)),k=b.z>.5?1.:smoothstep(0.,.35,t);if(t<=0.)k=0.;
    vec3 q=p-a.xyz;float over=b.z>1.5?1.+.12*sin(t*PI)*i:1.;vec3 ax=normalize(vec3(b.w-.5,.6,.5-fract(b.w*7.)));
    if(b.z>.5){float s=b.z>1.5?smoothstep(0.,1.,t)*over:e;q.y=b.z>1.5?q.y*s+(a.y-c.y)*0.:q.y;q*=b.z>1.5?vec3(s,1.,s):vec3(1.);if(b.z<1.5){q*=mix(.0,1.,min(1.,t*3.));}}
    else q=turn(q,ax,c.w*i*i)*k;
    n=b.z>.5?n:turn(n,ax,c.w*i*i);p=a.xyz+q+(b.z>1.5?vec3(0.,(c.y)*(1.-smoothstep(0.,1.,t)),0.):c.xyz*pow(i,2.6)+vec3(0.,1.,0.)*sin(t*PI)*.18*i*(b.z>.5?0.:1.));
  }
  ${soft ? "vec3 w0=p;float leaf=uPaint[int(aN.w+128.5)-128].a;if(leaf>3.5&&leaf<4.05){float s=uTime*1.7+w0.x*1.9+w0.y*1.3+w0.z*2.3;p+=vec3(sin(s),sin(s*1.31+1.)*.5,cos(s*.87))*.010;}" : ""}
  mat4 m=uPart[int(a.w+.5)];vec4 w=m*vec4(p,1.);w.xyz+=uShift;vW=w.xyz;vN=mat3(m)*n;vV=cameraPosition-w.xyz;vC=uPaint[int(aN.w+.5)];vL=aL;${soft ? "vK=aK.x;" : ""}
  gl_Position=projectionMatrix*(viewMatrix*w);
}`;
const FRAG = (soft: boolean) => `${HEAD}${FILM}${LIGHT}${TURF}
in vec3 vN,vW,vV;flat in vec4 vC;${soft ? "in vec4 vL;in float vK;" : "in vec2 vL;"}in float vA;out vec4 o;
uniform sampler2D uL1,uL2,uGrain;uniform vec4 uTops;uniform float uTopLamp,uInside,uTime,uFoggy,uCut,uBuild;uniform vec3 uLow,uShift;uniform vec4 uNear; // a light that is held close (where, how strong)
uniform vec3 uHall,uLit; // the light behind the open door: how strong, and where the wall and the floor are; and the light of the balloons
vec4 three(vec3 p,vec3 w){return texture(uGrain,p.zy)*w.x+texture(uGrain,p.xz)*w.y+texture(uGrain,p.xy)*w.z;}
void main(){
  vec3 N=normalize(vN),V=normalize(vV);if(!gl_FrontFacing&&vC.a>3.5)N=-N;
  ${soft ? "vec4 L=vL;float K=vK;" : "vec4 L=texture(uL1,vL);float K=texture(uL2,vL).r;"}
  L*=L*uTops;K*=K*uTopLamp;
  // as long as it has no roof the sky falls into every room, and onto every piece that is still on its way
  if(uBuild<7.7){float open=1.-smoothstep(5.4,7.7,uBuild);L.x=max(L.x,open*(.40+.26*N.y+.10*N.z));L.w=max(L.w,open*.26*sat(dot(N,uSunDir)));}
  vec3 q=vW-uShift;float kind=vC.a;vec3 base=vC.rgb;
  // plaster and stone are never one single colour
  vec3 w=abs(N);vec2 g=w.y>.6?q.xz:w.x>w.z?q.zy:q.xy;vec2 gr=texture(uGrain,g*.37).rg,g2=texture(uGrain,g*2.9+.37).rg;float near=smoothstep(26.,5.,length(vV));
  ${soft ? "if(kind<.05&&kind>.015){float f=(gr.x-.5)*.9+(g2.y-.5)*.8;base*=1.+f;base=mix(base,base*vec3(1.10,.96,.84),gr.y);}" : "if(kind<.35){base*=1.+(gr.x-.5)*.16+(g2.x-.5)*.10*near;base*=mix(vec3(1.),vec3(1.02,.975,.93),(gr.y-.35)*.9*step(kind,.15));}"}
  if(kind>.005&&kind<.03){
    vec3 t=w*w;t*=t;t/=t.x+t.y+t.z;vec4 a=three(q*vec3(.42,1.2,.42),t),b=three(q*vec3(1.5,3.2,1.5)+.31,t),d=three(q*6.7+.77,t);
    float seam=1.-smoothstep(0.,.075,abs(b.r-.5)+abs(a.g-.5)*.22),h=a.r*.52+b.g*.30+d.r*.11-seam*.20;
    vec3 sx=dFdx(vW),sy=dFdy(vW),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 M=normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.15);
    L.x*=clamp(1.+.85*(M.y-N.y)+.55*dot(M-N,uSunDir),.4,1.7)*mix(.42,1.16,smoothstep(.12,.62,h));L.yzw*=clamp(1.+1.6*dot(M-N,uSunDir),.15,2.2);K*=clamp(1.+(M.y-N.y),.4,1.7);
    base*=(.74+.52*a.b)*(.80+.40*d.g)*(1.-.45*seam);base=mix(base,base*vec3(1.30,1.04,.72),smoothstep(.45,.85,b.b)*.6);base=mix(base,vec3(dot(base,vec3(.3,.5,.2)))*vec3(.98,1.,1.04),smoothstep(.5,.9,a.g)*.55);
    base=mix(base,vec3(.115,.150,.045)*(.6+.8*d.r),smoothstep(-1.5,-.15,q.y)*smoothstep(.52,.70,b.g+.25*N.y)*.75); // moss, where the grass is near
  }
  // close up: a rope is twisted, and a marigold has a hundred petals
  if(kind>.042&&kind<.048)base*=mix(1.,.50+.80*pow(.5+.5*sin(q.y*150.+atan(N.z,N.x)*2.),.7),near)*(.86+.28*g2.x);
  if(kind>4.05){vec4 p=texture(uGrain,g*4.3);float f=.42+.95*smoothstep(.18,.80,p.r*.6+p.g*.4);base*=mix(1.,f,near)*vec3(1.,.90+.16*p.g,1.);}
  vec3 lit=L.x*(uSkyC+uFlash)+L.y*uDayC+L.z*uSetC+L.w*uRiseC+K*uLampC;
  if(uLit.x>.001)lit+=vec3(1.,.24,.34)*uLit.x*(.34+.42*uLit.z)*sat(.30+.70*N.y)*smoothstep(1.,14.,q.y)*L.x;
  if(kind>.03&&kind<.04)base=turf(uGrain,q.xz)*1.05;
  ${soft ? "" : "if(uHall.x>.001){float z=uHall.y-q.z;lit+=vec3(3.1,2.15,1.20)*uHall.x*smoothstep(.215,.34,z)*step(z,2.)*step(abs(q.x),.95)*step(q.y,uHall.z+2.7)*step(uHall.z-.1,q.y)*(.55+.45*sat(dot(N,normalize(vec3(0.,uHall.z+1.2,uHall.y-1.5)-q))));}"}
  vec3 c=base*lit;
  if(kind>3.5){float back=pow(sat(dot(-V,uSunDir)),2.)*.8+.12;c+=base*vec3(1.05,1.1,.75)*uSunC*back*sat(L.x*.8)*.35;if(kind>4.05)c*=1.10;}
  else if(kind>2.5){c=base*(lit*.6)+vec3(1.,.66,.30)*(uLampC.r*3.4+uInside*.4);}
  else if(kind>1.5){vec3 R=reflect(-V,N);float f=.05+.75*pow(1.-sat(dot(N,V)),4.);float deep=.55+.45*gr.x;c=base*lit*.30*deep+env(R)*f*sat(L.x*1.6)+base*vec3(1.35,.92,.55)*uInside*(1.0+.35*g2.y)*(.85+.4*sin(q.x*3.+q.y*2.));}
  else if(kind>.04){vec3 R=reflect(-V,N);float open=sat(L.x*1.35),fr=pow(1.-sat(dot(N,V)),5.),hot=pow(sat(dot(R,uSunDir)),kind>.9?90.:46.)*(L.y*1.2*step(.001,uDayC.r)+L.z*1.2*step(.001,uSetC.r)+L.w*1.2*step(.001,uRiseC.r));
    if(kind>.9){vec3 e=env(normalize(R+(vec3(g2.x,g2.y,gr.x)-.5)*.16));c=base*(e*(.35+.95*open)*1.25+lit*.30)+vec3(1.,.86,.55)*uSunC*hot*.9+base*uLampC*K*1.1;}
    else c+=env(R)*open*(.035+.6*fr)*kind*1.6+uSunC*hot*kind*.5;}
  if(uNear.w>.001){vec3 d=uNear.xyz-vW;float r=dot(d,d);c+=base*vec3(1.,.72,.42)*uNear.w*sat(.25+dot(N,d)/sqrt(r+.001))/(.6+r);}
  c=film(c);
  c=mix(c,uLow,uFoggy*smoothstep(0.,1.,sat(length(vV)/60.)));
  o=vec4(c,1.);
}`;

/** where a piece waits, when it starts, and how it comes. T: the whole time in seconds */
function plan(pieces: Piece[], T: number, side: number) {
  const a = new Float32Array(W * side * 4), rnd = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  pieces.forEach((p, i) => {
    const x = i % W, y = Math.floor(i / W) * 3, put = (r: number, v: number[]) => a.set(v, ((y + r) * W + x) * 4), r0 = rnd(i, 1), r1 = rnd(i, 2), r2 = rnd(i, 3), { mid } = p; const back = mid.z < -.6 ? .4 : 0;
    /* 0 it flies and turns; 1 it slides without turning (big walls); 2 it grows out of its foot */
    let kind = 0, at: number, dur = .95 + r0 * .5, from = [mid.x * .9 + (r0 - .5) * 3, 3.6 + r1 * 3.5, 2.5 + r2 * 4], spin = 2 + r1 * 3; const h = Math.max(0, mid.y);
    if (p.mat.startsWith("blade") || p.mat === "root" || isFlower(p) || isCushion(p)) { at = 1e6; dur = .01; } /* somebody else draws grass, roots, garlands and cushions */ else if (p.part === 5 || p.mat.startsWith("rock") || p.mat === "soil" || p.mat === "grass" || p.mat.startsWith("blade") || (p.mid.y < 0 && p.part === 0)) { at = -9; dur = .01; }     // the earth is already there
    else if (p.part === 4) { at = T * .96; dur = .7; kind = 2; }
    else if (p.soft) {
      const vine = p.mat.startsWith("magenta") || ((p.mat.startsWith("leaf") || p.mat === "bark") && mid.x < -1.5 && mid.y < 8), tree = mid.x > 2.1 && mid.y < 6 && (p.mat === "bark" || p.mat.startsWith("leaf"));
      at = vine ? T * (.60 + .30 * Math.min(1, h / 7)) : tree ? T * (.10 + .34 * Math.min(1, h / 5)) : p.mat === "marigold" || p.mat === "saffron" ? T * (.66 + .24 * Math.min(1, h / 7)) + r0 * .3 : T * (.7 + .2 * r0); dur = .5 + r1 * .4; kind = 2; from = [0, 0, 0]; }
    else if (p.part >= 1 && p.part <= 2) { at = T * .54 + (p.size > 1.5 ? 0 : .35 + r0 * .5); dur = .8; from = [0, .15, 2.4]; spin = 0; if (p.size > 1.5) kind = 1; }
    else {
      const f = Math.min(1, h / 9.6); at = T * (.02 + .80 * Math.pow(f, .82)) + r0 * .28 + back;
      if (p.size > 2.6 && p.mat === "wall") { kind = 1; from = [mid.x * .25, -1.2 - r0 * .6, mid.z * .9]; dur = 1.05; at -= .25; spin = 0; }
      if (p.mat.startsWith("g_") || p.mat === "wood") { at += T * .10; from = [mid.x * .5, .4, 3.5 * Math.sign(mid.z || 1)]; spin = 1.2; }
      if (p.mat === "dome" || (p.mat === "trim" && p.size > 1.5 && mid.y > 7)) { from = [0, 5.5, 0]; spin = 0; kind = 1; dur = 1.15; at += .25; }
      if (p.mat === "brass" && p.size < 1) { at += .5; from = [(r0 - .5) * 2, 2.6, 1.5]; }
    }
    put(0, [mid.x, kind === 2 ? p.low : mid.y, mid.z, p.part]); put(1, [at, dur, kind, r2]); put(2, [from[0], kind === 2 ? 0 : from[1], from[2], spin]);
  });
  return a;
}

/** where the swing hangs: at the edge of the island, looking at the sunset */
export const HANG = { x: 2.67, y: -1.58, z: -1.59, long: 3.3, turn: (-54 * Math.PI) / 180 };
/** nothing hangs between the eye and the swing, nor between the swing and the sky */
const inTheWay = (x: number, z: number) => { const dx = x - HANG.x, dz = z - HANG.z, c = Math.cos(HANG.turn), s = Math.sin(HANG.turn), along = dx * s + dz * c, side = dx * c - dz * s; return along > -4 && along < 4.6 && Math.abs(side) < 1.15 + .25 * Math.max(0, -along); };
export class Palace {
  readonly group = new Group(); readonly u; private parts: Matrix4[] = Array.from({ length: PARTS }, () => new Matrix4()); readonly hard: Mesh; readonly soft: Mesh; readonly roots: Roots; readonly garlands: Garlands; readonly cushions: Cushions; private geos: BufferGeometry[];
  /** seconds the palace needs to build itself */
  readonly T = 7.6;
  constructor(readonly s: Shapes, light: Texture, lamp: Texture, grain: Texture, flower: Texture) {
    for (const n of ["swing", "garland"]) s.at[n] = [HANG.x, HANG.y, HANG.z]; const rows = Math.ceil(s.pieces.length / W) * 3, t = s.top;
    this.u = { uPart: { value: this.parts }, uPiece: { value: data(plan(s.pieces, this.T, rows), W, rows, FloatType) }, uPaint: { value: Array.from({ length: 48 }, (_, i) => { const m = s.mats[i]; return m ? new Vector4(...lin(s.paint[m]), KIND[m] ?? 0) : new Vector4(); }) }, uBuild: { value: 99 }, uShift: { value: new Vector3() }, uL1: { value: light }, uL2: { value: lamp }, uGrain: { value: grain }, uTops: { value: new Vector4(t.sky, t.day, t.set, t.rise) }, uTopLamp: { value: t.lamp }, uFoggy: { value: 0 }, uNear: { value: new Vector4() }, uHall: { value: new Vector3(0, s.info.front, s.info.G0) }, uGrow: { value: 1 } };
    const mat = (soft: boolean, g: BufferGeometry) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT(soft), fragmentShader: FRAG(soft), uniforms: { ...U, ...this.u, uLo: { value: new Vector3(...g.userData.lo as [number, number, number]) }, uSpan: { value: new Vector3(...g.userData.span as [number, number, number]) } }, side: soft ? 2 : 0 });
    this.hard = new Mesh(s.hard, mat(false, s.hard)); this.soft = new Mesh(s.soft, mat(true, s.soft)); this.hard.frustumCulled = this.soft.frustumCulled = false; this.roots = new Roots(s, grain, inTheWay); this.garlands = new Garlands(s, flower, this.u, this.T); this.cushions = new Cushions(s, this.u, this.T); const more = [this.roots.mesh, this.garlands.mesh, this.cushions.mesh]; this.group.add(this.hard, this.soft, ...more); this.geos = [s.hard, s.soft, ...more.map((m) => m.geometry)]; this.pose(0, 0, 0); this.paint(coat);
  }
  /** door: 0 closed to 1 wide open; bell and swing in radians */
  pose(door: number, bell: number, swing: number, twist = 0) {
    const put = (name: string, rx: number, ry: number, rz: number, y = 0) => { const i = this.s.parts.indexOf(name), p = this.s.at[name]; if (i < 0 || !p) return; const m = this.parts[i]; m.makeRotationY(ry); if (rx || rz) m.multiply(R1.makeRotationX(rx)).multiply(R2.makeRotationZ(rz)); m.setPosition(p[0], p[1] + y, p[2]); };
    put("leafL", 0, door * 1.75, 0); put("leafR", 0, -door * 1.75, 0); put("bell", bell * .4, 0, bell); for (const n of ["swing", "garland"]) put(n, swing, HANG.turn + twist, 0);
  }
  part(name: string) { return this.parts[this.s.parts.indexOf(name)]; }
  /** its own colours, and on top of them the ones somebody has picked for their own person */
  repaint(p: Partial<Record<string, string>> = coat) { this.paint({ ...this.s.paint, ...p }); }
  paint(p: Partial<Record<string, string>>) { for (const [m, c] of Object.entries(p)) { const i = this.s.mats.indexOf(m); if (i >= 0 && c) { const [r, g, b] = lin(c); (this.u.uPaint.value[i] as Vector4).set(r, g, b, KIND[m] ?? 0); } } }
  static async load(gl: WebGLRenderer, grain: Texture) {
    const [s, flower, ...l] = await Promise.all([shapes("/art/palace.bin"), tex("/art/marigold.webp", { mips: true, sharp: 2 }), ...["sky", "day", "set", "rise", "lamp"].map((k) => tex(`/art/light-${k}.webp`))]) as [Shapes, Texture, ...Texture[]];
    return new Palace(s, merge(gl, l.slice(0, 4), 2048), merge(gl, l.slice(4), 1024), grain, flower);
  }
  dispose() { this.geos.forEach((g) => g.dispose()); }
}
const R1 = new Matrix4(), R2 = new Matrix4();
/** the colours this house wears instead of its own */
let coat: Partial<Record<string, string>> = {}; export const wear = (p: Partial<Record<string, string>>) => { coat = p; };
