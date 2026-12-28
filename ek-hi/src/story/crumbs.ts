import { BufferAttribute, GLSL3, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3 } from "three";
import { random } from "../bunch/pack";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { U } from "../sky/mood";
import { edge } from "./meadow";

/** earth and stones that fall when the piece of ground tears itself out */
export class Crumbs {
  readonly mesh: Mesh; readonly u = { uT: { value: -1 }, uFoggy: { value: 0 } };
  constructor(n = 520) {
    const b = new IcosahedronGeometry(1, 0), g = new InstancedBufferGeometry(), rnd = random(77), A = new Float32Array(n * 4), B = new Float32Array(n * 4); g.setAttribute("position", b.getAttribute("position") as BufferAttribute); g.setAttribute("normal", b.getAttribute("normal") as BufferAttribute);
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, e = edge(a), q = rnd(), r = 1.02 - .62 * q * q; A.set([Math.sin(a) * e[0] * r, -.12 - 3.1 * (1 - r) / .62 - .3 * rnd(), Math.cos(a) * e[1] * r + .35, rnd()], i * 4); B.set([.02 + .11 * Math.pow(rnd(), 3), rnd(), rnd(), rnd()], i * 4); }
    g.setAttribute("aA", new InstancedBufferAttribute(A, 4)); g.setAttribute("aB", new InstancedBufferAttribute(B, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 60);
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}in vec3 position,normal;in vec4 aA,aB;uniform mat4 projectionMatrix,viewMatrix;uniform float uT;out vec3 n;flat out float k;out float d;void main(){float t=uT-aA.w*2.6;k=aB.y;if(t<0.||t>3.2){n=vec3(0.);gl_Position=vec4(2.);return;}vec3 o=normalize(vec3(aA.x,0.,aA.z));float a=t*(3.+6.*aB.z)+aB.w*6.,c=cos(a),s=sin(a);vec3 p=position*aB.x*(1.+.4*vec3(aB.y,aB.z,aB.w));p.xy=mat2(c,s,-s,c)*p.xy;p.yz=mat2(c,-s,s,c)*p.yz;n=normal;n.xy=mat2(c,s,-s,c)*n.xy;n.yz=mat2(c,-s,s,c)*n.yz;p+=aA.xyz+o*(.3+1.1*aB.z)*t+vec3(0.,.5*aB.w*t-4.6*t*t,0.);vec4 e=viewMatrix*vec4(p,1.);d=length(e.xyz);gl_Position=projectionMatrix*e;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}in vec3 n;flat in float k;in float d;out vec4 o;uniform vec3 uLow;uniform float uFoggy;void main(){vec3 N=normalize(n);o=vec4(mix(film(mix(vec3(.16,.085,.045),vec3(.34,.25,.18),k*k)*(around(N)*.9+uSunC*sat(dot(N,uSunDir))*.8)),uLow,uFoggy*sat(d/45.)),1.);}` })); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  set(t: number, foggy = 0) { this.mesh.visible = t > 0 && t < 6; this.u.uT.value = t; this.u.uFoggy.value = foggy; }
}
