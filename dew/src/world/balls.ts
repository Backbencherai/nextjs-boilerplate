import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Vector3 } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import type { Garden } from "./garden";
import { WATER } from "./water";

/* Many small round drops: on the lotus leaf, in the air after a splash, as rain. Each is a polygon exactly around its outline;
   inside it the light goes through a real ball. */
export class Balls {
  readonly mesh: Mesh; readonly at: Float32Array; /** how long it is drawn by its speed (rain) */ readonly go: Float32Array; private g = new InstancedBufferGeometry(); readonly u = { uMid: { value: new Vector3() }, uDark: { value: 1 }, /** rain in front of many lights: each drop holds some of them */ uLit: { value: new Vector3() } };
  constructor(garden: Garden, readonly many: number, corners = 14) {
    const E = corners, ring = [0, 0, 0], fan: number[] = []; for (let i = 0; i < E; i++) { const a = (i / E) * Math.PI * 2; ring.push(Math.cos(a), Math.sin(a), 1 / Math.cos(Math.PI / E)); fan.push(0, i + 1, ((i + 1) % E) + 1); } this.g.setAttribute("position", new BufferAttribute(new Float32Array(ring), 3)); this.g.setIndex(fan); this.at = new Float32Array(many * 4); this.go = new Float32Array(many * 3); this.g.setAttribute("aAt", new InstancedBufferAttribute(this.at, 4).setUsage(DynamicDrawUsage)); this.g.setAttribute("aGo", new InstancedBufferAttribute(this.go, 3).setUsage(DynamicDrawUsage)); this.g.instanceCount = many;
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;in vec3 position,aGo;in vec4 aAt;uniform vec3 uMid,uEye;uniform mat4 viewMatrix,projectionMatrix;out vec3 vP;flat out vec3 vA;out float vZ;
void main(){float r=aAt.w;if(r<1e-6){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 c=uMid+aAt.xyz,a=(uEye-c)/r;float l=dot(a,a);vec3 A=a/sqrt(l),X=normalize(cross(abs(A.y)<.98?vec3(0.,1.,0.):vec3(1.,0.,0.),A)),Y=cross(A,X);vP=a/l+(X*position.x+Y*position.y)*position.z*sqrt(max(0.,1.-1./l));vA=a;vec3 w=vP;float s=length(aGo);if(s>1e-4){vec3 d=aGo/s;w+=d*dot(w,d)*s;}vec4 e=viewMatrix*vec4(c+w*r,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${WATER}in vec3 vP;flat in vec3 vA;in float vZ;out vec4 o;uniform float uDark;uniform vec3 uLit;void main(){vec3 rd=normalize(vP-vA);float b=dot(vA,rd),D=b*b-dot(vA,vA)+1.;vec3 q=normalize(vA+rd*(-b-sqrt(max(D,0.))));float px=length(fwidth(vP))*.7,lod=clamp(log2(px*90.),0.,6.),F;vec3 k=skinOf(rd,q,px,max(1.5,lod),F,uKey);vec3 c=(inside(rd,q,q,lod,0.)*(1.-F)+k)*uDark;if(uLit.x>0.){float e=1.-sat(dot(q,-rd));c+=uLit*(.10+.9*smoothstep(.25,.62,e)*smoothstep(.98,.70,e)*(.35+.65*smoothstep(.2,-.7,q.y))+1.5*smoothstep(.30,.0,length(q.xy-vec2(-.25,.42))));}o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  set(i: number, x: number, y: number, z: number, r: number) { const { at } = this; at[i * 4] = x; at[i * 4 + 1] = y; at[i * 4 + 2] = z; at[i * 4 + 3] = r; }
  /** after everything has moved */
  lay(n = this.many) { (this.g.getAttribute("aAt") as InstancedBufferAttribute).needsUpdate = true; (this.g.getAttribute("aGo") as InstancedBufferAttribute).needsUpdate = true; this.g.instanceCount = n; }
}
