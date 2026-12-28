import { BufferAttribute, BufferGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, PerspectiveCamera, RawShaderMaterial, RGBAFormat, Scene, UnsignedByteType, Sphere, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { mixed, pick, rgb, type Mix } from "./colours";
import { COUNT, pack, random, type Packed } from "./pack";
import { balloon } from "./shape";
import type { Ray } from "../story/finger";
import Packer from "./worker?worker&inline";

/** packs them in the background; a browser without helpers does it right here */
export const packed = (n = COUNT, seed = 22000) => new Promise<Packed>((yes) => { const here = () => setTimeout(() => yes(pack(n, seed)), 30); try { const w = new Packer(); w.onmessage = (e: MessageEvent<Packed>) => { yes(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage({ n, seed }); } catch { here(); } });

/* A real balloon is photographed from sixteen sides, once, when the page opens. Far away every balloon is one of those
   photographs, turned the right way; light, colour and shine are worked out for each one while it is drawn. */
const CELL = 128, VIEWS = 16;
export function photograph(gl: WebGLRenderer) {
  const rt = new WebGLRenderTarget(CELL * 4, CELL * 4 * 1.25, { type: UnsignedByteType, format: RGBAFormat, samples: 4, depthBuffer: true, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }), g = balloon(36, 40), s = new Scene(), c = new PerspectiveCamera(10, .8, 1, 60);
  const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `in vec3 position,normal;in vec2 uv;uniform mat4 projectionMatrix,modelViewMatrix;out vec3 n;out float k;void main(){n=mat3(modelViewMatrix)*normal;k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `precision highp float;in vec3 n;in float k;out vec4 o;void main(){vec3 q=normalize(n);o=vec4(q.xy*.5+.5,smoothstep(.30,.42,k),1.);}` }), q = new Mesh(g, m); s.add(q);
  const was = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.setClearColor(0x000000, 0); gl.clear();
  for (let i = 0; i < VIEWS; i++) { const a = ((i + .5) / VIEWS) * Math.PI, D = 18; c.position.set(0, Math.cos(a) * D, Math.sin(a) * D); c.up.set(0, Math.sin(a), -Math.cos(a)); c.lookAt(0, 0, 0); c.fov = (2 * Math.atan(1.62 / D) * 180) / Math.PI; c.updateProjectionMatrix(); c.projectionMatrix.elements[9] = 0; c.updateMatrixWorld(true); rt.viewport.set((i % 4) * CELL, (i >> 2) * CELL * 1.25, CELL, CELL * 1.25); rt.scissorTest = false; gl.setRenderTarget(rt); gl.render(s, c); }
  rt.viewport.set(0, 0, CELL * 4, CELL * 5); gl.setRenderTarget(was); gl.setClearColor(0xffffff, 1); g.dispose(); m.dispose(); return rt.texture;
}

/** what a balloon does with the light. N: its skin here, open: how much light comes from each side, base: its colour */
export const LATEX = /* glsl */ `
vec3 latex(vec3 base,vec3 N,vec3 V,float sun,vec3 Lp,vec3 Ln,float full,float shine,float rim){
  float nv=sat(dot(N,V)),nl=dot(N,uSunDir),back=sat(dot(-V,uSunDir));
  vec3 p=max(N,0.),q=max(-N,0.);float open=dot(p*p,Lp)+dot(q*q,Ln);
  vec3 amb=around(N)*open;vec3 dense=pow(base,vec3(1.45));
  // light goes in on one side and comes out coloured on the other
  float walls=.40+.60*nv;vec3 through=dense*1.55*walls;
  vec3 c=base*(amb*.74+uFlash*open*.9+uSunC*sun*(.66*sat(nl)+.12));
  float inside=(Lp.x+Lp.y+Lp.z+Ln.x+Ln.y+Ln.z)/6.;
  c+=through*(uSunC*sun*(.24+.55*sat(-nl*.8+.25)+.75*back*back)+around(-N)*inside*.42);
  vec3 R=reflect(-V,N);float fr=.035+.30*pow(1.-nv,4.)*shine;float ro=dot(max(R,0.)*max(R,0.),Lp)+dot(max(-R,0.)*max(-R,0.),Ln);
  c+=env(R)*fr*ro*1.25*shine;float h=sat(dot(R,uSunDir));c+=uSunC*sun*(pow(h,220.)*3.2+pow(h,28.)*.10)*shine;
  // where the skin turns away, the light has a longer way through it: the colour gets deeper
  c*=mix(vec3(1.),mix(vec3(.62),dense/max(max(dense.r,dense.g),dense.b)*.72+.10,.55),pow(1.-nv,2.6)*rim);
  return c*mix(.55,1.,full);}
`;
/** a few words on the side that looks at the eye. n: its skin, seen from the front; which of the sixteen; k: how clearly */
export const INKED = /* glsl */ `uniform sampler2D uTongue;vec3 inked(vec3 c,vec3 base,vec2 n,float which,float k,vec3 lit){vec2 q=vec2(asin(clamp(n.x,-1.,1.))*.50,n.y*.62-.03);if(max(abs(q.x),abs(q.y))>.48)return c;float i=floor(which*16.);vec2 u=(vec2(mod(i,4.),3.-floor(i/4.))+q+.5)/4.;float a=texture(uTongue,u).r;a=smoothstep(.34,.62,a)*k;float pale=smoothstep(.52,.70,dot(base,vec3(.3,.6,.1)));return mix(c,mix(vec3(1.,.985,.96)*(.55+1.55*lit),vec3(.60,.05,.12)*(.60+.42*lit),pale),a*.94);}`;
/** the beat runs through them from the middle outwards; every one of them has its own strength */
const GLOW = /* glsl */ `uniform vec3 uLit;float beat(float x){float a=fract(x),b=fract(x+.78);return smoothstep(0.,.09,a)*exp(-a*5.5)+.62*smoothstep(0.,.09,b)*exp(-b*6.5);}`;
const VERT = `${HEAD}${GLOW}
in vec2 position;in vec4 aA,aB;in vec3 aLp,aLn,aMp,aMn;in vec4 aC;in float aS;
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uFoot,uSunDir,uWind;uniform float uTime,uHeart,uGone,uRise,uSize,uSway,uPx,uFill,uSplit;uniform vec3 uTouch[3];uniform vec4 uPop[8];
out vec2 vT;out vec3 vX,vY,vZ;flat out vec3 vBase,vLp,vLn;flat out float vSun,vFull,vWhich,vLit;out float vD;
void main(){
  vT=vec2(0.);vWhich=aS;vLit=0.;vX=vY=vZ=vec3(0.);vBase=vLp=vLn=vec3(0.);vSun=vFull=vD=0.;
  // every one has its own moment to change places
  float h=smoothstep(0.,1.,sat((uHeart*1.7-aS*.7)));vec3 p=mix(aA.xyz,aB.xyz,h);float r=mix(aA.w,aB.w,h)*.5*uSize;
  if(h>0.&&h<1.){float a=sin(h*PI);vec3 q=normalize(p-vec3(0.,6.,0.)+.01);p+=q*a*(1.2+2.6*fract(aS*17.))+vec3(sin(aS*90.),cos(aS*57.),sin(aS*31.))*a*.9;}
  float f=sat((uFill*1.25-(1.-p.y/12.5)*.8-aS*.2)*4.);if(f<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}r*=f*(1.+.25*sin(f*PI));
  // rising from the ground, before they are a bunch
  if(uRise<1.){float t=sat(uRise*1.5-aS*.5),e=1.-(1.-t)*(1.-t);p.y-=(1.-e)*(34.+18.*fract(aS*31.));p.xz*=1.+(1.-e)*1.6;p.xz+=vec2(sin(aS*80.+uTime*.7),cos(aS*63.+uTime*.6))*(1.-e)*2.2;}
  // wind: the whole bunch leans, and each one trembles
  vec3 w=p+uFoot;float hi=p.y/12.;float s=uTime*(.55+.5*fract(aS*7.));w+=(uWind*(hi*hi*1.6+.1)*(1.+.25*sin(uTime*.7+p.y*.5))+vec3(sin(s*2.1+aS*40.),sin(s*1.7+aS*70.)*.6,cos(s*1.9+aS*50.))*.035)*uSway;
  // the storm takes some of them
  if(uGone>0.){float t=sat((uGone-aS*.0)*1.+0.-aC.w);if(aC.w<uGone){float g=min((uGone-aC.w)*6.,3.2);w+=vec3(5.5+4.*fract(aS*19.),2.2+3.5*fract(aS*23.),-1.5+5.*(fract(aS*29.)-.5))*g*g*1.4+vec3(sin(g*6.+aS*9.),cos(g*5.+aS*7.),0.)*g*.5;}}
  for(int i=0;i<3;i++){vec3 d=w-uTouch[i];float l=length(d);if(uTouch[i].y>-900.&&l<1.5)w+=d/(l+.001)*(1.5-l)*(1.5-l)*.42;}
  for(int i=0;i<8;i++)if(uPop[i].w>0.){vec3 d=w-uPop[i].xyz;float l=length(d),k=uPop[i].w;if(l<.17)r*=1.-smoothstep(.0,.35,k);else w-=d/(l+.05)*exp(-l*2.6)*.16*sin(min(1.,k)*PI*.5);}
  if(r<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 A=normalize(vec3(p.x*.55,p.y+2.6,p.z*.55)+(vec3(fract(aS*41.),fract(aS*43.),fract(aS*47.))-.5)*vec3(3.4,1.,3.4)+uWind*uSway*(1.5+sin(uTime*1.3+aS*30.)));
  vec3 V=normalize(cameraPosition-w);float c=clamp(dot(A,V),-1.,1.);vec3 Y=A-V*c;float yl=length(Y);Y=yl>.02?Y/yl:normalize(cross(V,vec3(1.,0.,0.)));vec3 X=cross(Y,V);
  float k=min(${VIEWS - 1}.,floor(acos(c)/PI*${VIEWS}.));vec2 q=position*vec2(1.12,1.64);
  float far=-(viewMatrix*vec4(w,1.)).z;if(far<.2){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 at=w+(X*q.x+Y*(q.y-.0))*r;vT=(vec2(mod(k,4.),floor(k/4.))+vec2(q.x/1.296,q.y/1.62)*.5+.5)/4.;
  vX=X;vY=Y;vZ=V;vBase=aC.rgb;vLp=mix(aLp,aMp,h);vLn=mix(aLn,aMn,h);if(uRise<1.){float t=sat(uRise*1.5-aS*.5),e=(1.-t)*(1.-t);vLp=mix(vLp,vec3(1.),sat(e*3.));vLn=mix(vLn,vec3(.9),sat(e*3.));}vec3 sp=max(uSunDir,0.),sn=max(-uSunDir,0.);vSun=dot(sp*sp,vLp)+dot(sn*sn,vLn);vSun*=vSun;vFull=1.;vD=far;if(uLit.x>0.)vLit=uLit.x*(.42+.95*fract(aS*61.)*fract(aS*61.))*(.46+1.05*beat(uLit.y-length(p-vec3(0.,6.6,0.))*.026))*(.72+.28*dot(vLp+vLn,vec3(.1667)));
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;
const FRAG = `${HEAD}${FILM}${LIGHT}${LATEX}${INKED}
in vec2 vT;in vec3 vX,vY,vZ;flat in vec3 vBase,vLp,vLn;flat in float vSun,vFull,vWhich,vLit;in float vD;out vec4 o;uniform sampler2D uShot;uniform vec3 uLow;uniform float uFoggy,uBias;
void main(){vec4 t=texture(uShot,vT,uBias);float a=t.a;a=sat((a-.5)/max(fwidth(a),.001)+.5);if(a<.02)discard;vec3 m=t.rgb/max(t.a,.02);vec2 n=(m.xy*2.-1.);float nl=length(n);n*=min(1.,.945/max(nl,.001));float z=sqrt(max(.001,1.-dot(n,n)));vec3 N=normalize(vX*n.x+vY*n.y+vZ*z);
  vec3 c=latex(vBase,N,normalize(vZ),vSun,vLp,vLn,m.z,1.-.55*smoothstep(8.,40.,vD),1.);
  // the little lamp hangs in its neck, and the skin around it shines in its own colour
  if(vLit>0.){vec3 d=pow(vBase,vec3(1.25));d/=max(.30,max(d.r,max(d.g,d.b)));float low=smoothstep(.95,-.95,n.y);c+=d*vLit*(.26+.62*low)*(.50+.50*z)+vec3(1.,.66,.36)*vLit*.42*exp(-(n.x*n.x+sq(n.y+.55))*8.);}
  if(vD<8.5)c=inked(c,vBase,n,fract(vWhich*53.),smoothstep(8.5,5.5,vD),around(N)*.8*dot(vLp,vec3(.4))+uSunC*vSun*.35);c=film(c);c=mix(c,uLow,uFoggy*sat(vD/60.));o=vec4(c,a);}`;

export class Bunch {
  readonly mesh: Mesh; readonly group = new Group(); private g: InstancedBufferGeometry; private m: RawShaderMaterial; readonly n: number; readonly strings: Strings; readonly u;
  constructor(gl: WebGLRenderer, readonly p: Packed, foot: Vector3, tongue: Texture, mix: Mix = mixed()) {
    const N = p.n, order = Uint32Array.from({ length: N }, (_, i) => i), deep = Float32Array.from({ length: N }, (_, i) => Math.min(p.da[i], p.db[i] * 1.05)); order.sort((x, y) => deep[x] - deep[y]); this.n = N; const rnd = random(5), cols = mix.map((m) => rgb(m[0]));
    const A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4), S = new Float32Array(N), l = [0, 1, 2, 3].map(() => new Uint8Array(N * 3));
    for (let k = 0; k < N; k++) { const i = order[k]; A.set(p.a.subarray(i * 4, i * 4 + 4), k * 4); B.set(p.b.subarray(i * 4, i * 4 + 4), k * 4); for (let c = 0; c < 3; c++) { l[0][k * 3 + c] = p.la[i * 6 + c * 2]; l[1][k * 3 + c] = p.la[i * 6 + c * 2 + 1]; l[2][k * 3 + c] = p.lb[i * 6 + c * 2]; l[3][k * 3 + c] = p.lb[i * 6 + c * 2 + 1]; } const q = cols[pick(mix, rnd())], v = .86 + .26 * rnd(), tint = (rnd() - .5) * .06; C.set([q[0] * v * (1 + tint), q[1] * v, q[2] * v * (1 - tint), .02 + .96 * rnd()], k * 4); S[k] = rnd(); }
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const put = (n: string, a: Float32Array | Uint8Array, k: number, norm = false) => g.setAttribute(n, new InstancedBufferAttribute(a, k, norm)); put("aA", A, 4); put("aB", B, 4); put("aC", C, 4); put("aS", S, 1); put("aLp", l[0], 3, true); put("aLn", l[1], 3, true); put("aMp", l[2], 3, true); put("aMn", l[3], 3, true);
    this.g = g; g.boundingSphere = new Sphere(new Vector3(), 20); g.instanceCount = N; this.far = order.map((i) => deep[i] * 1000) as unknown as Uint32Array;
    this.u = { uTongue: { value: tongue }, uShot: { value: photograph(gl) }, uFoot: { value: foot }, uHeart: { value: 0 }, uGone: { value: 0 }, uRise: { value: 1 }, uSize: { value: 1.06 }, uSway: { value: 1 }, uFill: { value: 1 }, uPx: { value: new Vector2() }, uTouch: { value: [0, 1, 2].map(() => new Vector3(0, -999, 0)) }, uPop: { value: Array.from({ length: 8 }, () => new Vector4()) }, uFoggy: { value: 0 }, uBias: { value: -.4 } };
    this.m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...this.u }, alphaToCoverage: true, side: 2 }); this.mesh = new Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.group.add(this.mesh); this.layers(.8);
    this.strings = new Strings(A, B, S, N, this.u); this.group.add(this.strings.mesh);
  }
  private far: Uint32Array; private spot = new Vector3();
  /** the balloon that the ray hits first. heart: 0 or 1, the shape they are in */
  hit(q: Ray, heart: number, most = 40): { at: Vector3; r: number; c: [number, number, number]; far: number } | null {
    const A = this.g.getAttribute(heart > .5 ? "aB" : "aA").array as Float32Array, C = this.g.getAttribute("aC").array as Float32Array, f = this.u.uFoot.value, n = this.g.instanceCount, w = U.uWind.value; let best = -1, least = most;
    for (let i = 0; i < n; i++) { const o = i * 4, hi = A[o + 1] / 12, k = hi * hi * 1.6 + .1, dx = A[o] + f.x + w.x * k - q.at.x, dy = A[o + 1] + f.y - q.at.y, dz = A[o + 2] + f.z + w.z * k - q.at.z, t = dx * q.d.x + dy * q.d.y + dz * q.d.z; if (t < .2 || t > least) continue; const r = A[o + 3] * .5 * 1.06 + .004 * t; if (dx * dx + dy * dy + dz * dz - t * t < r * r) { best = i; least = t; } }
    if (best < 0) return null; const o = best * 4, hi = A[o + 1] / 12, k = hi * hi * 1.6 + .1; return { at: this.spot.set(A[o] + f.x + w.x * k, A[o + 1] + f.y, A[o + 2] + f.z + w.z * k), r: A[o + 3] * .5, c: [C[o], C[o + 1], C[o + 2]], far: least };
  }
  private pops = 0;
  /** gone; after a moment there is a new one */
  pop(at: Vector3) { (this.u.uPop.value[this.pops++ % 8] as Vector4).set(at.x, at.y, at.z, 1.9); }
  /** the others close the gap and make room again */
  tick(dt: number) { for (const p of this.u.uPop.value as Vector4[]) if (p.w > 0) p.w = Math.max(0, p.w - dt * .8); }
  /** only the outer balloons can be seen: how many metres deep they are drawn */
  layers(depth: number) { let a = 0, b = this.n; const want = depth * 1000; while (a < b) { const m = (a + b) >> 1; if (this.far[m] < want) a = m + 1; else b = m; } this.g.instanceCount = a; return a; }
  repaint(mix: Mix) { const C = this.g.getAttribute("aC") as InstancedBufferAttribute, rnd = random(5), cols = mix.map((m) => rgb(m[0])); for (let k = 0; k < this.n; k++) { const q = cols[pick(mix, rnd())], v = .86 + .26 * rnd(), tint = (rnd() - .5) * .06; rnd(); rnd(); C.setXYZ(k, q[0] * v * (1 + tint), q[1] * v, q[2] * v * (1 - tint)); } C.needsUpdate = true; }
}

/** from the lowest balloons down to the brass ring */
class Strings {
  readonly mesh: Mesh; readonly m: RawShaderMaterial;
  constructor(A: Float32Array, B: Float32Array, S: Float32Array, n: number, u: Bunch["u"], many = 300, seg = 7) {
    const g = new BufferGeometry(), a: number[] = [], b: number[] = [], t: number[] = [], I: number[] = [], rnd = random(11), low: number[] = []; for (let i = 0; i < Math.min(n, 7000); i++) if (A[i * 4 + 1] < 5.2 + rnd() * 1.5) low.push(i); low.sort((x, y) => A[x * 4 + 1] - A[y * 4 + 1]); let k = 0;
    for (let q = 0; q < many && low.length; q++) { const i = low[Math.floor(Math.pow(rnd(), 1.15) * low.length)]; for (let j = 0; j <= seg; j++) for (const s of [-1, 1]) { a.push(A[i * 4], A[i * 4 + 1] - A[i * 4 + 3] * .72, A[i * 4 + 2]); b.push(B[i * 4], B[i * 4 + 1] - B[i * 4 + 3] * .72, B[i * 4 + 2]); t.push(j / seg, s, S[i]); } for (let j = 0; j < seg; j++) { const o = k + j * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } k += (seg + 1) * 2; }
    g.setAttribute("position", new BufferAttribute(new Float32Array(a), 3)); g.setAttribute("aB", new BufferAttribute(new Float32Array(b), 3)); g.setAttribute("aT", new BufferAttribute(new Float32Array(t), 3)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), 20);
    this.m = new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, side: 2, uniforms: { ...U, uFoot: u.uFoot, uHeart: u.uHeart, uSway: u.uSway, uRise: u.uRise, uFoggy: u.uFoggy, uRing: { value: new Vector3(0, -2.4, 0) }, uView: { value: new Vector2(1, 1) }, uShow: { value: 1 } }, vertexShader: `${HEAD}
in vec3 position,aB,aT;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uFoot,uRing,uWind;uniform float uTime,uHeart,uSway,uShow;uniform vec2 uView;out float vA,vT,vD;
void main(){float h=smoothstep(0.,1.,sat(uHeart*1.7-aT.z*.7));vec3 e=mix(position,aB,h);float hi=e.y/12.;e+=uWind*(hi*hi*1.6+.1)*(1.+.25*sin(uTime*.7+e.y*.5))*uSway;float t=aT.x;float shown=sat(uShow*1.4-aT.z*.4);vec3 r=uRing;vec3 p=mix(e,r,t*shown);p.xz+=(e.xz-r.xz)*.10*sin(t*PI)*(.6+.4*sin(aT.z*50.));p.x+=sin(uTime*2.+aT.z*60.+t*5.)*.012*sin(t*PI);
  vec4 c=viewMatrix*vec4(p+uFoot,1.);vec3 q=mix(e,r,min(1.,t*shown+.02));vec4 d=viewMatrix*vec4(q+uFoot,1.);vec2 g=normalize(d.xy/max(.1,-d.z)-c.xy/max(.1,-c.z)+vec2(1e-5));float px=-c.z*2./(projectionMatrix[1][1]*uView.y);float w=max(.0055,px*.55);vA=min(1.,.0055/w*1.0)*.95+.05;c.xy+=vec2(-g.y,g.x)*aT.y*w;vT=t;vD=-c.z;gl_Position=projectionMatrix*c;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}in float vA,vT,vD;out vec4 o;uniform vec3 uLow;uniform float uFoggy;void main(){vec3 c=vec3(.86,.80,.70)*(uSide*.7+uUp*.25+uSunC*.30+uFlash);c=mix(film(c),uLow,uFoggy*sat(vD/60.));o=vec4(c,vA*mix(.80,.30,vT*vT));}` });
    this.mesh = new Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  size(w: number, h: number) { (this.m.uniforms.uView.value as Vector2).set(w, h); }
}
export const at = new Matrix4();
