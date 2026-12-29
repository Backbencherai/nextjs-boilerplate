import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Scene, Vector3, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { light as small } from "../engine/light";
import { random } from "../lib/random";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { tremble } from "../world/flame";
import { Lights, type Far } from "../world/lights";
import { Medal } from "../world/medal";
import { empty, FRAG, Pieces, VERT } from "../world/pieces";

/* A garba night, seen by the mirrors on the clothes: circles inside of circles, every one goes round the other way. All of it
   is embroidery: threads that lie next to each other, cords of gold, and mirrors that are held by stitches. In metres. */
export const RING = [
  { a: .336, b: .474, go: .30, waves: 8, high: .007, lift: .010, kind: 0, n: 30 }, { a: .486, b: .640, go: -.24, waves: 9, high: .010, lift: 0, kind: 1, n: 34 }, { a: .652, b: .765, go: .21, waves: 10, high: .011, lift: .012, kind: 2, n: 46 },
  { a: .777, b: 1.000, go: 0, waves: 8, high: .014, lift: 0, kind: 3, n: 20 }, { a: 1.012, b: 1.150, go: .16, waves: 12, high: .018, lift: .014, kind: 1, n: 62 }, { a: 1.162, b: 1.420, go: -.14, waves: 10, high: .024, lift: 0, kind: 3, n: 26 }, { a: 1.432, b: 1.600, go: .12, waves: 14, high: .030, lift: .016, kind: 0, n: 84 },
];
const M = RING.length, TAU = Math.PI * 2;
/** the two that dance along: in which circle, and where in it */ export const LANE = 3; const SEAT = [0, 5];
const DANCE = /* glsl */ `uniform vec4 uSpin[${M}];uniform float uBeat; // how far a circle has turned, how high it lies, how high its waves are, how many
void dance(inout vec3 p,inout vec3 X,inout vec3 Y,out vec3 N){int i=int(p.z+.5);vec4 s=uSpin[i];float r=length(p.xy),f=atan(p.y,p.x),g=f+s.x,w=s.w*f+uBeat*(1.+float(i)*.13);vec2 R=vec2(cos(g),sin(g)),T=vec2(-R.y,R.x);
  float k=.35+.65*r,z=s.z*k*sin(w),dt=s.z*k*s.w*cos(w)/r,dr=s.z*.65*sin(w),c=cos(s.x),q=sin(s.x);X.xy=vec2(c*X.x-q*X.y,q*X.x+c*X.y);Y.xy=vec2(c*Y.x-q*Y.y,q*Y.x+c*Y.y);N=normalize(vec3(-T*dt-R*dr,1.));X=normalize(X-N*dot(X,N));Y=cross(N,X);p=vec3(R*r,s.y+z);}
`;
const f1 = (v: number) => v.toFixed(4);
const CLOTH = /* glsl */ `${HEAD}${CANDLE}${FOCUS}
in vec3 vP,vN,vT;in vec2 vA;flat in int vI;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uGrain;
const vec4 RG[${M}]=vec4[${M}](${RING.map((r) => `vec4(${f1(r.a)},${f1(r.b)},${f1(r.n)},${f1(r.kind)})`).join(",")});
vec3 dye(int i){return i==0?vec3(.50,.010,.028):i==1?vec3(.80,.030,.20):i==2?vec3(.95,.36,.014):i==3?vec3(.98,.66,.060):i==4?vec3(.020,.30,.075):i==5?vec3(.010,.40,.42):i==6?vec3(.022,.026,.17):i==7?vec3(.84,.78,.66):vec3(.013,.010,.018);}
vec3 col;vec2 dir;float sh,up;
void put(float d,vec3 c,vec2 t){float e=max(fwidth(d),.0004),in_=smoothstep(e,-e,d);sh=mix(sh*(.42+.58*smoothstep(0.,.0075,d)),1.,in_);col=mix(col,c,in_);if(d<0.){dir=normalize(t);up=smoothstep(0.,.0040,-d);}}
float leaf(vec2 p,float l,float w){p=abs(p);float R=(l*l+w*w)/(2.*w);return length(vec2(p.x+R-w,p.y))-R;}
void main(){
  vec4 g=RG[vI];float mid=(g.x+g.y)*.5,W=g.y-g.x,turn_=vA.x/6.2831853,c=floor(turn_*g.z),P=6.2831853*mid/g.z;vec2 p=vec2((fract(turn_*g.z)-.5)*P,vA.y-mid);int kind=int(g.w+.5),m3=int(mod(c,3.)),m2=int(mod(c,2.));
  col=vI==0?dye(0):vI==1?dye(8):vI==2?dye(4)*.55:vI==3?dye(0)*.62+vec3(.05,.0,.03):vI==4?dye(2):vI==5?dye(6):dye(0);dir=vec2(1.,0.);sh=1.;up=0.;vec2 s=vec2(vA.x*mid,p.y);
  if(kind==0){ // petals that point outwards, and leaves between them
    vec2 q=vec2(abs(p.x)-P*.5,p.y+W*.12);put(leaf(q,W*.20,P*.17),dye(4),vec2(1.,.8*sign(q.x)));float d=leaf(p-vec2(0.,-.004),W*.33,P*.36);put(d,m2==0?dye(1):dye(3),vec2(1.,.55*sign(p.x)));put(leaf(p-vec2(0.,-.010),W*.19,P*.15),m2==0?dye(3):dye(1),vec2(0.,1.));}
  else if(kind==1){ // a row of tents
    float t=(p.y+W*.30)/(W*.60),h=abs(p.x)-(1.-t)*P*.47;float d=max(h*.8,max(-(p.y+W*.30),p.y-W*.30));put(d,m3==0?dye(3):m3==1?dye(1):dye(5),vec2(1.,0.));put(d+.0105,m3==0?dye(1):m3==1?dye(3):dye(7),vec2(.25,1.));vec2 q=vec2(abs(p.x)-P*.5,p.y-W*.12);float t2=(-q.y+W*.16)/(W*.42);put(max((abs(q.x)-(1.-t2)*P*.30)*.8,max(q.y-W*.18,-q.y-W*.18)),vI==4?dye(0):dye(4)*1.5,vec2(1.,0.));}
  else if(kind==2){ // diamonds in diamonds
    float d=(abs(p.x)/(P*.5)+abs(p.y)/(W*.33)-1.)*W*.24;put(d,m2==0?dye(1):dye(2),vec2(1.,sign(p.x*p.y)*-.7));put(d+.0085,m2==0?dye(3):dye(7),vec2(1.,sign(p.x*p.y)*.7));}
  else{ // flowers around a large mirror
    float R=length(p),f=atan(p.y,p.x),w=6.2831853/10.,a=(fract(f/w)-.5)*w,k=floor(f/w);vec2 q=vec2(sin(a),cos(a))*R;float u=W*.235;put(leaf(vec2(abs(p.x)-P*.5,abs(p.y)-W*.25),W*.13,W*.055),dye(4)*1.6,vec2(1.,.6));put(leaf(q-vec2(0.,u*1.02),W*.112,W*.062),mod(k,2.)<.5?(vI==3?dye(3):dye(1)):dye(2),vec2(cos(f),sin(f)));
    float b=6.2831853/30.,a2=(fract(f/b)-.5)*b;put(length(vec2(sin(a2),cos(a2))*R-vec2(0.,W*.375))-W*.013,dye(7),vec2(1.,0.));put(abs(R-W*.135)-W*.018,vI==3?dye(5)*1.4:dye(3),vec2(cos(f),sin(f)));}
  // both edges: a row of chain stitches and a cord of gold
  float e=W*.5-abs(p.y),L=.0125,x=(fract(s.x/L)-.5)*L;put(length(vec2(x,(e-.0138)*1.65))-.0053,vI==0||vI==2||vI==5?dye(7):dye(3),vec2(1.,.25));float cord=abs(e-.0042)-.0040;
  // threads: every one is a little round, a little different, and the light runs along it
  vec2 perp=vec2(-dir.y,dir.x);float wide_=up>0.?.00165:.00125,t=dot(s,perp)/wide_,id=floor(t),q=fract(t)-.5,fine=1.-smoothstep(.35,.9,fwidth(t));float tone=mix(1.,(.80+.40*hash(vec2(id,float(vI))))*(1.-.75*q*q*4.*.5),fine);
  vec3 N=normalize(vN),T=normalize(vT-N*dot(vT,N)),R=cross(N,T),v=normalize(vP-cameraPosition);T=-T;R=-R;vec3 n=normalize(N+(T*perp.x+R*perp.y)*q*1.5*fine),D=normalize(T*dir.x+R*dir.y);vec4 gr=texture(uGrain,s*2.3);
  vec3 dc=lit(vP,n,.28)+WARM*uRoom.w*burning();float sp=0.;for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-vP;float d=dot(l,l);l*=inversesqrt(d);float th=dot(D,normalize(l-v));sp+=uFire[i].w*pow(max(0.,1.-th*th),up>0.?46.:14.)*max(0.,dot(N,l))/(d+.12);}
  vec3 k=col*(.86+.28*gr.r)*tone*sh*(up>0.?.70+.30*up:.80);vec3 c3=k*dc*1.25+WARM*mix(col,vec3(1.),.30)*sp*(up>0.?.42:.05)*sh;
  if(cord<.0008){float a=clamp((e-.0042)/.0040,-1.,1.),tw=fract(s.x/.0072+a*.42)-.5;vec3 nc=normalize(N*(.35+sqrt(max(0.,1.-a*a)))+R*a*.8+T*tw*1.4);c3=mix(c3,metal(vP,v,nc,vec3(1.,.68,.29),.30,.8-1.2*tw*tw),smoothstep(.0008,-.0004,cord));}
  o=vec4(c3,blur(vZ));
}`;
/** the mirrors are not set in gold here: they are held by threads */
const SEWN = (() => {
  const swap = (s: string, a: string, b: string) => { if (s.split(a).length !== 2) throw new Error(`pieces: ${a}`); return s.replace(a, b); };
  let f = swap(FRAG, "rim=clamp(e*.24,.0012,.0046)", "rim=e*.40"); f = swap(f, "vec3 gold=d>-aa?metal(vP,v,nr,vec3(1.,.70,.31),.34,.75)*mix(.12,1.,smoothstep(rim*1.7,rim*.75,d)):vec3(0.);", "vec3 gold=d>-aa*2.?stitched(d/rim,v,N,nr,t):vec3(0.);"); f = swap(f, "vec3 tint=glassy(t);tint*=t==0?1.:1.25;", "vec3 tint=vec3(.95,.95,.90);"); f = swap(f, "void main(){", `vec3 stitched(float a,vec3 v,vec3 N,vec3 nr,int t){float f=atan(vQ.y,vQ.x),w=6.2831853/28.,k=f/w,q=fract(k)-.5,id=floor(k);vec3 X=vX*-sin(f)+vY*cos(f),D=vX*cos(f)+vY*sin(f);vec3 ink=t==0?vec3(.86,.80,.68):t==1?vec3(.85,.030,.20):t==2?vec3(.98,.62,.05):t==3?vec3(.02,.42,.40):vec3(.90,.18,.012);float fine=1.-smoothstep(.4,1.,fwidth(k)*.6);vec3 n=normalize(nr+X*q*1.7*fine);vec3 c=ink*(lit(vP,n,.25)+WARM*uRoom.w*burning())*1.2*(.78+.4*hash(vec2(id,vLuck.w*50.)))*(1.-1.6*q*q*fine);for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-vP;float d=dot(l,l);l*=inversesqrt(d);float th=dot(D*sqrt(max(0.,1.-sq(a*2.-1.)))-N*(a*2.-1.),normalize(l-v));c+=WARM*mix(ink,vec3(1.),.3)*uFire[i].w*pow(max(0.,1.-th*th),30.)*.4/(d+.12);}return c*mix(.25,1.,smoothstep(1.75,1.1,a))*mix(.45,1.,smoothstep(-.02,.25,a));}
void main(){`);
  let v = swap(VERT, "clamp(e*.24,.0012,.0046)*1.9", "e*.40*1.9"); v = swap(v, "/*move*/", "dance(at,X,Y,N);"); v = swap(v, "vec3 turn(vec4 q,vec3 v)", `${DANCE}vec3 turn(vec4 q,vec3 v)`); return { f, v };
})();

