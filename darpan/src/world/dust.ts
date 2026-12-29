import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Vector3, Vector4, type IUniform } from "three";
import { FOCUS, HEAD } from "../engine/glsl";
import { random } from "../lib/random";

/* What hangs in the air of an old room. One only sees it where light falls through. */
export class Dust {
  readonly mesh: Mesh;
  readonly u = { uMin: { value: new Vector3(-1, 0, -1) }, uSpan: { value: new Vector3(2, 2, 2) }, uGo: { value: new Vector4(.012, .018, .008, 0) }, /** colour, and how large */ uInk: { value: new Vector4(1, .7, .4, .0011) }, /** a beam from here to there: where, and how wide it is at both ends. Zero width: everywhere */ uFrom: { value: new Vector4(0, 0, 0, 0) }, uTo: { value: new Vector4(0, 0, 0, 0) } };
  constructor(n: number, focus: IUniform, seed = 5) {
    const g = new InstancedBufferGeometry(), rnd = random(seed); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.setAttribute("iLuck", new InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4));
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...this.u, uFocus: focus } as never, transparent: true, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 205,
      vertexShader: `${HEAD}${FOCUS}in vec3 position;in vec4 iLuck;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uMin,uSpan;uniform vec4 uGo,uInk,uFrom,uTo;out vec2 v;flat out vec3 vC;
void main(){float t=uGo.w,s=1.+iLuck.w*17.;vec3 w=vec3(sin(t*.21*s+iLuck.x*40.),sin(t*.17*s+iLuck.y*40.),cos(t*.19*s+iLuck.z*40.))*.035,p=uMin+mod(iLuck.xyz*uSpan+uGo.xyz*t*(.4+iLuck.w)+w,uSpan);
  vec3 e=abs((p-uMin)/uSpan-.5)*2.;float in_=smoothstep(1.,.85,max(e.x,max(e.y,e.z)));if(uFrom.w+uTo.w>0.){vec3 d=uTo.xyz-uFrom.xyz;float k=clamp(dot(p-uFrom.xyz,d)/dot(d,d),0.,1.),r=length(p-uFrom.xyz-d*k)/mix(uFrom.w,uTo.w,k);in_*=smoothstep(1.,.8,r)*pow(uTo.w/mix(uFrom.w,uTo.w,k),1.4)*.35;}
  vec4 q=viewMatrix*vec4(p,1.);float b=abs(blur(-q.z)),r=uInk.w*(.6+iLuck.w*.9)*(1.+b*13.)*max(1.,-q.z*.7);vC=uInk.rgb*in_*(.25+.75*pow(.5+.5*sin(t*(1.3+iLuck.w*3.)+iLuck.x*90.),3.))/sq(1.+b*7.);v=position.xy;q.xy+=v*r;gl_Position=max(vC.r,vC.b)<.004?vec4(0.,0.,-9.,1.):projectionMatrix*q;}`,
      fragmentShader: `${HEAD}in vec2 v;flat in vec3 vC;out vec4 o;void main(){float d=length(v),a=smoothstep(1.,.55,d);o=vec4(vC*a,a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) { this.u.uMin.value.set(x0, y0, z0); this.u.uSpan.value.set(x1 - x0, y1 - y0, z1 - z0); return this; }
  ink(r: number, g: number, b: number, size = this.u.uInk.value.w) { this.u.uInk.value.set(r, g, b, size); return this; }
  tick(t: number) { this.u.uGo.value.w = t; }
}
