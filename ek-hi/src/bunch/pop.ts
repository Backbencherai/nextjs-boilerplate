import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, Vector4 } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { random } from "./pack";

/* What is left of a balloon: a few scraps that fly apart, and fall. */
export class Scraps {
  readonly mesh: Mesh; readonly u = { uAt: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, 0, -99)) }, uCol: { value: Array.from({ length: 6 }, () => new Vector4()) } }; private i = 0; private last = -99;
  constructor(per = 15) {
    const g = new InstancedBufferGeometry(), rnd = random(31), n = per * 6, A = new Float32Array(n * 4), B = new Float32Array(n * 4); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -.7, .1, -.9, 1, -.2, .6, .9, -.7, .6]), 2)); g.setIndex([0, 1, 4, 1, 3, 4, 1, 2, 3]);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y); A.set([Math.cos(a) * r, y, Math.sin(a) * r, Math.floor(i / per)], i * 4); B.set([rnd(), rnd(), rnd(), rnd()], i * 4); } g.setAttribute("aA", new InstancedBufferAttribute(A, 4)); g.setAttribute("aB", new InstancedBufferAttribute(B, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 1);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec2 position;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uAt[6],uCol[6];uniform float uTime;out vec3 vN,vC;
void main(){int i=int(aA.w+.5);vec4 at=uAt[i];float t=uTime-at.w;if(t<0.||t>1.5){vN=vC=vec3(0.);gl_Position=vec4(2.);return;}float s=uCol[i].w,k=1.-exp(-t*9.);vec3 p=at.xyz+aA.xyz*s*(.75+k*(1.6+2.2*aB.x))+vec3(sin(t*6.+aB.y*9.)*.10*t,-2.6*t*t*(.5+.5*aB.z),cos(t*5.+aB.x*9.)*.10*t);
  float a=aB.x*6.28+t*(9.+9.*aB.y),b=aB.z*6.28+t*(7.+8.*aB.w);vec3 X=vec3(cos(a),sin(a)*.6,sin(a)*.8),Y=normalize(cross(X,vec3(sin(b),cos(b),.3)));vec2 q=position*s*(.20+.30*aB.w)*(1.-smoothstep(1.,1.5,t));q.x*=1.+.6*exp(-t*14.);p+=X*q.x+Y*q.y;vN=cross(X,Y);vC=uCol[i].rgb;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}in vec3 vN,vC;out vec4 o;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;o=vec4(film(vC*(around(N)*.9+uSunC*(.5*sat(dot(N,uSunDir))+.25)+uLampC*.2)),1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  burst(at: Vector3, r: number, c: readonly number[], t: number) { const i = this.i++ % 6; this.u.uAt.value[i].set(at.x, at.y, at.z, t); this.u.uCol.value[i].set(c[0], c[1], c[2], r); this.last = t; this.mesh.visible = true; }
  tidy(t: number) { if (this.mesh.visible && t - this.last > 1.6) this.mesh.visible = false; }
}
