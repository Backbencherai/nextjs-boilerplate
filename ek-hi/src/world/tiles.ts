import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Matrix3, Mesh, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4, type Texture } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U } from "../sky/mood";
import { ENAMEL } from "./enamel";
import { SHADE, shade } from "./shade";
import { angles, LONG, PER, T0, TILE } from "./table";

/* Thousands of tiles at once. Where each of them stands and when the wave reaches it is written down once; how far it leans
   right now, the chip works out for itself. Whoever is lying shows a piece of a picture on its back. */
export type Tile = { x: number; z: number; /** which way it falls: 0 to +x, a quarter turn to +z */ a: number; /** when the wave comes, counted in tiles */ at: number; /** which stitch of the pattern it is, 0..1 */ u: number; v: number; /** when it is put down */ set?: number };
const FACE: [number[], number[], number[], number][] = [ // corner, two edges, number: 0 front, 1 back, 2 top, 3 and 4 sides
  [[0, 0, .5], [0, 0, -1], [0, 1, 0], 0], [[-1, 0, -.5], [0, 0, 1], [0, 1, 0], 1], [[-1, 1, .5], [1, 0, 0], [0, 0, -1], 2], [[-1, 0, .5], [1, 0, 0], [0, 1, 0], 3], [[0, 0, -.5], [-1, 0, 0], [0, 1, 0], 4]];
