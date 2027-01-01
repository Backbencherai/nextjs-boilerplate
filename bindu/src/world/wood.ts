import { DoubleSide, FrontSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, RawShaderMaterial, Vector3, type BufferGeometry, type IUniform } from "three";
import { FOCUS, HEAD } from "../engine/glsl";
import { DARKER, SUN } from "./sun";

/* Lacquered wood, the way it is made for toys: a stick of coloured lac is pressed against the turning piece and melts onto it. So the
   colour lies in fine rings, it shines like glass, and where nobody put any lac one sees the pale wood.
   Nothing in this world is red. Only the dot is. */
export type Uniforms = Record<string, IUniform>;
const c = (hex: string) => { const n = parseInt(hex, 16), f = (v: number) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return new Vector3(f(n >> 16), f((n >> 8) & 255), f(n & 255)); };
/** the colours of the lac sticks */
export const LAC = { turmeric: 0, orange: 1, leaf: 2, mint: 3, indigo: 4, sky: 5, pink: 6, plum: 7, cream: 8, coffee: 9, teal: 10, lemon: 11, wood: 12, black: 13, lilac: 14, olive: 15 } as const;
export type Lac = (typeof LAC)[keyof typeof LAC];
const SHOP = ["F0A60C", "E8701A", "1F7F45", "8CCBA4", "22408F", "6FB4DC", "F08FA6", "6C2C5E", "F4E9D2", "59301F", "0F8480", "F6D44A", "D9B37C", "1E1A1C", "B09AD6", "8C8F2E", "D9A441"];
/** the same toys, painted from another box. None of them has any red in it, either */
export const PAINTS: { name: string; sticks: string[] }[] = [
  { name: "Toy shop", sticks: SHOP },
  { name: "Kulfi", sticks: ["F5BE62", "F29B78", "7DB57E", "BCE0C0", "7585C6", "A4D2EA", "F6B3C4", "A8739A", "FBF2E0", "85593F", "62B3A9", "FAE38E", "DDBB88", "34292D", "C9B5E6", "B4B676", "DDB45A"] },
  { name: "Monsoon", sticks: ["E3B23A", "B9875A", "17604A", "8CC7B2", "1A2E63", "78A6C8", "BF93B6", "46295A", "ECE8DB", "3B2A2A", "0B6474", "E7D67E", "C9A577", "17171B", "9A90CC", "66783F", "C99B45"] },
  { name: "Indigo", sticks: ["D69527", "C7773A", "3D6A50", "C2D2BD", "1B387A", "88ABCF", "E4BD9F", "302D5C", "F6EFDE", "5A3922", "2A6B7D", "EAC871", "D6B280", "191A22", "98A2D0", "8A7F42", "CF9B3E"] },
];
export const STICKS = SHOP.map(c);
export const lac = (n: number) => STICKS[n];
/** the box everything is painted from now */
export let box = 0;
/** everything that stands on the table changes its colour */
export function repaint(n: number) { box = PAINTS[n] ? n : 0; PAINTS[box].sticks.forEach((q, i) => STICKS[i].copy(c(q))); }

/** where a piece stands, and how it comes there */
export type Piece = { x: number; z: number; y?: number; turn?: number; s?: number; /** its three colours */ c?: [number, number?, number?]; /** when it lands, in seconds */ at?: number; /** from where it comes (x, z), and how high it hops */ from?: [number, number]; hop?: number };

