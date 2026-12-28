import { AdditiveBlending, BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, Vector4 } from "three";
import { random } from "../bunch/pack";
import { HEAD } from "../engine/glsl";
import { U } from "../sky/mood";

const quad = (g: InstancedBufferGeometry) => { g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new Sphere(new Vector3(), 1); };
/** rain that the wind blows past */
export class Rain {
  readonly mesh: Mesh; readonly u = { uHow: { value: 0 }, uSlant: { value: .35 }, uShine: { value: 0 }, uAt: { value: new Vector3() }, uDry: { value: 0 } };
  constructor(n = 1100) {
    const g = new InstancedBufferGeometry(), rnd = random(4); quad(g); g.setAttribute("aS", new InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4)); g.instanceCount = n;
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec2 position;in vec4 aS;uniform mat4 projectionMatrix,viewMatrix,inverseView;uniform float uTime,uHow,uSlant,uDry;uniform vec3 uAt;out vec2 vQ;out float vA;
void main(){if(aS.w>uHow){vQ=vec2(0.);vA=0.;gl_Position=vec4(2.);return;}float z=mix(1.6,20.,aS.z*aS.z),v=15.;vec3 p=vec3((fract(aS.x+uTime*uSlant*v/(z*2.2+4.))-.5)*(z*2.2+4.),(.5-fract(aS.y+uTime*v/(z*1.6+7.)))*(z*1.6+7.),-z);
  vec4 c=vec4(p,1.);vec2 d=normalize(vec2(uSlant,-1.));float l=.34+.22*aS.x;c.xy+=d*position.y*l+vec2(d.y,-d.x)*position.x*(.0035+z*.00055);vQ=position;vA=(.42-.012*z)*smoothstep(1.4,2.6,z);gl_Position=projectionMatrix*c;vA*=1.-uDry*(1.-smoothstep(.80,1.05,abs(gl_Position.x/gl_Position.w)));}`, fragmentShader: `${HEAD}in vec2 vQ;in float vA;out vec4 o;uniform vec3 uFlash;uniform float uShine;void main(){float a=vA*(1.-vQ.x*vQ.x)*smoothstep(1.,.2,abs(vQ.y));o=vec4(vec3(.70,.78,.88)+uFlash*.4+vec3(.30,.16,.0)*uShine,a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  set(how: number, slant: number, dry = 0) { this.u.uHow.value = how; this.u.uDry.value = dry; this.u.uSlant.value = slant; this.mesh.visible = how > .001; }
}

/** fireworks. Every burst has its own place, moment and colour */
export type Burst = { at: Vector3; t: number; c: [number, number, number]; c2: [number, number, number]; size: number; kind: number };
export class Fireworks {
  static readonly MOST = 9; readonly mesh: Mesh; readonly u; private i = 0;
  constructor(per = 190) {
    const g = new InstancedBufferGeometry(), rnd = random(8), n = per * Fireworks.MOST, A = new Float32Array(n * 4), B = new Float32Array(n * 2); quad(g); for (let i = 0; i < n; i++) { const y = 1 - (2 * ((i % per) + .5)) / per, a = (i % per) * 2.399963, r = Math.sqrt(1 - y * y); A.set([Math.cos(a) * r + (rnd() - .5) * .1, y + (rnd() - .5) * .1, Math.sin(a) * r + (rnd() - .5) * .1, Math.floor(i / per)], i * 4); B.set([rnd(), rnd()], i * 2); }
    g.setAttribute("aA", new InstancedBufferAttribute(A, 4)); g.setAttribute("aB", new InstancedBufferAttribute(B, 2)); g.instanceCount = n; const arr = () => Array.from({ length: Fireworks.MOST }, () => new Vector4(0, 0, 0, -99)); this.u = { uAt: { value: arr() }, uC: { value: arr() }, uD: { value: arr() }, uPx: { value: 1 / 900 } };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec2 position,aB;in vec4 aA;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAt[${Fireworks.MOST}],uC[${Fireworks.MOST}],uD[${Fireworks.MOST}];uniform float uTime,uPx;out vec2 vQ;out vec3 vC;
void main(){int i=int(aA.w+.5);vec4 at=uAt[i],c=uC[i],e=uD[i];float t=uTime-at.w,life=1.7+1.1*aB.x+(c.w>1.5?.9:0.);if(t<0.||t>life){vQ=vec2(0.);vC=vec3(0.);gl_Position=vec4(2.);return;}
  float s=e.w*(c.w>.5&&c.w<1.5?(aB.y>.5?1.:.55):.75+.35*aB.y);float k=1.-exp(-t*2.6);vec3 v=aA.xyz;if(c.w>2.5){v=normalize(vec3(aA.x,aA.y*.12,aA.z));}vec3 p=at.xyz+v*s*k;p.y-=(c.w>1.5&&c.w<2.5?1.5:.75)*t*t*e.w*.11;
  vec4 q=viewMatrix*vec4(p,1.);float w=-q.z;float fade=1.-t/life;float r=max(e.w*.020*(.5+fade),w*uPx*2.4);q.xy+=position*r;vQ=position;float tw=t>life*.45?.45+.55*sin(uTime*30.+aB.x*90.):1.;vC=mix(vec3(1.,.95,.85),mix(c.rgb,e.rgb,step(.5,aB.y)),smoothstep(0.,.35,t))*fade*fade*tw*2.2;gl_Position=projectionMatrix*q;}`, fragmentShader: `${HEAD}in vec2 vQ;in vec3 vC;out vec4 o;void main(){float d=dot(vQ,vQ);if(d>1.)discard;float a=exp(-d*4.5)-.011;o=vec4(vC*a+vec3(1.)*max(vC.r,vC.g)*exp(-d*26.)*.7,1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5; this.mesh.visible = false;
  }
  fire(b: Burst) { const i = this.i++ % Fireworks.MOST; this.u.uAt.value[i].set(b.at.x, b.at.y, b.at.z, b.t); this.u.uC.value[i].set(...b.c, b.kind); this.u.uD.value[i].set(...b.c2, b.size); this.mesh.visible = true; this.last = b.t; }
  private last = -99; tidy(t: number) { if (this.mesh.visible && t - this.last > 4) this.mesh.visible = false; }
  clear() { this.u.uAt.value.forEach((v) => (v.w = -99)); this.mesh.visible = false; }
}
/** small lights that glow: lamps, sparks, diyas. [x, y, z, size, r, g, b, how much it flickers] */
export class Glows {
  readonly mesh: Mesh; private g = new InstancedBufferGeometry(); private a: InstancedBufferAttribute; private b: InstancedBufferAttribute; readonly u = { uAll: { value: 1 } }; n = 0;
  constructor(private most = 40) {
    quad(this.g); this.a = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.b = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.g.setAttribute("aA", this.a); this.g.setAttribute("aB", this.b); this.g.instanceCount = 0;
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}in vec2 position;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix;uniform float uTime,uAll;out vec2 q;out vec3 c;void main(){float f=1.-aB.w*(.5+.5*sin(uTime*9.+aA.x*31.+aA.z*17.)*sin(uTime*5.3+aA.y*23.));vec4 p=viewMatrix*vec4(aA.xyz,1.);p.xy+=position*aA.w;p.z+=aA.w>1.?0.:min(.35,aA.w*.5);q=position;c=aB.rgb*f*uAll;gl_Position=projectionMatrix*p;}`, fragmentShader: `${HEAD}in vec2 q;in vec3 c;out vec4 o;void main(){float d=dot(q,q);if(d>1.)discard;float a=pow(1.-d,3.)*.55+exp(-d*22.)*.9;o=vec4(c*a,1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  fill(list: number[][]) { const n = Math.min(this.most, list.length); for (let i = 0; i < n; i++) { this.a.set(list[i].slice(0, 4), i * 4); this.b.set(list[i].slice(4, 8), i * 4); } this.g.instanceCount = this.n = n; this.a.needsUpdate = this.b.needsUpdate = true; }
}