function box() {
  const P: number[] = [], Q: number[] = [], F: number[] = []; for (const [c, a, b, n] of FACE) { const i = P.length / 3; for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(c[0] + a[0] * s + b[0] * t, c[1] + a[1] * s + b[1] * t, c[2] + a[2] * s + b[2] * t); Q.push(s, t, n); } F.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("aF", new BufferAttribute(new Float32Array(Q), 3)); g.setIndex(F); g.boundingSphere = new Sphere(new Vector3(), 1e6); return g;
}
const MOVE = /* glsl */ `
in vec3 position,aF;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform sampler2D uAngles;uniform vec4 uSize;uniform float uWave,uSet,uHigh,uNot;uniform vec2 uHole;
float lean(float p){return p<=0.?0.:texture(uAngles,vec2((min(p,${(LONG - .1).toFixed(1)})*${PER.toFixed(1)}+.5)/${(LONG * PER).toFixed(1)},.5)).r;}
/** a tile that is put down: it comes from above, turning a little, and stands */
void put(inout vec3 r,inout float tip,float id){if(uNot>=0.&&abs(float(gl_InstanceID)-uNot)<.5){r*=0.;r.y=-9.;return;}float s=uSet-aB.w;if(s>=.5)return;if(s<=0.){r*=0.;r.y=-9.;return;}float f=1.-s/.5;vec2 m=aA.xy;float t=f*f*(3.+4.*id),c=cos(t),n=sin(t);vec2 d=r.xz-m;vec3 q=vec3(d.x,r.y-uSize.y*.5,d.y);float e=f*f*(id-.5)*5.;q=vec3(q.x*c-q.z*n,q.y,q.x*n+q.z*c);q=vec3(q.x*cos(e)-q.y*sin(e),q.x*sin(e)+q.y*cos(e),q.z);r=vec3(m.x+q.x,uSize.y*.5+q.y+uHigh*f*f*(.8+.5*id),m.y+q.z);}
vec3 place(vec3 q,float th,out vec2 dir){float c=cos(th),s=sin(th);vec2 r=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);dir=vec2(cos(aA.z),sin(aA.z));return vec3(aA.x+dir.x*r.x-dir.y*q.z,r.y,aA.y+dir.y*r.x+dir.x*q.z);}
`;
export type Look = { /** which picture lies on their backs, and where: middle x, z, half width, half height in the scene */ pic?: Texture | null; box?: [number, number, number, number] };
export class Tiles {
  readonly mesh: Mesh; readonly dark: Mesh; private g = box(); private A: InstancedBufferAttribute; private B: InstancedBufferAttribute; count = 0; readonly u;
  /** k: how many units one centimetre is */
  constructor(readonly most: number, k = .01, grain: Texture | null = null) {
    this.A = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.B = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.A.setUsage(DynamicDrawUsage); this.B.setUsage(DynamicDrawUsage); this.g.setAttribute("aA", this.A); this.g.setAttribute("aB", this.B);
    this.u = { uAngles: { value: angles() }, uSize: { value: new Vector4(TILE.t * k, TILE.h * k, TILE.w * k, TILE.d * k) }, uWave: { value: -1 }, uSet: { value: 99 }, uHigh: { value: 1 }, uHole: { value: new Vector2(-9, -9) }, uPat: { value: null as Texture | null }, uPic: { value: null as Texture | null }, uPicBox: { value: new Vector4(0, 0, 1, 1) }, uPicK: { value: 0 }, /** which piece of the picture: from where, how much (less than nothing: turned round) */ uCut: { value: new Vector4(0, 0, 1, 1) }, /** its colours, mixed anew */ uTone: { value: new Matrix3() }, uTone0: { value: new Vector3() }, uGrain: { value: grain }, /** lamps in the tiles: how bright, how many tiles the light lives */ uGlow: { value: new Vector2() }, uRest: { value: T0.rest }, uPale: { value: 0 }, uClear: { value: 0 }, /** words instead of colours: how many of them in a row, how many rows */ uGrid: { value: new Vector2() }, /** where this one is not (counted from 0): somebody else stands there */ uNot: { value: -1 }, /** the one that is meant (counted from 0), the light in it, and what is left of the others */ uStar: { value: new Vector3(-9, 0, 1) } };
    const all = { ...U, ...shade.u, uLens: lens, ...this.u };
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: all, vertexShader: `${HEAD}${MOVE}
uniform float uRest;uniform vec4 uPicBox;out vec3 vW,vN,vT;out vec2 vF,vPic;flat out vec2 vPat;flat out vec4 vK;out float vAo;flat out vec2 vL;uniform vec3 uStar;flat out float vStar;
void main(){vStar=1.-smoothstep(0.,1.,abs(float(gl_InstanceID)-uStar.x));float p=uWave-aA.w,th=lean(p),tip=0.,id=aB.z;vec3 q=vec3(position.x*uSize.x,position.y*uSize.y,position.z*uSize.z);vec2 dir;vec3 r=place(q,th,dir);put(r,tip,id);
  float c=cos(th),s=sin(th),f=aF.z;vec3 X=vec3(dir.x*c,-s,dir.y*c),Y=vec3(dir.x*s,c,dir.y*s),Z=vec3(-dir.y,0.,dir.x);vN=f<.5?X:f<1.5?-X:f<2.5?Y:f<3.5?Z:-Z;vT=f<.5?-Z:f<1.5?Z:f<3.5?X:-X;
  vF=aF.xy;vPat=aB.xy;float h=uSize.y,t=uSize.x,d=uSize.w;
  // how near the ones before and after it are
  float a1=lean(p+1.),a2=lean(p-1.),y=q.y;if(f>.5&&f<1.5){vec2 k=vec2(-d+h*sin(a1),h*cos(a1));float yc=k.x*s+k.y*c,gap=max(0.,-t-(k.x*c-k.y*s))+.03*h;vAo=y<yc?max(.10,gap/sqrt(gap*gap+(yc-y)*(yc-y)*1.6)):1.-.42*exp(-(y-yc)/(.10*h+gap*.6));vAo=th<.01?max(.16,(d-t)/length(vec2(d-t,(h-y)*1.15))):vAo;}
  else if(f<.5){float g=max((d-t)*cos(a2)-y*sin(max(0.,th-a2)),.02*h);vAo=max(.10,g/length(vec2(g,(h-y)*1.15)));}else if(f<2.5)vAo=1.-.18*step(.02,th);else vAo=mix(.30,.85,position.y);
  // where this dot of its back will lie in the end: there it belongs in the picture
  vec2 e;vec3 w=place(vec3(f>1.5?-uSize.x*.5+q.x*0.:q.x,f>1.5?uSize.y:q.y,q.z),uRest,e);vPic=(w.xz-uPicBox.xy)/uPicBox.zw*.5+.5;vK=vec4(f,id,th/uRest,p);vL=vec2(t,h);vec4 m=modelMatrix*vec4(r,1.);vW=m.xyz;vN=mat3(modelMatrix)*vN;vT=mat3(modelMatrix)*vT;gl_Position=projectionMatrix*viewMatrix*m;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${SHADE}${ENAMEL}${LENS}
in vec3 vW,vN,vT;in vec2 vF,vPic;flat in vec2 vPat;flat in vec4 vK;in float vAo;flat in vec2 vL;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uPat,uPic,uGrain;uniform float uPicK,uPale,uClear;uniform vec4 uCut;uniform mat3 uTone;uniform vec3 uTone0;uniform vec2 uGlow,uGrid;uniform vec3 uStar;flat in float vStar;uniform vec4 uSize;
void main(){float f=vK.x;vec3 n=normalize(vN),T=normalize(vT),V=normalize(cameraPosition-vW);vec2 size=f<1.5?vec2(uSize.z,uSize.y):f<2.5?vec2(uSize.x,uSize.z):vec2(uSize.x,uSize.y);
  // round edges: the last bit of every face leans over
  vec2 q=vF*size,e=min(q,size-q),w=fwidth(q);float r=.055*uSize.z,px=max(w.x,w.y),k=smoothstep(r*1.6,r*.4,px);vec2 b=max(1.-e/r,0.);b*=b*sign(q-size*.5);n=normalize(n+(T*b.x+cross(n,T)*b.y)*.85*k);
  vec4 pat;if(uGrid.x>0.){vec2 g=vec2(.5,.03);vec2 a=vec2(dFdx(vF.x),2.*dFdx(vF.y))/uGrid,b=vec2(dFdy(vF.x),2.*dFdy(vF.y))/uGrid;if(f>.5&&f<1.5)g=vec2(clamp(vF.x,.02,.98),clamp(vF.y*2.-1.,.02,.98));else{a=vec2(0.);b=vec2(0.);}vec2 h=(vPat+vec2(g.x,1.-g.y))/uGrid;pat=textureGrad(uPat,vec2(h.x,1.-h.y),a,b);}else pat=textureLod(uPat,vPat,0.);vec3 base=lin(pat.rgb)*(.94+.12*vK.y);float edge=max(b.x,b.y);bool face=f>.5&&f<2.5;
  float sh=shaded(vW,n),ao=vAo;ao=mix(ao,1.,edge*.35*k);vec3 c=enamel(base,n,V,.30,sh,ao,.10);
  if(uGlow.x>0.){float on=smoothstep(.15,.95,vK.z)*(.42+.58*exp(-max(vK.w-2.,0.)*uGlow.y));c+=base*uGlow.x*on*(f<.5?.3:1.)*(.5+.5*ao);}
  c=c*mix(uStar.z,1.,vStar)+base*uStar.y*vStar*(.55+.45*ao);vec3 s=film(c);
  if(uPicK>0.&&face){vec2 g=vPic;if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){vec4 im=texture(uPic,uCut.xy+vec2(g.x,1.-g.y)*uCut.zw);im.rgb=clamp(uTone*im.rgb+uTone0,0.,1.);float on=im.a*uPicK*(f>1.5?smoothstep(.25,.8,vK.z):smoothstep(.05,.50,vK.z));
    float full=dot(uSunC,vec3(.4))*max(uSunDir.y,.12)+dot(uUp,vec3(.33)),got=dot(uSunC,vec3(.4))*max(dot(n,uSunDir),0.)*sh+dot(uUp,vec3(.33))*mix(ao,1.,.62);float rel=pow(clamp(got/full,.05,1.35),.55);rel=mix(rel,1.,uClear);vec3 R=reflect(-V,n);float fr=.03+.6*pow(1.-max(dot(n,V),0.),5.);vec3 a=im.rgb*rel*(1.-fr*.6)+film(glance(R)*fr*ao)*.5*(1.-uClear);s=mix(s,a,on);}}
  s=mix(s,vec3(dot(s,vec3(.33))),uPale);o=vec4(s+(hash(gl_FragCoord.xy)-.5)/220.,melt(length(cameraPosition-vW)));}` })); this.mesh.frustumCulled = false;
    this.dark = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, vertexShader: `${HEAD}${MOVE}void main(){vec2 d;float tip=0.;vec3 r=place(vec3(position.x*uSize.x,position.y*uSize.y,position.z*uSize.z),lean(uWave-aA.w),d);put(r,tip,aB.z);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(r,1.);}`, fragmentShader: "precision mediump float;out vec4 o;void main(){o=vec4(1.);}", polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 })); this.dark.frustumCulled = false; shade.scene.add(this.dark);
  }
  /** all of them, new */
  fill(n: number, f: (i: number) => Tile) { const a = this.A.array as Float32Array, b = this.B.array as Float32Array, m = Math.min(n, this.most); for (let i = 0; i < m; i++) { const t = f(i), j = i * 4; a[j] = t.x; a[j + 1] = t.z; a[j + 2] = t.a; a[j + 3] = t.at; b[j] = t.u; b[j + 1] = t.v; b[j + 2] = ((i * 7919) % 1009) / 1009; b[j + 3] = t.set ?? 0; } this.g.instanceCount = this.count = m; this.A.needsUpdate = this.B.needsUpdate = true; }
  /** all of them somewhere else */
  move(x: number, z: number) { for (const m of [this.mesh, this.dark]) { m.position.set(x, 0, z); m.updateMatrixWorld(true); } }
  /** nobody needs them any more */
  drop() { shade.scene.remove(this.dark); this.g.dispose(); (this.mesh.material as RawShaderMaterial).dispose(); (this.dark.material as RawShaderMaterial).dispose(); }
  set visible(v: boolean) { this.mesh.visible = this.dark.visible = v; }
  get visible() { return this.mesh.visible; }
}
/** a field of rows by cols tiles. The wave runs along x; every row may start a little earlier or later */
export type Field = { long: number; wide: number; /** units */ dx: number; dz: number };