export class Garba implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [2.2, 2.6, 2.6, .035]; readonly medals: Medal[]; private lights: Lights; private readonly mirrors: Pieces;
  readonly u = { uSpin: { value: RING.map((r) => new Vector4(0, r.lift, r.high, r.waves)) }, uBeat: { value: 0 } }; /** the way the circles go with her finger, and the lane that carries the photos */ turn = 0; lane = 0;
  constructor(readonly eye: Eye, grain: Texture, probe: Record<string, IUniform>) {
    const light = eye.light as unknown as Record<string, IUniform>, rnd = random(17), set = empty(), p: number[] = [], a: number[] = [], ix: number[] = [], S = small ? 168 : 240;
    RING.forEach((r, i) => { const o = p.length / 3; for (let j = 0; j <= 4; j++) for (let k = 0; k <= S; k++) { const f = (k / S) * TAU, q = r.a + ((r.b - r.a) * j) / 4; p.push(Math.cos(f) * q, Math.sin(f) * q, i); a.push(f, q); if (j < 4 && k < S) { const b = o + j * (S + 1) + k, c = b + S + 1; ix.push(b, c, b + 1, b + 1, c, c + 1); } }
      const mid = (r.a + r.b) / 2, W = r.b - r.a, P = (TAU * mid) / r.n, sew = (c: number, u: number, v: number, w: number, tint: number, cut = 0, h = w) => { const q = mid + v, f = ((c + .5) / r.n) * TAU + u / mid, t = f - Math.PI / 2; set.at.push(Math.cos(f) * q, Math.sin(f) * q, i); set.turn.push(0, 0, Math.sin(t / 2), Math.cos(t / 2)); set.form.push(w, h, cut, tint); set.luck.push(rnd(), rnd(), rnd(), rnd()); };
      for (let c = 0; c < r.n; c++) {
        if (r.kind === 0) { sew(c, P / 2, W * .22, Math.min(.0125, P * .2), c % 2 ? 2 : 1); if (r.n < 40) sew(c, 0, -.012, .0062, 0, 1, .0105); }
        else if (r.kind === 1) { sew(c, 0, -W * .13, Math.min(.0118, P * .15), c % 3); sew(c, P / 2, W * .17, Math.min(.0085, P * .11), 3); sew(c, 0, W * .345, .0052, 4); }
        else if (r.kind === 2) { sew(c, 0, 0, .0125, c % 2 ? 1 : 2, 3, .0125); sew(c, P / 2, W * .20, .0062, 3); sew(c, P / 2, -W * .20, .0062, 3); }
        else { if (i !== LANE || !SEAT.includes(c)) { sew(c, 0, 0, W * .110, i === LANE ? 3 : 4); for (let k = 0; k < 10; k++) { const f = ((k + .5) / 10) * TAU; sew(c, Math.cos(f) * W * .305, Math.sin(f) * W * .305, W * .017, 0); } } sew(c, P / 2, 0, W * .062, 1); for (const s of [-1, 1]) sew(c, P / 2, s * W * .36, W * .030, 2); }
      } });
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(a), 2)); g.setIndex(ix);
    const cloth = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...light, ...this.u, uGrain: { value: grain } } as never, vertexShader: `${HEAD}${DANCE}in vec3 position;in vec2 uv;uniform mat4 projectionMatrix,viewMatrix;out vec3 vP,vN,vT;out vec2 vA;flat out int vI;out float vZ;void main(){vec3 p=position,f=normalize(vec3(position.xy,0.)),X=vec3(-f.y,f.x,0.),Y=f,N;vI=int(position.z+.5);dance(p,X,Y,N);vP=p;vN=N;vT=-X;vA=uv;vec4 q=viewMatrix*vec4(p,1.);vZ=-q.z;gl_Position=projectionMatrix*q;}`, fragmentShader: CLOTH, side: 2 })); cloth.frustumCulled = false; this.scene.add(cloth);
    this.mirrors = new Pieces(set, { ...light, ...probe, ...this.u } as Record<string, IUniform>, SEWN.f, SEWN.v); this.mirrors.u.uLook.value.set(.10, .24, 1.05, .25); this.scene.add(this.mirrors.mesh); this.medals = [0, 1, 2].map(() => { const m = new Medal(light); this.scene.add(m.mesh); return m; }); this.medals[0].u.uShow.value.z = 96;
    // the square around them: strings of lamps from one pole to the next
    const far: Far[] = [], INK: [number, number, number][] = [[1, .56, .20], [1, .50, .16], [1, .20, .30], [.25, 1, .45], [1, .66, .28], [.35, .55, 1]]; for (let s = 0; s < 6; s++) for (let k = 0; k < 26; k++) { const x = (k / 25 - .5) * 6.4 + rnd() * .06, sag = (((k * 5) % 26) / 25 - .5) ** 2, y = 2.3 + s * .55; far.push({ x, y, z: .55 + s * .22 - .30 * (1 - 4 * Math.min(.25, sag)) + .1 * Math.sin(k * 1.7 + s), ink: INK[Math.floor(rnd() * INK.length)].map((v) => v * (26 + rnd() * 26)) as [number, number, number], size: .011 }); }
    this.lights = new Lights(far, light.uFocus); this.scene.add(this.lights.mesh);
  }
  /** where a place in a circle is now */
  place(i: number, f: number, r: number, to = new Vector3()) { const s = this.u.uSpin.value[i], g = f + s.x; return to.set(Math.cos(g) * r, Math.sin(g) * r, s.y + s.z * (.35 + .65 * r) * Math.sin(s.w * f + this.u.uBeat.value * (1 + i * .13))); }
  /** how far the lane has to turn so that a seat is at the bottom */ static seat(k: number) { return -Math.PI / 2 - ((SEAT[k] + .5) / RING[LANE].n) * TAU; }
  tick(t: number, _dt: number, l: Look) {
    this.u.uBeat.value = t * 1.9; RING.forEach((r, i) => { this.u.uSpin.value[i].x = i === LANE ? this.lane : r.go * (t * .55 + this.turn) + i; }); const f = this.eye.light.uFire.value, r = RING[LANE];
    // three of the dancers carry a light
    for (let k = 1; k < 4; k++) { const g = (t * .5 + this.turn * .8) * (k % 2 ? 1 : -1) * .5 + k * 2.1, q = [0, .56, .95, 1.32][k]; f[k].set(Math.cos(g) * q, Math.sin(g) * q, .17, .085 * tremble(t, k * 3) * Math.min(1, l.light * 6)); }
    [1, 2].forEach((k) => { const q = this.place(LANE, ((SEAT[k - 1] + .5) / r.n) * TAU, (r.a + r.b) / 2); this.medals[k].at(q.x, q.y, q.z + .016, .088); this.medals[k].mesh.rotation.set(.05 * Math.sin(t * 1.9 + k), .07 * Math.cos(t * 1.6 + k), .02 * Math.sin(t)); }); this.medals[0].at(0, 0, .022, .292); this.medals[0].mesh.rotation.set(.012 * Math.sin(t * .9), .014 * Math.cos(t * .7), 0); this.lights.tick(t, Math.min(1, l.light * 8));
  }
}
