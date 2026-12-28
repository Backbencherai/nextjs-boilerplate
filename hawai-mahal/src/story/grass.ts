import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Sphere, Vector3, type IUniform, type Texture } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";

/** what grass looks like from above, and mist in the morning. The meadow and the island share both */
export const TURF = /* glsl */ `vec3 turf(sampler2D g,vec2 p){vec4 a=texture(g,p*.045),b=texture(g,p*.31),c=texture(g,p*1.7+.3);vec3 k=mix(vec3(.072,.120,.026),vec3(.165,.205,.052),a.r*.55+b.g*.45);k=mix(k,vec3(.30,.255,.105),smoothstep(.60,.92,b.b*.6+a.b*.5)*.45);vec4 e=texture(g,p*vec2(7.,5.));return k*(.55+.80*c.r)*(.72+.56*e.g);}`;
export const FOG = /* glsl */ `uniform vec3 uTop,uMid,uFoot;vec3 mist(vec3 d,float down){float s=max(dot(d,uSunDir),0.);return mix(uMid,uFoot,down)+vec3(.30,.20,.12)*(pow(s,5.)*.35+pow(s,60.)*.35);}`;
/** the palace throws a shadow: how much of the way to the sun goes through it */
const SHADE = /* glsl */ `uniform float uStands;float shadow(vec3 p){vec3 d=uSunDir+vec3(1e-4),lo=(vec3(-2.9,0.,-2.1)-p)/d,hi=(vec3(2.9,6.2,1.9)-p)/d,a=min(lo,hi),b=max(lo,hi);float n=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);float w=smoothstep(0.,1.1,f-max(n,0.));vec2 q=max(abs(p.xz-vec2(0.,.1))-vec2(3.05,2.30),0.);float near=1.-.55*exp(-length(q)*2.6);return mix(1.,(1.-w)*.94+.06,uStands)*mix(1.,near,uStands);}`;

/** tufts of grass, each on one small card: where (x, z), how large, which (and how it is turned) */
export class Grass {
  readonly mesh: Mesh; private g = new InstancedBufferGeometry(); readonly most: number; readonly u: Record<string, IUniform>;
  constructor(tex: Texture, shared: Record<string, IUniform>, spots: Float32Array, o: { /** cards that make room when the palace comes */ inner?: Float32Array; /** how high the ground is under each of them */ up?: Float32Array; misty: number; drop: IUniform }) {
    const g = this.g, n = (this.most = spots.length / 4); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aS", new InstancedBufferAttribute(spots, 4)); g.setAttribute("aI", new InstancedBufferAttribute(o.inner ?? new Float32Array(n), 1)); g.setAttribute("aY", new InstancedBufferAttribute(o.up ?? new Float32Array(n), 1)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(), 200);
    this.u = { ...shared, uTuft: { value: tex }, uMisty: { value: o.misty }, uDrop: o.drop };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, alphaToCoverage: true, uniforms: this.u, vertexShader: `${HEAD}${LIGHT.split("vec3 env1")[0]}${SHADE}
${TURF}uniform sampler2D uGrain;in vec2 position;in vec4 aS;in float aI,aY;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uWind;uniform float uDrop,uTime,uRoom;out vec2 vT;out vec3 vV;flat out vec3 vN,vG;flat out float vS,vO;
void main(){float k=fract(aS.w)*6.2831853,cell=floor(aS.w),s=aS.z*(1.-aI*uRoom);vec2 d=vec2(cos(k),sin(k));vec3 b=vec3(aS.x,aY-.035,aS.y),p=b+vec3(d.x,0.,d.y)*position.x*.50*s;float y=position.y;p.y+=y*.50*s;
  float a=uTime*1.25+aS.x*.55+aS.y*.35;vec2 w=(vec2(sin(a),cos(a*.8+1.))*.035+uWind.xz*.10*(1.+.5*sin(a*1.7)))*y*y*s;p.xz+=w+vec2(-d.y,d.x)*(fract(aS.w*7.3)-.5)*.34*y*s;
  vO=shadow(b+vec3(0.,.12,0.));vN=normalize(vec3(-d.y*(fract(aS.w*3.7)-.5)*.9,1.,d.x*(fract(aS.w*3.7)-.5)*.9));vS=fract(aS.w*13.7);vG=turf(uGrain,aS.xy);p.y-=uDrop;vV=cameraPosition-p;vT=vec2((cell+position.x*.493+.5)/4.,y);gl_Position=s<=.01?vec4(2.):projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${FOG}
in vec2 vT;in vec3 vV;flat in vec3 vN,vG;flat in float vS,vO;out vec4 o;uniform sampler2D uTuft;uniform float uMisty,uFoggy;uniform vec3 uLow;
void main(){vec2 z=vT*vec2(2048.,256.);float lod=max(0.,.5*log2(max(dot(dFdx(z),dFdx(z)),dot(dFdy(z),dFdy(z)))));vec4 t=texture(uTuft,vT,-.5);float root=fract(sin(floor(vT.x*420.+vS*90.)*12.9898)*43758.5453)*.17,a=sat(t.a*(1.+lod*.42))*smoothstep(root,root+.05,vT.y);if(a<.06)discard;
  float d=length(vV);vec3 V=vV/d;float dry=sat(t.g*1.1+(vS-.5)*.35);vec3 c=mix(vec3(.066,.118,.020),vec3(.225,.185,.066),dry)*(.80+.45*vS)*t.r*1.95;c=mix(vG*(.55+.6*t.r),c,smoothstep(.0,.42,vT.y));vec3 petal=mix(vec3(.95,.62,.05),vec3(.80,.79,.78),smoothstep(.6,.9,t.b))*t.r;float f=smoothstep(.12,.42,t.b);c=mix(c,petal,f);
  // blades glow when the sun stands behind them
  float back=pow(sat(dot(-V,uSunDir)*.5+.5),6.),open=.62+.38*vT.y;vec3 lit=around(vN)*open*mix(.62,1.,vO)+uSunC*vO*(sat(dot(vN,uSunDir))*.62+.10+back*.42*vT.y*(1.-f*.5))*open+uLampC*.10*(1.-vO)+uFlash;c=film(c*lit);
  float g=uMisty*(1.-exp(-pow(d*.027,1.6)));c=mix(c,mist(-V,.25),g);o=vec4(mix(c,uLow,uFoggy*sat(d/60.)),a);}` })); this.mesh.frustumCulled = false;
  }
  /** how many of them are drawn */ many(k: number) { this.g.instanceCount = Math.round(this.most * k); }
}
