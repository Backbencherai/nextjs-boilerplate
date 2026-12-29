import { BufferAttribute, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import type { Garden } from "./garden";

/* Petals of a lotus that swim on the water like small boats. */
const NU = 8, NV = 15;
export class Petals {
  readonly mesh: Mesh; /** where, how large */ readonly at: Float32Array; /** turned, tilted, how pink, – */ readonly how: Float32Array; private g = new InstancedBufferGeometry(); readonly u = { uMuch: { value: 1 } };
  constructor(garden: Garden, readonly many: number) {
    const P: number[] = [], I: number[] = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) P.push((i / NU) * 2 - 1, j / NV, 0); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    this.g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); this.g.setIndex(I); this.at = new Float32Array(many * 4); this.how = new Float32Array(many * 4); this.g.setAttribute("aAt", new InstancedBufferAttribute(this.at, 4).setUsage(DynamicDrawUsage)); this.g.setAttribute("aHow", new InstancedBufferAttribute(this.how, 4).setUsage(DynamicDrawUsage)); this.g.instanceCount = many;
    this.mesh = new Mesh(this.g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;in vec3 position;in vec4 aAt,aHow;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN;out vec2 vP;out float vZ;flat out float vPink;
vec3 lie(vec2 p){float v=p.y,w=.255*pow(max(sin(3.14159*pow(v,.70)),0.),.82);float x=p.x*w;return vec3(x,.62*x*x/(w+.05)+.62*pow(max(v-.42,0.),2.)+.30*pow(max(.30-v,0.),2.),(v-.46));}
void main(){vec2 p=position.xy;vec3 a=lie(p),dx=lie(p+vec2(.02,0.))-lie(p-vec2(.02,0.)),dy=lie(vec2(p.x,min(p.y+.02,.995)))-lie(vec2(p.x,max(p.y-.02,.005)));vec3 n=normalize(cross(dy,dx)+vec3(0.,1e-5,0.));float c=cos(aHow.x),s=sin(aHow.x),t=aHow.y;mat3 T=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,t,0.,-t,1.,0.,0.,0.,1.);vW=aAt.xyz+T*a*aAt.w;vN=T*n;vP=p;vPink=aHow.z;vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}in vec3 vW,vN;in vec2 vP;in float vZ;flat in float vPink;out vec4 o;uniform vec3 uEye;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float x=abs(vP.x),y=vP.y,vein=.5+.5*sin(vP.x*34.+sin(y*7.)*1.2),tip=smoothstep(.30,1.,y+x*.10);vec3 c=mix(vec3(.95,.80,.78),mix(vec3(.90,.36,.50),vec3(.86,.18,.36),vPink),tip*(.70+.30*vPink));c=mix(c,vec3(.96,.86,.62),smoothstep(.16,0.,y)*.7);c*=1.-.10*vein*(1.-y*.5);c*=c*.45+.55;
  float k=max(dot(n,uKey),0.),b=max(dot(-n,uKey),0.),s=max(dot(-n,uSun),0.)+.5*max(dot(n,uSun),0.);vec3 q=c*(fill(n)*.85+fill(-n)*.25+uKeyC*(k*.30+b*.16)+uSunC*s*.14);vec3 h=normalize(uKey+v);q+=uKeyC*pow(max(dot(n,h),0.),38.)*.05;q*=.80+.20*smoothstep(0.,.05,vW.y);o=vec4(q,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  set(i: number, x: number, y: number, z: number, size: number, turn: number, tilt: number, pink: number) { this.at.set([x, y, z, size], i * 4); this.how.set([turn, tilt, pink, 0], i * 4); }
  lay(n = this.many) { (this.g.getAttribute("aAt") as InstancedBufferAttribute).needsUpdate = true; (this.g.getAttribute("aHow") as InstancedBufferAttribute).needsUpdate = true; this.g.instanceCount = n; }
}
