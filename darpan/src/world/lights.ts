import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, type IUniform } from "three";
import { FOCUS, HEAD } from "../engine/glsl";

/* Lamps far away: strings of light over a square, windows on the other side of a lake. Out of focus each one is a disc. */
export type Far = { x: number; y: number; z: number; /** colour, already with its strength */ ink: [number, number, number]; size: number };
export class Lights {
  readonly mesh: Mesh; readonly u = { /** how bright all of them are, the time, how much they twinkle */ uAll: { value: { x: 1, y: 0, z: .3, w: 0 } } }; readonly on: InstancedBufferAttribute;
  constructor(list: Far[], focus: IUniform) {
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length;
    g.setAttribute("iAt", new InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => [l.x, l.y, l.z, l.size])), 4)); g.setAttribute("iInk", new InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => l.ink)), 3)); this.on = new InstancedBufferAttribute(new Float32Array(list.length).fill(1), 1); g.setAttribute("iOn", this.on);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...this.u, uFocus: focus } as never, transparent: true, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 201,
      vertexShader: `${HEAD}${FOCUS}in vec3 position,iInk;in vec4 iAt;in float iOn;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAll;out vec2 v;flat out vec4 vC;void main(){vec4 q=viewMatrix*vec4(iAt.xyz,1.);float z=-q.z,b=abs(blur(z)),r=iAt.w+b*.034*2./projectionMatrix[1][1]*z,k=iOn*uAll.x*(1.-uAll.z*(.5+.5*sin(uAll.y*(1.7+hash(iAt.xy)*3.)+iAt.x*40.)));vC=vec4(iInk*k*sq(iAt.w/r),b);v=position.xy*1.15;q.xy+=v*r;gl_Position=k<.002?vec4(0.,0.,-9.,1.):projectionMatrix*q;}`,
      fragmentShader: `${HEAD}in vec2 v;flat in vec4 vC;out vec4 o;void main(){float d=length(v),e=fwidth(d)*1.5,a=smoothstep(1.+e*.5,1.-e*.5-(1.-smoothstep(.02,.12,vC.w))*.6,d);a*=mix(1.,.72+.5*smoothstep(.55,.98,d),smoothstep(.05,.3,vC.w));o=vec4(vC.rgb*a,0.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  tick(t: number, much = 1) { const u = this.u.uAll.value; u.x = much; u.y = t; this.mesh.visible = much > .002; }
}
