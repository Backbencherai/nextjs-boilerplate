import { GLSL3, LinearFilter, Mesh, PlaneGeometry, RawShaderMaterial, Vector3, Vector4, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { U, type Name } from "./mood";

/* The sky: photographs of clouds that studio/sky.c has painted, all taken from the same place, so that one time of day can
   melt into another. Behind them stars and a moon, in front of them mist and lightning. */
export type Panos = Partial<Record<Name, Texture>>;
export class Sky {
  readonly mesh: Mesh; private m: RawShaderMaterial; readonly panos: Panos = {};
  readonly u = {
    uA: { value: null as Texture | null }, uB: { value: null as Texture | null }, uMix: { value: 0 }, /** 0 the photograph, 1 only mist */ uMist: { value: 0 }, uTop: { value: new Vector3(.70, .78, .90) }, uMid: { value: new Vector3(.985, .915, .865) }, uFoot: { value: new Vector3(.93, .89, .86) },
    uMoon: { value: new Vector4(0, 0, 0, 0) }, /** three places where lightning lights up the clouds */ uBolt: { value: new Vector3() }, uBolts: { value: null as Texture | null }, uSunny: { value: 0 }, uTurn: { value: 0 }, uDim: { value: 1 }, uHaze: { value: 0 },
  };
  constructor() {
    this.m = new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, uniforms: { ...U, ...this.u }, vertexShader: `in vec3 position;out vec3 vD;uniform mat4 projectionMatrixInverse_,viewInv;void main(){vec4 p=projectionMatrixInverse_*vec4(position.xy,1.,1.);vD=mat3(viewInv)*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}`, fragmentShader: `${HEAD}
in vec3 vD;out vec4 o;uniform sampler2D uA,uB,uBolts;uniform float uMix,uMist,uStars,uTime,uSunny,uTurn,uDim,uHaze;uniform vec3 uTop,uMid,uFoot,uSunDir,uGlow,uLow,uBolt;uniform vec4 uMoon;
vec2 place(vec3 d){float y=atan(d.x,-d.z)*57.29578+uTurn;y=y>180.?y-360.:y<-180.?y+360.:y;y=abs(y)>90.?sign(y)*(180.-abs(y)):y;return vec2((y+100.)/200.,(asin(clamp(d.y,-1.,1.))*57.29578+40.)/85.);}
void main(){
  vec3 d=normalize(vD);vec2 q=place(d);float el=asin(clamp(d.y,-1.,1.))*57.29578;vec2 t=clamp(q,vec2(.002),vec2(.998));vec3 c=textureLod(uA,t,0.).rgb;if(uMix>.001)c=mix(c,textureLod(uB,t,0.).rgb,uMix);
  c=mix(c,uLow,smoothstep(-27.,-39.,el));
  if(uStars>.001&&el>-2.){float sky=smoothstep(.20,.05,dot(c,vec3(.3,.5,.2)));if(sky>0.){vec3 p=d*150.,i=floor(p);vec3 h=hash3(i.x+i.y*157.+i.z*113.);vec3 s=normalize(i+.2+.6*h);float r=distance(s,d)*150.,b=h.x*h.x*h.x;float tw=.7+.3*sin(uTime*(1.+3.*h.y)+h.z*40.);c+=uStars*sky*step(.55,h.z)*(.15+1.6*b*b)*tw*smoothstep(.34,.0,r)*mix(vec3(1.,.86,.7),vec3(.75,.86,1.),h.y);}}
  if(uMoon.w>.001){vec3 m=normalize(uMoon.xyz);float a=dot(d,m);float r=acos(clamp(a,-1.,1.))*57.29578;vec3 R=normalize(cross(vec3(0.,1.,0.),m)),T=cross(m,R);vec2 g=vec2(dot(d,R),dot(d,T))*57.29578/1.55;float disc=smoothstep(1.03,.97,length(g));float n=.0;vec2 z=g*1.7+3.;n+=.55*sin(z.x*2.1+sin(z.y*1.7))*sin(z.y*2.3+1.);n+=.35*sin(z.x*4.3+z.y*1.1)*sin(z.y*4.9+z.x*2.1);float dark=smoothstep(-.1,.75,n)*.22;c=mix(c,vec3(1.,.985,.93)*(1.-dark),disc*uMoon.w);c+=uMoon.w*(vec3(.50,.62,.90)*.34*exp(-r*.62)+vec3(.30,.40,.68)*.16*exp(-r*.13))*(1.-disc);}
  float s=max(dot(d,uSunDir),0.);c+=uGlow*uSunny*(pow(s,18.)*.22+pow(s,140.)*.45+pow(s,2600.)*1.4)*(1.-.6*c);
  if(uBolt.x+uBolt.y+uBolt.z>.001){vec3 f=vec3(texture(uBolts,vec2(q.x,q.y/3.+.6667)).r,texture(uBolts,vec2(q.x,q.y/3.+.3333)).r,texture(uBolts,vec2(q.x,q.y/3.)).r);f*=f;float b=dot(f,uBolt);c+=vec3(.74,.82,1.)*b*(1.-c*.7)+vec3(.05,.06,.08)*dot(uBolt,vec3(.33));}
  if(uMist>.001){float h=smoothstep(-6.,42.,el);vec3 m=mix(mix(uFoot,uMid,smoothstep(-14.,3.,el)),uTop,h*h*(3.-2.*h));m+=vec3(.30,.20,.12)*(pow(s,5.)*.35+pow(s,60.)*.35)+vec3(.32,.28,.20)*pow(s,900.);c=mix(c,m,uMist);}
  c=mix(c,uLow,uHaze);
  c*=uDim;c+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/160.;o=vec4(c,1.);
}` });
    Object.assign(this.m.uniforms, { projectionMatrixInverse_: { value: null }, viewInv: { value: null } });
    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
    this.mesh.onBeforeRender = (_, __, cam) => { this.m.uniforms.projectionMatrixInverse_.value = cam.projectionMatrixInverse; this.m.uniforms.viewInv.value = cam.matrixWorld; this.m.uniformsNeedUpdate = true; };
  }
  has(n: Name) { return !!this.panos[n]; }
  add(n: Name, t: Texture) { t.minFilter = LinearFilter; t.generateMipmaps = false; this.panos[n] = t; }
  /** which two photographs, and how far from one to the other */
  show(a: Name, b: Name = a, t = 0) { const A = this.panos[a] ?? this.panos[b] ?? null, B = this.panos[b] ?? A; this.u.uA.value = A; this.u.uB.value = B; this.u.uMix.value = A === B ? 0 : t; if (!A) this.u.uMist.value = 1; }
}
