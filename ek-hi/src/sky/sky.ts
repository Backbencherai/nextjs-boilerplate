import { GLSL3, LinearFilter, Mesh, PlaneGeometry, RawShaderMaterial, Vector3, Vector4, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U, type Name } from "./mood";

/* The sky: panoramas that studio/skies.py has computed, all from the same place, so that one time of day can melt into
   another. In front of them the disc of the sun, stars, and a full moon. */
export type Panos = Partial<Record<Name, Texture>>;
/** what a panorama covers, in degrees */
export const PANO = /* glsl */ `vec2 where_(vec3 d){float y=atan(d.x,-d.z)*57.29578;y=y>99.5?199.-y:y<-99.5?-199.-y:y;return clamp(vec2((y+100.)/200.,(asin(clamp(d.y,-1.,1.))*57.29578+3.)/65.),vec2(.002),vec2(.998));}
vec3 pano(vec3 d){d.y=max(d.y,.004);vec2 q=where_(d);vec3 c=textureLod(uA,q,0.).rgb;return uMix>.001?mix(c,textureLod(uB,q,0.).rgb,uMix):c;}
`;
export class Sky {
  readonly mesh: Mesh; private m: RawShaderMaterial; readonly panos: Panos = {};
  readonly u = { uA: { value: null as Texture | null }, uB: { value: null as Texture | null }, uMix: { value: 0 }, /** direction, and how bright */ uMoon: { value: new Vector4(0, 0, 0, 0) }, uDim: { value: 1 }, /** everything as pale as the air below */ uHaze: { value: 0 }, uSunny: { value: 1 }, uSunAt: { value: new Vector3() }, /** the face of the moon */ uMoonPic: { value: null as Texture | null }, uMoonOn: { value: 0 } };
  constructor() {
    this.m = new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: { ...U, uLens: lens, ...this.u }, vertexShader: `in vec3 position;out vec3 vD;uniform mat4 projectionMatrixInverse_,viewInv;void main(){vec4 p=projectionMatrixInverse_*vec4(position.xy,1.,1.);vD=mat3(viewInv)*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}`, fragmentShader: `${HEAD}${LENS}
in vec3 vD;out vec4 o;uniform sampler2D uA,uB;uniform float uMix,uStars,uTime,uSunny,uDim,uHaze,uDisc;uniform vec3 uSunAt,uGlowC,uLow;uniform vec4 uMoon;uniform sampler2D uMoonPic;uniform float uMoonOn;
${PANO}
void main(){
  vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.))*57.29578;vec3 c=pano(d);
  if(uStars>.001&&el>-.5){float sky=smoothstep(.30,.08,dot(c,vec3(.3,.5,.2)))*smoothstep(0.,9.,el);if(sky>0.)for(int l=0;l<2;l++){float g=l==0?150.:310.;vec3 p=d*g,i=floor(p);vec3 h=hash3(i.x+i.y*157.+i.z*113.+float(l)*91.);vec3 s=normalize(i+.2+.6*h);float r=distance(s,d)*g,b=h.x*h.x*h.x;float tw=.7+.3*sin(uTime*(1.+3.*h.y)+h.z*40.);c+=uStars*sky*step(l==0?.80:.86,h.z)*(l==0?.10+1.5*b*b*b:.34*b*b+.05)*tw*smoothstep(.34,.0,r)*mix(vec3(1.,.86,.7),vec3(.75,.86,1.),h.y);}}
  if(uMoon.w>.001){vec3 m=normalize(uMoon.xyz);float a=dot(d,m);float r=acos(clamp(a,-1.,1.))*57.29578;vec3 R=normalize(cross(vec3(0.,1.,0.),m)),T=cross(m,R);vec2 g=vec2(dot(d,R),dot(d,T))*57.29578/1.9;float disc=smoothstep(1.012,.985,length(g));vec3 face=uMoonOn>.5?texture(uMoonPic,g/2.06*vec2(1.,-1.)+.5).rgb:vec3(.9);c=mix(c,min(face*vec3(1.16,1.13,1.06),vec3(1.)),disc*uMoon.w);c+=uMoon.w*(vec3(.50,.62,.90)*.36*exp(-r*.55)+vec3(.30,.40,.68)*.18*exp(-r*.12))*(1.-disc);}
  float ca=dot(d,uSunAt),s=max(ca,0.);float deg=acos(clamp(ca,-1.,1.))*57.29578;float K=pow(s,14.)*.16+exp(-deg*.22)*.30+exp(-deg*1.1)*.55;c+=uGlowC*min(uSunny,1.)*K*(1.-.55*c);if(uSunny>1.)c=1.-(1.-min(c,vec3(1.)))*exp(-mix(uGlowC,vec3(1.,.94,.84),.45)*(uSunny-1.)*(K+.30*pow(s,5.))*1.6);c=mix(c,vec3(1.,.985,.94),min(1.,uDisc*uSunny)*smoothstep(1.15,.55,deg));
  c=mix(c,uLow,uHaze);c*=uDim;c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/170.;o=vec4(c,melt(1e5));
}` });
    Object.assign(this.m.uniforms, { projectionMatrixInverse_: { value: null }, viewInv: { value: null } });
    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
    this.mesh.onBeforeRender = (_, __, cam) => { this.m.uniforms.projectionMatrixInverse_.value = cam.projectionMatrixInverse; this.m.uniforms.viewInv.value = cam.matrixWorld; this.m.uniformsNeedUpdate = true; };
  }
  moon(t: Texture) { this.u.uMoonPic.value = t; this.u.uMoonOn.value = 1; }
  has(n: Name) { return !!this.panos[n]; }
  add(n: Name, t: Texture) { t.minFilter = LinearFilter; t.generateMipmaps = false; this.panos[n] = t; }
  /** which two panoramas, and how far from one to the other */
  show(a: Name, b: Name = a, t = 0) { const A = this.panos[a] ?? this.panos[b] ?? null, B = this.panos[b] ?? A; this.u.uA.value = A; this.u.uB.value = B; this.u.uMix.value = A === B ? 0 : t; }
}
