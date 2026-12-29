import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Vector3, Vector4 } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import type { Garden } from "./garden";
import { CAUSTIC } from "./leaf";

/* A lotus leaf, a shallow bowl that is 1 wide from its middle to its rim. Water cannot hold on to it: it is covered with wax in
   such tiny bumps that every drop lies on air. */
const Z = (x: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), e = Math.min(1, Math.max(0, (r - .86) / .14)); return .15 * Math.pow(r, 1.8) - .026 * Math.exp(-((r / .09) ** 2)) + .046 * (Math.sin(3 * a + .6) * .5 + Math.sin(5 * a + 2.1) * .3 + Math.sin(8 * a + 4) * .2) * Math.pow(r, 3.2) - .030 * e * e; };
export class Pad {
  readonly mesh: Mesh; readonly u = { /** the drops that lie on it: where, how large */ uDrops: { value: Array.from({ length: 10 }, () => new Vector4(0, 0, 0, 0)) } };
  constructor(garden: Garden) {
    const R = 46, A = 200, P = new Float32Array((R * A + 1) * 3), I: number[] = []; for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const r = Math.pow((i + 1) / R, .9), a = (j / A) * Math.PI * 2, q = r * (1 + .03 * Math.sin(4 * a + .4) + .018 * Math.sin(9 * a + 1.7)); P.set([q * Math.cos(a), 0, q * Math.sin(a)], (1 + i * A + j) * 3); } for (let j = 0; j < A; j++) { const n = (j + 1) % A; I.push(0, 1 + n, 1 + j); for (let i = 0; i < R - 1; i++) { const a = 1 + i * A + j, b = 1 + i * A + n; I.push(a, b, a + A, b, b + A, a + A); } } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setIndex(I);
    const BOWL = `float padY(vec2 p){float r=length(p)+1e-5,a=atan(p.y,p.x),e=clamp((r-.86)/.14,0.,1.);return .15*pow(r,1.8)-.026*exp(-r*r/.0081)+.046*(sin(3.*a+.6)*.5+sin(5.*a+2.1)*.3+sin(8.*a+4.)*.2)*pow(r,3.2)-.030*e*e;}`;
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW;out float vZ;${BOWL}void main(){vW=vec3(position.x,padY(position.xz),position.z);vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}${CAUSTIC}${BOWL}in vec3 vW;in float vZ;out vec4 o;uniform vec3 uEye;uniform vec4 uDrops[10];
// veins run out from the middle and fork, and fork again
float veins(vec2 p,out float side){float r=length(p),a=atan(p.y,p.x)*21./6.28318+.04*sin(r*9.),d=(fract(a)-.5)*6.28318/21.;float s=sign(d);d=abs(d);float f1=clamp((r-.34)*.30,0.,.075);d-=f1;s*=sign(d);d=abs(d);float f2=clamp((r-.62)*.28,0.,.037);d-=f2;s*=sign(d);side=s;return abs(d)*r;}
float speck(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec2 p=vW.xz;const float e=.004;float y=padY(p);vec3 G=normalize(vec3(y-padY(p+vec2(e,0.)),e,y-padY(p+vec2(0.,e))));vec3 V=normalize(uEye-vW);if(dot(V,G)<0.)G=-G;
  float s,d=veins(p,s),r=length(p),w=mix(.0065,.0016,sqrt(r)),px=length(fwidth(p)),v=smoothstep(w+px,w*.3,d),soft_=exp(-d*d/(w*w*30.)),fine=1.-smoothstep(.002,.012,px);
  vec2 t=normalize(vec2(-p.y,p.x));float grain=speck(p*420.)-.5,grain2=speck(p*150.+7.)-.5,blot=speck(p*7.)*.6+speck(p*19.)*.4;vec3 N=normalize(G+vec3(t.x,0.,t.y)*s*soft_*.30*smoothstep(.04,.34,r)+vec3(grain,0.,grain2)*.20*fine);
  vec3 a=mix(vec3(.030,.092,.050),vec3(.052,.128,.060),blot)*(1.+(grain+grain2)*.30*fine);a=mix(a,vec3(.135,.215,.110),v*.65);float rim=smoothstep(.93,1.02,r);a=mix(a,vec3(.16,.13,.05),rim*.5);
  // the drops: their shadow, the light they gather, and the dark place right under them
  float key=1.,shade=1.;vec3 L=normalize(vec3(uKey.x,uKey.z,uKey.y));for(int i=0;i<10;i++){vec4 q=uDrops[i];if(q.w<=0.)continue;vec2 k=(p-q.xz)/q.w;float l=length(k);if(l<3.4){key*=mix(1.,caustic(k*.93,L),smoothstep(3.3,2.3,l));shade*=1.-.62*smoothstep(1.25,.35,l);}}
  vec3 c=a*(uKeyC*max(dot(N,uKey),0.)*.32*min(key,5.)+fill(N)*.95*shade)+a*vec3(.9,1.3,.35)*(uSunC*max(-dot(G,uSun),0.)*.25+fill(-G)*.35*shade);
  // a breath of wax: seen flat it is almost white
  float nv=max(dot(N,V),0.);c+=fill(normalize(N+vec3(0.,.4,0.)))*pow(1.-nv,3.2)*.20*shade;vec3 h=normalize(uKey+V);c+=uKeyC*pow(max(dot(N,h),0.),22.)*.030*min(key,1.);h=normalize(uSun+V);c+=uSunC*pow(max(dot(N,h),0.),14.)*.05;
  // very small drops lie everywhere like dust and sparkle
  vec2 id=floor(p*64.);vec3 z=hash3(id.x*7.13+id.y*311.7);vec2 c0=(id+.25+.5*z.xy)/64.,fl=normalize(V.xz+1e-4);float R=.0007+.0030*pow(z.z,9.);vec2 k=(p-c0)/R;k-=fl*dot(k,fl)*(1.-max(nv,.34));float dd=length(k);float near_=1.-smoothstep(.10,.38,abs(blur(vZ)));if(z.z>.55&&dd<2.&&near_>0.){float in_=smoothstep(1.,1.-px/R,dd)*near_;c=mix(c*(1.-.45*smoothstep(1.9,1.,length(k+L.xy*.5))),a*(uKeyC*.55+fill(G)*1.4)*(.55+.75*smoothstep(.9,-.5,dot(k,L.xy))),in_);c+=uKeyC*in_*smoothstep(.34+px/R,.10,length(k-L.xy*.45))*1.6;}
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  height(x: number, z: number) { return Z(x, z); }
  /** straight up from the leaf at a place */
  up(x: number, z: number, out = new Vector3()) { const e = .01, y = Z(x, z); return out.set(y - Z(x + e, z), e, y - Z(x, z + e)).normalize(); }
  /** the darker places under the drops. i: 0 to 9 */
  under(i: number, x: number, y: number, z: number, r: number) { this.u.uDrops.value[i].set(x, y, z, r); }
}
