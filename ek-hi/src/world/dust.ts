import { AdditiveBlending, BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, RawShaderMaterial, Sphere, Vector3 } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U } from "../sky/mood";

/* Salt dust. Every puff knows where it was born, when, and where it wanted to go; the chip does the rest. With the sun
   behind it, it glows at its edges. */
export type Puff = { x: number; y: number; z: number; /** when, seconds */ at: number; /** where to, per second, at first */ vx: number; vy: number; vz: number; /** how large it gets, how long it lives */ size: number; life: number };
void AdditiveBlending;
export class Dust {
  readonly mesh: Mesh; private A: InstancedBufferAttribute; private B: InstancedBufferAttribute; private C: InstancedBufferAttribute; private n = 0; private g = new InstancedBufferGeometry();
  readonly u = { uNow: { value: 0 }, uThick: { value: 1 }, uSoft: { value: .4 }, /** how much larger the world has become since they were born */ uZoom: { value: 1 }, uFrom: { value: new Vector3() } };
  constructor(readonly most = 160) {
    const q = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); this.g.setAttribute("position", new BufferAttribute(q, 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); const a = (n: number) => { const x = new InstancedBufferAttribute(new Float32Array(most * n), n); x.setUsage(DynamicDrawUsage); return x; }; this.A = a(4); this.B = a(4); this.C = a(2); this.g.setAttribute("aA", this.A); this.g.setAttribute("aB", this.B); this.g.setAttribute("aC", this.C); this.g.boundingSphere = new Sphere(new Vector3(), 1e6); this.g.instanceCount = 0;
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: NormalBlending, uniforms: { ...U, uLens: lens, ...this.u }, vertexShader: `${HEAD}in vec3 position;in vec4 aA,aB;in vec2 aC;uniform mat4 projectionMatrix,viewMatrix;uniform float uNow,uZoom;uniform vec3 uFrom;out vec2 vQ;out vec3 vW;flat out vec3 vS;flat out float vSize;
void main(){float t=uNow-aA.w,l=t/aB.w;if(t<=0.||l>=1.){gl_Position=vec4(2.);return;}float k=1.8/aB.w*3.,go=(1.-exp(-t*k))/k;vec3 p=aA.xyz+vec3(aB.x,aB.y,aB.z)*go;p.y+=.12*aC.x*l-.10*aC.x*l*l;p=uFrom+(p-uFrom)*uZoom;float s=aC.x*(.22+.78*(1.-exp(-l*3.4)))*uZoom;vec4 e=viewMatrix*vec4(p,1.);float a=aC.y*6.28+l*(aC.y-.5)*1.2,c=cos(a),n=sin(a);vQ=position.xy;e.xy+=mat2(c,n,-n,c)*position.xy*s;vW=(inverse(viewMatrix)*e).xyz;vS=vec3(aC.y,l,go);vSize=s;gl_Position=projectionMatrix*e;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${LENS}
in vec2 vQ;in vec3 vW;flat in vec3 vS;flat in float vSize;out vec4 o;uniform vec3 cameraPosition;uniform float uThick,uSoft;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fog(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(17.3,9.1);a*=.52;}return s;}
void main(){float r=length(vQ);if(r>1.)discard;vec2 q=vQ*1.5+vS.x*91.;float a=fog(q+vS.y*.35),b=fog(q*1.9+7.+a*1.4);float d=smoothstep(.02,.95,(1.-r*r)*(.55+1.1*(a*.6+b*.5))-.30);float young=smoothstep(0.,.05,vS.y),old=1.-smoothstep(.25,1.,vS.y);d*=young*old*uThick;d*=smoothstep(-.02,uSoft*vSize+.001,vW.y+.0);if(d<.004)discard;
  vec3 V=normalize(cameraPosition-vW);float back=pow(max(dot(-V,uSunDir),0.),6.),thin=1.-d;float lit=.5+.5*dot(normalize(vec3(vQ.x,0.,vQ.y)),vec3(uSunDir.x,0.,uSunDir.y));vec3 c=vec3(.93,.92,.91)*(uSunC*(.10+.22*lit+(.35*thin+.12)*back)+uUp*.62+uSide*.42);o=vec4(film(c),clamp(d,0.,1.));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 40;
  }
  add(p: Puff) { const i = this.n++ % this.most, a = this.A.array as Float32Array, b = this.B.array as Float32Array, c = this.C.array as Float32Array; a.set([p.x, p.y, p.z, p.at], i * 4); b.set([p.vx, p.vy, p.vz, p.life], i * 4); c.set([p.size, (i * .61803) % 1], i * 2); this.g.instanceCount = Math.min(this.most, this.n); this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; }
  clear() { this.n = 0; this.g.instanceCount = 0; }
  /** something long and heavy has come down on a line from a to b, at a time; h: how large it is */
  slam(a: Vector3, b: Vector3, out: Vector3, at: number, h: number, n: number, luck: () => number, life = 2.4) { for (let i = 0; i < n; i++) { const f = (i + luck()) / n, s = i % 2 ? 1 : -1, v = h * (.5 + 1.0 * luck()); this.add({ x: a.x + (b.x - a.x) * f, y: h * .02, z: a.z + (b.z - a.z) * f, at: at + luck() * .05, vx: out.x * s * v + (luck() - .5) * h * .5, vy: h * (.10 + .42 * luck()), vz: out.z * s * v + (luck() - .5) * h * .5, size: h * (.16 + .26 * luck()), life: life * (.6 + .6 * luck()) }); } }
}
