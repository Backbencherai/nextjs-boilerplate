import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Vector4, type IUniform } from "three";
import { DEEP, FOCUS, HEAD } from "../engine/glsl";

import FIRE from "./fire.glsl?raw";

/** a flame and a match, drawn. The same words light the very first page (see vite.config.ts) */
export { FIRE };
const VERT = /* glsl */ `precision highp float;${DEEP}in vec3 position;in vec4 iAt,iBurn;in float iSeed;uniform mat4 projectionMatrix,viewMatrix;out vec2 v;out float z;flat out vec4 vBurn;flat out float vSeed;void main(){vBurn=iBurn;vSeed=iSeed;v=vec2(position.x*1.9,position.y*1.9+.45);vec4 p=viewMatrix*vec4(iAt.xyz-vec3(0.,0.,uDeep.x),1.);vec2 up=normalize((mat3(viewMatrix)*vec3(0.,1.,0.)).xy);p.xy+=(vec2(up.y,-up.x)*v.x+up*v.y)*iAt.w;z=-p.z;gl_Position=iBurn.w<.003?vec4(0.,0.,-9.,1.):projectionMatrix*p;}`;
/** so many flames, each with its own life */
export class Flames {
  readonly mesh: Mesh; private readonly at: InstancedBufferAttribute; private readonly burn: InstancedBufferAttribute; private readonly geo = new InstancedBufferGeometry();
  readonly u = { uT: { value: 0 }, /** how bright they are drawn */ uLoud: { value: 1 } };
  constructor(readonly n: number, focus: IUniform, deep: IUniform = { value: new Vector4(0, 99, 0, 0) }) {
    const g = this.geo; g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; this.at = new InstancedBufferAttribute(new Float32Array(n * 4), 4); this.burn = new InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute("iAt", this.at); g.setAttribute("iBurn", this.burn); g.setAttribute("iSeed", new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 3.71) % 17), 1));
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: `${HEAD}${DEEP}${FIRE}${FOCUS}in vec2 v;in float z;flat in vec4 vBurn;flat in float vSeed;out vec4 o;uniform float uT,uLoud;void main(){vec4 f=flame(v,vBurn.xy,vBurn.z,vBurn.w,uT+vSeed);o=vec4(aged(f.rgb*uLoud),clamp(f.a*7.,0.,1.));z;}`, uniforms: { ...this.u, uFocus: focus, uDeep: deep } as never, transparent: true, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 205 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
  }
  /** x, y, z of the wick, how large; how it leans, how high it burns, how strong */
  set(i: number, x: number, y: number, z: number, size: number, lean = 0, bow = 0, tall = 1, w = 1) { this.at.setXYZW(i, x, y, z, size); this.burn.setXYZW(i, lean, bow, tall, w); this.at.needsUpdate = this.burn.needsUpdate = true; }
}
/** how a flame trembles: around 1. Every seed is another flame */
export const tremble = (t: number, seed = 0) => 1 + .045 * Math.sin(t * 7.3 + seed) * Math.sin(t * 2.9 + seed * 2.1) + .030 * Math.sin(t * 13.7 + seed * 1.3) * Math.sin(t * 1.7 + seed) + .018 * Math.sin(t * 23.1 + seed * .7);
