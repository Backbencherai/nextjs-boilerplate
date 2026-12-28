import { CustomBlending, GLSL3, Mesh, OneFactor, OneMinusSrcColorFactor, PlaneGeometry, RawShaderMaterial, ZeroFactor } from "three";
import { HEAD } from "../engine/glsl";
import { U } from "../sky/mood";

/* Whoever looks into the sun sees more than the sun: a glow that lies over everything, and rays. */
export class Glare {
  readonly mesh: Mesh; readonly u = { uMuch: { value: 0 }, uWide: { value: 1 } };
  constructor() {
    this.mesh = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms: { ...U, ...this.u }, vertexShader: `in vec3 position;out vec2 v;flat out vec3 vS;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uSunDir;void main(){v=position.xy;vec4 s=projectionMatrix*viewMatrix*vec4(cameraPosition+uSunDir*900.,1.);vS=vec3(s.xy/max(s.w,1e-3),s.w>0.?1.:0.);gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `${HEAD}
in vec2 v;flat in vec3 vS;out vec4 o;uniform float uMuch,uWide,uTime;uniform vec3 uGlowC;
float beam(float a,float n,float f,float p){return pow(.5+.5*cos(a*n+f),p);}
void main(){vec2 p=(v-vS.xy)*vec2(uWide,1.)*.5;float r=length(p),a=atan(p.y,p.x),t=uTime*.02;float ray=.55*beam(a+t,5.,.7,16.)+.50*beam(a-t,8.,2.4,22.)+.34*beam(a+t*1.7,13.,4.1,24.)+.20*beam(a-t*2.,29.,1.3,12.);
  vec3 warm=uGlowC/max(max(uGlowC.r,uGlowC.g),max(uGlowC.b,1e-3)),c=mix(vec3(1.,.97,.90),warm,.30)*1.15*exp(-r*r*620.)+mix(vec3(1.,.95,.84),warm,.45)*.34/(1.+r*r*90.)+warm*(.17*exp(-r*2.4)+ray*.50*exp(-r*4.6)*smoothstep(.0,.09,r));o=vec4(c*uMuch*vS.z,0.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 90; this.mesh.visible = false;
  }
}
