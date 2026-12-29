import { CustomBlending, GLSL3, Mesh, OneFactor, PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor, type Texture } from "three";
import { FOCUS, GARDEN, HEAD } from "../engine/glsl";
import type { Garden } from "./garden";

/* The skin of the pond. Rings run over it from wherever something has touched it; the garden stands upside down in it, and just
   under it there can be a photo, which only becomes clear when the water is still. */
const RINGS = 8;
export class Pond {
  readonly mesh: Mesh; private next = 0;
  readonly u = { /** where, when, how strong */ uRings: { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0)) }, uAge: { value: 0 }, /** how restless it is, the light in it, how much garden it mirrors, how far one sees it */ uCalm: { value: new Vector4(.2, 1, 1, 9) }, uDeep: { value: new Vector3(.010, .026, .022) },
    uPhoto: { value: null as Texture | null }, /** its middle and half its size on the water; how much of it, its light, how deep */ uSpot: { value: new Vector4(0, 0, 1, .6) }, uPic: { value: new Vector4(0, 1, .10, 0) }, uCut: { value: new Vector4(0, 0, 1, 1) }, uTilt: { value: new Vector2(1, 0) } };
  constructor(garden: Garden) {
    const g = new PlaneGeometry(2, 2, 1, 1); this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, uniforms: { ...garden.u, ...this.u }, vertexShader: `precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec4 uCalm;uniform vec3 uEye;out vec3 vW;out float vZ;void main(){vW=vec3(uEye.x+position.x*uCalm.w,0.,uEye.z+position.y*uCalm.w);vec4 e=viewMatrix*vec4(vW,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `${HEAD}${GARDEN}${FOCUS}in vec3 vW;in float vZ;out vec4 o;uniform vec3 uEye,uDeep;uniform vec4 uRings[${RINGS}],uCalm,uSpot,uPic,uCut;uniform vec2 uTilt;uniform float uAge;uniform sampler2D uPhoto;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
/** slope of the water */
vec2 slope(vec2 p){vec2 s=vec2(0.);for(int i=0;i<${RINGS};i++){vec4 r=uRings[i];float a=uAge-r.z;if(a<0.||a>7.||r.w==0.)continue;vec2 d=p-r.xy;float l=length(d)+1e-4,front=a*.46,w=.075+a*.030,x=(l-front)/w;if(abs(x)>4.)continue;float e=exp(-x*x*.55)*exp(-a*.62)/(.35+l*1.5);s+=d/l*cos(x*4.6)*e*r.w;}
  float t=uAge*.35;vec2 q=p*1.7;const float e=.06;float a=n2(q+vec2(t,t*.6)),b=n2(q+vec2(e+t,t*.6)),c=n2(q+vec2(t,e+t*.6));vec2 k=vec2(b-a,c-a)/e;q=p*4.3+7.;a=n2(q-vec2(t*1.3,t*.2));b=n2(q+vec2(e,0.)-vec2(t*1.3,t*.2));c=n2(q+vec2(0.,e)-vec2(t*1.3,t*.2));k+=vec2(b-a,c-a)/e*.6;return s+k*uCalm.x*.055;}
void main(){vec3 V=normalize(uEye-vW);float far=length(vW.xz-uEye.xz);vec2 s=slope(vW.xz)/(1.+far*.12);vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),.004),F=.02+uPic.w+(.98-uPic.w)*pow(1.-nv,5.),seen=0.;vec3 r=reflect(-V,N);r.y=abs(r.y);float lod=clamp(1.2+log2(1.+far)*.7,0.,4.);
  vec3 c=uDeep*(fill(vec3(0.,1.,0.))*1.2+uKeyC*.1)*uCalm.y;
  if(uPic.x>0.){vec3 w=refract(-V,N,.75);vec2 q=vW.xz+w.xz/max(-w.y,.2)*uPic.z-uSpot.xy;q=vec2(dot(q,uTilt),dot(q,vec2(-uTilt.y,uTilt.x)));vec2 t=q/uSpot.zw;vec2 e=t*t;float in_=smoothstep(1.,.62,pow(e.x*e.x+e.y*e.y,.25));if(in_>0.){seen=in_*uPic.x;vec2 p=t*vec2(.5,.5)+.5;vec3 z=texture(uPhoto,vec2(uCut.x+p.x*uCut.z,1.-(uCut.y+p.y*uCut.w))).rgb;c=mix(c,z*z*(.6+.4*z)*uPic.y,in_*uPic.x);}}
  c=mix(c,min(sharp(r,lod),vec3(12.)),clamp(F*uCalm.z*(1.-.78*seen),0.,1.));float d=max(dot(r,uSun),0.);c+=uSunC*F*(pow(d,900.)*60.+pow(d,60.)*.5)*uCalm.z;d=max(dot(r,uKey),0.);c+=uKeyC*F*(pow(d,500.)*6.+uPic.w*6.*pow(d,7.));
  o=vec4(c,blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0;
  }
  /** something touches the water here */
  ring(x: number, z: number, strong: number, at = this.u.uAge.value) { this.u.uRings.value[this.next].set(x, z, at, strong); this.next = (this.next + 1) % RINGS; }
}