/** how every piece moves. Shared by the picture itself and by its shadow */
const MOVE = /* glsl */ `
in vec3 position,normal;in vec3 work;in vec4 iAt,iHow,iFrom; // where and turned how; size, colours, luck, when; from where, how high, how long
uniform float uT;
uniform mat4 uAll;
uniform vec4 uBob; // everything nods a little: how much, how fast, from where (x, z)
mat3 spin(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(a.x*a.x*k+c,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,a.y*a.y*k+c,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,a.z*a.z*k+c);}
/** 0: not there yet. Otherwise where this dot of the piece is now */
float place(out vec3 w,out vec3 n){
  float s=iHow.x,luck=iHow.z,t=uT-iHow.w,long_=iFrom.w;vec3 p=position*s;n=normal;float a=iAt.w,y=0.;vec2 q=iAt.xz;
  if(t<-long_){w=vec3(0.,-90.,0.);return 0.;}
  if(t<0.){ // on its way: in hops, and every hop is a bit lower than the one before
    float k=1.+t/long_,hops=1.+floor(luck*2.99),f=k*hops,i=floor(f),u=f-i,high=iFrom.z*(1.-.55*(i/hops));q=mix(iFrom.xy,iAt.xz,k);y=high*4.*u*(1.-u)*(i<.5?1.:.55);
    vec2 d=iAt.xz-iFrom.xy;d/=max(length(d),.001);float lean=(1.-k)*(luck<.5?1.:-1.)*(.35+luck)*1.2+sin(u*PI)*.16;mat3 m=spin(vec3(d.y,0.,-d.x),lean);p=m*p;n=m*n;a+=(1.-k)*(luck-.5)*9.;
  }else if(t<.7){ // it lands, gives way for a moment, and wobbles until it stands still
    float d=exp(-t*9.);float sq=d*cos(t*34.)*.16;p.y*=1.-sq;p.xz*=1.+sq*.5;float w_=d*sin(t*26.)*.10;mat3 m=spin(normalize(vec3(luck-.5,0.,.5-fract(luck*7.))+.001),w_);p=m*p;n=m*n;
  }
  if(uBob.x>0.){float b=sin(uT*uBob.y-length(iAt.xz-uBob.zw)*.16);y+=uBob.x*max(b,0.)*(1.+luck*.5);}
  float ca=cos(a),sa=sin(a);p=vec3(p.x*ca+p.z*sa,p.y,-p.x*sa+p.z*ca);n=vec3(n.x*ca+n.z*sa,n.y,-n.x*sa+n.z*ca);w=(uAll*vec4(q.x+p.x,iAt.y+y+p.y,q.y+p.z,1.)).xyz;n=mat3(uAll)*n;return 1.;}
`;
const VERT = `${HEAD}${MOVE}uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN,vP;out vec3 vK;flat out float vTone;flat out vec3 vC;flat out vec2 vL;void main(){vTone=work.x;vec3 n,w;if(place(w,n)<.5){gl_Position=vec4(2.,2.,2.,1.);return;}vW=w;vN=n;vP=position*iHow.x;vK=work;float k=iHow.y;vC=vec3(mod(k,16.),mod(floor(k/16.),16.),floor(k/256.));vL=vec2(iHow.z,iHow.x);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
/** the same dot, seen from the sun: how high it is, for soft edges later */
const CAST = `${HEAD}${MOVE}uniform mat4 viewMatrix,projectionMatrix;out float vH;void main(){vec3 n,w;if(place(w,n)<.5){gl_Position=vec4(2.,2.,2.,1.);return;}vH=w.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const CASTED = `${HEAD}uniform vec4 uShadeK;in float vH;out vec4 o;void main(){if(vH<uShadeK.w-.02)discard;o=vec4(max(vH-uShadeK.w,0.),1.,0.,1.);}`;

/** what light does on lacquer. Everybody who paints something lacquered uses this */
export const LACQUER = /* glsl */ `
uniform sampler2D uGrain;
#ifdef SEES
uniform samplerCube uCube;uniform float uCubeOn;
#endif
/** n: the surface, v: to the eye, base: its colour, gloss: 0 bare wood to 1 fresh lac, sh: how much sun arrives, close: how hidden the spot is */
vec3 lacquer(vec3 w,vec3 n,vec3 v,vec3 base,float gloss,float rings,float sh,vec3 close,float size){
  float nv=dot(n,v);if(nv<.04){n=normalize(n+v*(.04-nv));nv=.04;}float nl=dot(n,uSun);vec3 S=uSunC*sh;
  // the paper below sends light back up, where the sun reaches it
  float up=.5-.5*n.y;vec3 g=vec3(w.x+n.x*size*.9,uShadeK.w,w.z+n.z*size*.9);float lit=1.-veiled(g,clamp(log2(size*uShadeK.y*.8),0.,6.));vec3 back=uFloor*(uSunC*uSun.y*lit*.72+soft(vec3(0.,1.,0.))*.8)*up*up*1.5;
  vec3 shine,more=lamps(w,n,v,gloss,shine);vec3 c=base*(S*max(nl,0.)+(soft(n)+back+more)*close);
  // a little light goes into the lac and comes out next to where it went in
  c+=base*base*uSunC*sh*.10*sat(.45+nl)*(1.-max(nl,0.));
  // the clear coat: the window, the walls, and the floor with everything that lies on it
  float F=.04+mix(.22,.55,gloss)*pow(1.-nv,5.);vec3 r=reflect(-v,n);float rough=mix(3.4,.55,gloss)+rings;vec3 seen;
  float d=max(-r.y,.02);vec3 hit=w+r*min((w.y-uShadeK.w)/d,60.);vec3 low=floorAt(hit,rough+2.2);vec3 high=room(vec3(r.x,max(r.y,0.),r.z),rough);seen=mix(high,low,smoothstep(.20,-.20,r.y));
  #ifdef SEES
  vec4 toys=textureLod(uCube,r,rough*.8);seen=mix(seen,toys.rgb/max(toys.a,.01),sat(toys.a)*uCubeOn);
  #endif

  c+=seen*F*mix(.35,1.,gloss)*mix(vec3(1.),close,.75);
  // the sun itself
  vec3 h=normalize(v+uSun);float nh=max(dot(n,h),0.),a=mix(.30,.055,gloss),a2=a*a,q=nh*nh*(a2-1.)+1.;float D=a2/(PI*q*q);c+=S*max(nl,0.)*min(D,70.)*F*mix(.2,.42,gloss);
  c+=shine*F*1.6;
  return c;}
/** the wood under it, and where nobody put any lac. p: a spot of the piece, how: turned or sawn */
vec3 bare(vec3 p,float how,float luck){/* close to white, a little yellow: ivory wood */vec2 q=how<.5?vec2(atan(p.z,p.x)*.55+luck*3.,p.y*.05):vec2(p.y*.55+p.z*.35+luck*3.,p.x*.05);float a=textureLod(uGrain,q,1.).r,b=textureLod(uGrain,q*vec2(4.3,1.7)+.3,1.).g;return vec3(.80,.60,.37)*(.80+.26*a+.16*b)*mix(vec3(1.),vec3(.86,.70,.52),sq(1.-a)*.55);}
`;
export const FRAG = `${HEAD}${SUN}${FOCUS}${LACQUER}uniform vec3 uPal[17],cameraPosition,uGlow,uLamp;in vec3 vW,vN,vP,vK;flat in float vTone;flat in vec3 vC;flat in vec2 vL;out vec4 o;
void main(){
  vec3 v=cameraPosition-vW;float z=length(v);v/=z;vec3 n=normalize(vN);float tone=floor(vTone+.5),how=vK.y,s=vK.z*vL.y;
  float raw=tone>2.5&&tone<3.5?1.:0.;int id=tone>9.5?int(tone-9.5):tone<.5?int(vC.x+.5):tone<1.5?int(vC.y+.5):tone<2.5?int(vC.z+.5):tone<4.5?8:tone<5.5?13:16;if(id==12)raw=1.;bool lamp=tone>7.5&&tone<8.5;
  // the rings of the lathe: a tremble of the surface along the piece, only where one is close enough to see it
  float fine=exp(-z*.022);vec3 tx=dFdx(vW),ty=dFdy(vW);float ring=0.;
  if(how<.5){float fw=fwidth(s)*230.;fine*=1.-smoothstep(1.,5.,fw);float h0=textureLod(uGrain,vec2(s*.9+vL.x,vL.x*7.),log2(max(fw,1.))).b;float ds=dFdx(s),dt=dFdy(s);vec3 g=(ds*tx/max(dot(tx,tx),1e-9)+dt*ty/max(dot(ty,ty),1e-9));float gz=length(g);if(gz>1e-4){vec3 t=g/gz;t-=n*dot(n,t);n=normalize(n+t*(h0-.5)*.11*fine*(1.-raw*.3));}ring=h0;}
  vec3 wood=bare(vP,how,vL.x);float streak=textureLod(uGrain,vec2(s*.21+vL.x*3.,vL.x),0.).r,soil=texture(uGrain,vW.xz*.11+vW.y*.07+vL.x).a;
  vec3 base=mix(uPal[id]*(.88+.20*streak+.07*(ring-.5)),wood,raw);base=mix(base,base*wood*1.9,(1.-raw)*.16);base*=.96+.07*soil;
  float size=max(.5,vL.y*1.3),foot=sat((vW.y-uShadeK.w)/(size*1.1));vec3 close=mix(min(near(vW.xz+n.xz*size*.5,1.5)*1.25,1.),vec3(1.),smoothstep(0.,1.,foot))*mix(1.,.62,sat(-n.y)*(1.-foot));
  close*=byDot(vW,n);float sh=dot(n,uSun)>-.05?sunOn(vW,n)*leaves(vW):0.;
  vec3 c=lacquer(vW,n,v,base,mix(.94,.14,raw),.25*(1.-fine),sh,close,size)+base*uGlow;if(lamp)c=uLamp*(.55+.45*max(dot(n,v),0.));
  o=vec4(distant(c,v,z),blur(z));}`;

/** what stands on the floor makes it darker all around its feet, and gives it a little of its own colour */
const FEET = `${HEAD}${MOVE}uniform vec4 uNearM,uFoot,uShadeK;uniform vec3 uPal[17];out vec3 vQ;flat out vec4 vF;flat out vec3 vC;void main(){vec3 n,w;float s=iHow.x,t=uT-iHow.w,y=iAt.y;vec2 q=iAt.xz;float on=1.;if(t<-iFrom.w)on=0.;else if(t<0.){float k=1.+t/iFrom.w,hops=1.+floor(iHow.z*2.99),f=k*hops,i=floor(f),u=f-i;q=mix(iFrom.xy,iAt.xz,k);y+=iFrom.z*(1.-.55*(i/hops))*4.*u*(1.-u)*(i<.5?1.:.55);}
  float R=uFoot.x*s,H=uFoot.y*s,far=R+H*1.5+1.;vec2 c=position.xy*far;vQ=vec3(c,0.);vF=vec4(R,H,max(0.,y-uShadeK.w),on);vC=uPal[int(mod(iHow.y,16.)+.5)];vec4 at=uAll*vec4(q.x,0.,q.y,1.);vF.z=max(0.,y+at.y-uShadeK.w);vec2 p=(at.xz+c-uNearM.xy)/uNearM.z;gl_Position=on>.5?vec4(p,0.,1.):vec4(2.,2.,2.,1.);}`;
/** a round thing hides so much of the room from the floor: three balls on top of each other are close enough to everything that stands */
export const HIDES = /* glsl */ `float hides(float d,float r,float h){float q=d*d+h*h;return r*r*h/(q*sqrt(q));}
vec3 feet(float d,float R,float H,float y,vec3 c){float b=min(R,H*.5),k=hides(d,R*.96,b*.9+y);if(H>R*1.6){k+=hides(d,R*.85,H*.55+y)*.8+hides(d,R*.6,H*.85+y)*.7;}k+=exp(-max(d-R,0.)*6.)*.22*exp(-y*3.);k=min(k,.94);float edge=1.-smoothstep(.72,1.,d/(R+H*1.5+1.));return 1.-k*edge*(1.-c*.42);}`;
const FOOT = `${HEAD}${HIDES}in vec3 vQ;flat in vec4 vF;flat in vec3 vC;out vec4 o;void main(){o=vec4(feet(length(vQ.xy),vF.x,vF.y,vF.z,vC),1.);}`;

const quad = new PlaneGeometry(2, 2);
/** many of the same kind */
export class Lot {
  readonly mesh: Mesh; readonly cast: Mesh; readonly feet: Mesh; private at: InstancedBufferAttribute; private how: InstancedBufferAttribute; private from: InstancedBufferAttribute; readonly count: number; readonly clock: IUniform<number>;
  constructor(shape: BufferGeometry, readonly list: Piece[], shared: Uniforms, o: { /** radius and height of it, for the floor */ foot: [number, number]; clock?: IUniform<number>; bob?: IUniform; both?: boolean; all?: IUniform } ) {
    const n = (this.count = list.length), A = new Float32Array(n * 4), H = new Float32Array(n * 4), F = new Float32Array(n * 4); this.clock = o.clock ?? { value: 1e3 };
    list.forEach((p, i) => { const s = p.s ?? 1, l = (Math.sin((p.x + 3.1) * 12.9898 + (p.z + 7.7) * 78.233 + i) * 43758.5453) % 1, luck = l < 0 ? l + 1 : l, [a, b = a, d = a] = p.c ?? [12]; A.set([p.x, p.y ?? 0, p.z, p.turn ?? 0], i * 4); H.set([s, a + b * 16 + d * 256, luck, p.at ?? -1e3], i * 4); const f = p.from ?? [p.x, p.z]; F.set([f[0], f[1], p.hop ?? 6, .55 + luck * .25], i * 4); });
    this.at = new InstancedBufferAttribute(A, 4); this.how = new InstancedBufferAttribute(H, 4); this.from = new InstancedBufferAttribute(F, 4);
    const geo = (g: BufferGeometry) => { const q = new InstancedBufferGeometry(); q.index = g.index; for (const [k, v] of Object.entries(g.attributes)) if (k !== "uv") q.setAttribute(k, v); if (!g.attributes.work) q.setAttribute("work", g.attributes.normal); q.setAttribute("iAt", this.at); q.setAttribute("iHow", this.how); q.setAttribute("iFrom", this.from); q.instanceCount = n; return q; };
    const uniforms = { ...shared, uPal: { value: STICKS }, uT: this.clock, uBob: o.bob ?? { value: [0, 0, 0, 0] }, ...(o.all ? { uAll: o.all } : {}), uFoot: { value: [o.foot[0], o.foot[1], 0, 0] } }, one = (vertexShader: string, fragmentShader: string, more = {}) => new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader, fragmentShader, side: o.both ? DoubleSide : FrontSide, ...more }), g = geo(shape);
    this.mesh = new Mesh(g, one(VERT, FRAG)); this.cast = new Mesh(g, one(CAST, CASTED, { side: DoubleSide })); this.feet = new Mesh(geo(quad), one(FEET, FOOT, { ...DARKER, side: DoubleSide })); for (const m of [this.mesh, this.cast, this.feet]) { m.frustumCulled = false; m.visible = false; }
  }
  show(on: boolean) { for (const m of [this.mesh, this.cast, this.feet]) m.visible = on; }
  free() { for (const m of [this.mesh, this.cast, this.feet]) { m.removeFromParent(); m.geometry.dispose(); (m.material as RawShaderMaterial).dispose(); } }
  /** something about one of them has changed */
  set(i: number, p: Partial<Piece>) { const a = this.at.array as Float32Array, h = this.how.array as Float32Array, f = this.from.array as Float32Array; if (p.x !== undefined) a[i * 4] = p.x; if (p.y !== undefined) a[i * 4 + 1] = p.y; if (p.z !== undefined) a[i * 4 + 2] = p.z; if (p.turn !== undefined) a[i * 4 + 3] = p.turn; if (p.s !== undefined) h[i * 4] = p.s; if (p.at !== undefined) h[i * 4 + 3] = p.at; if (p.c) h[i * 4 + 1] = p.c[0] + (p.c[1] ?? p.c[0]) * 16 + (p.c[2] ?? p.c[0]) * 256; if (p.from) { f[i * 4] = p.from[0]; f[i * 4 + 1] = p.from[1]; } if (p.hop !== undefined) f[i * 4 + 2] = p.hop; this.at.needsUpdate = this.how.needsUpdate = this.from.needsUpdate = true; }
}
