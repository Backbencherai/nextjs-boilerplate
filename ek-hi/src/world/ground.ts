import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, Vector2, Vector3, Vector4, type Texture } from "three";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U } from "../sky/mood";
import { PANO } from "../sky/sky";
import { STEEP, type Salt } from "./kitchen";
import { SHADE, shade } from "./shade";

/* The white desert. One endless disc; what it looks like is decided dot by dot: polygons, crust, crystals, the light that
   reaches them, water that stands in the plates and mirrors the sky, and the air in between. */
function disc() { const N = 96, R = [0, .4, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8000], P: number[] = [0, 0, 0], F: number[] = []; for (let r = 1; r < R.length; r++) for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; P.push(Math.cos(a) * R[r], 0, Math.sin(a) * R[r]); const p = (q: number, k: number) => (q === 0 ? 0 : 1 + (q - 1) * N + (k % N)); if (r === 1) F.push(0, p(1, i + 1), p(1, i)); else F.push(p(r - 1, i), p(r - 1, i + 1), p(r, i), p(r - 1, i + 1), p(r, i + 1), p(r, i)); } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(F); return g; }
const dec = (p: keyof typeof STEEP) => STEEP[p].toFixed(2);
export class Ground {
  readonly mesh: Mesh; readonly u;
  constructor(salt: Salt, grain: Texture, pano: { uA: { value: Texture | null }; uB: { value: Texture | null }; uMix: { value: number } }) {
    this.u = {
      uPlates: { value: salt.plates }, uCrust: { value: salt.crust }, uCryst: { value: salt.crystals }, uTall: { value: salt.heights }, uGrain: { value: grain }, uA: pano.uA, uB: pano.uB, uMix: pano.uMix,
      /** metres in one unit of the scene, and where the middle of the scene lies on the salt (metres) */ uScale: { value: 1 }, uHere: { value: new Vector2() }, /** how high water stands in the plates: 0 dry, 1 over the ridges */ uWet: { value: 0 }, /** air: how many metres until things are pale */ uAir: { value: 1700 }, uMid: { value: new Vector3() },
      /** things that stand on it, for the dark line under them: x, z, half long, half wide, turned by, how much */ uFeet: { value: Array.from({ length: 4 }, () => new Vector4()) }, uFeet2: { value: Array.from({ length: 4 }, () => new Vector2()) }, /** lamps in the middle of the scene: x, z, how far they shine, how bright; and their colour */ uLamp: { value: new Vector4(0, 0, 1, 0) }, uLampC: { value: new Vector3(1, .62, .30) }, /** glitter; the path of light on the water */ uGlit: { value: 1 }, uPath: { value: .8 }, /** paler from here on, for scenes seen from above */ uFlat: { value: 0 },
    };
    this.mesh = new Mesh(disc(), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U, ...shade.u, uLens: lens, ...this.u }, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition,uMid;out vec3 vW;void main(){vec3 p=position*max(1.,abs(cameraPosition.y)*.5);p.xz+=uMid.xz;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${SHADE}${LENS}
in vec3 vW;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uPlates,uCrust,uCryst,uTall,uGrain,uA,uB;uniform float uMix,uScale,uWet,uAir,uTime,uGlit,uFlat;uniform vec2 uHere;uniform vec4 uFeet[4];uniform vec2 uFeet2[4];uniform vec4 uLamp;uniform vec3 uLampC;uniform float uPath;
vec2 lean(vec4 t,float k){vec2 g=t.xy*2.-1.;return g*abs(g)*k;}
${PANO}
/** crystals that catch the sun for a moment: every scale has its own, so there are always some as large as one dot */
float glitter(vec2 p,vec3 h,float px){float l=log2(px*1.6),f=fract(l),s=0.;for(int i=0;i<2;i++){float e=exp2(floor(l)+float(i));vec2 q=p/e,c=floor(q);vec3 r=hash3(c.x*1.7+c.y*113.3+float(i)*7.);vec2 g=fract(q)-.5-(r.xy-.5)*.5;vec3 n=normalize(vec3((r.x-.5)*1.5,1.,(r.z-.5)*1.5));s+=smoothstep(.990,.9998,dot(n,h))*smoothstep(.42,.08,length(g))*(i==0?1.-f:f)*(.25+1.5*r.y*r.y);}return s;}
float foot(vec2 p){float a=1.;for(int i=0;i<4;i++){vec4 f=uFeet[i];float k=uFeet2[i].y;if(k<=0.)continue;float c=cos(uFeet2[i].x),s=sin(uFeet2[i].x);vec2 d=p-f.xy;d=vec2(d.x*c+d.y*s,-d.x*s+d.y*c);vec2 e=abs(d)-f.zw;float r=length(max(e,0.))+min(max(e.x,e.y),0.);float w=min(f.z,f.w)*2.;a*=1.-k*(.62*exp(-max(r,0.)/(w*.10))+.30*exp(-max(r,0.)/(w*.85)));}return a;}
void main(){
  vec3 V=cameraPosition-vW;float dist=length(V)*uScale;V=normalize(V);vec2 P=vW.xz*uScale+uHere;vec2 dx=dFdx(P),dy=dFdy(P);float px=sqrt(length(dx)*length(dy)),near=clamp(px*400.,0.,1.);
  vec4 g=texture(uGrain,P/61.),g2=texture(uGrain,P/7.3+.31);
  // two pieces of the same desert, one of them mirrored: no eye finds where it repeats
  float m=smoothstep(.42,.58,g.r+.25*(g2.g-.5));vec2 a=P/12.,b=vec2(-P.x,P.y)/12.*.87+vec2(.37,.61);vec4 A=texture(uPlates,a),B=texture(uPlates,b);vec2 s=mix(lean(A,${dec("plates")}),lean(B,${dec("plates")})*vec2(-1.,1.),m);vec4 T=mix(A,B,m);float tall=(m<.001?texture(uTall,a).r:m>.999?texture(uTall,b).r:mix(texture(uTall,a).r,texture(uTall,b).r,m));
  // the same pattern once more, much larger: what one sees from high above
  vec4 W=texture(uPlates,vec2(P.y,P.x)/97.+.13);float wide=smoothstep(.004,.05,px);s+=lean(W,1.)*.10*wide;
  vec4 C=texture(uCrust,P/1.6),C2=texture(uCrust,vec2(-P.y,P.x)/.71+.4);float rough=1.-.55*smoothstep(.16,.40,tall)*0.;s+=lean(C,${dec("crust")})*.62*rough+lean(C2,${dec("crust")}).yx*vec2(1.,-1.)*.20;
  float fine=1.-smoothstep(.0002,.0011,px);vec4 K=vec4(.5,.5,1.,0.);if(fine>.001){K=texture(uCryst,P/.12);s=mix(s,s*.35+lean(K,${dec("crystals")})*.72,fine);}
  float ridge=smoothstep(.20,.62,tall),open=T.z*mix(1.,C.z,.75)*mix(1.,K.z,fine*.9);vec3 n=normalize(vec3(-s.x,1.,-s.y)),L=uSunDir;
  // water stands where the plate is low
  float level=uWet*.62,film_=0.,edge=0.;if(uWet>.001){float t=tall+(C.z-.8)*.05;film_=smoothstep(level+.012,level-.012,t);edge=smoothstep(level+.10,level,t)*(1.-film_);n=normalize(mix(n,vec3(0.,1.,0.),film_));}
  float feet=foot(vW.xz);
  // the sun, behind ridges and grains
  float up=max(L.y,.0)/max(.02,length(L.xz)),h1=T.w*T.w/2.2,h2=C.w*C.w/1.1*.55,h3=K.w*K.w/1.1*fine,hz=max(h1,max(h2,h3))*smoothstep(.95,.35,L.y)*smoothstep(.35,.9,-L.z/max(.02,length(L.xz)));
  float seen=1.-smoothstep(up*.72,up*1.32+.01,hz);seen=mix(seen,1.,film_);float sh=shaded(vW,n)*seen;
  float nl=max(dot(n,L),0.),soft_=max((dot(n,L)+.32)/1.32,0.);vec3 alb=mix(vec3(.80,.792,.780),vec3(.93,.935,.945),ridge)*(.955+.09*g.g)*(1.-.10*edge-.06*(1.-C.z));
  vec3 sky=uUp*(.5+.5*n.y)*open+uSide*(.62-.30*n.y)*open;vec3 c=alb*(uSunC*(nl*.80+soft_*soft_*.20)*sh+sky*feet+uDown*.10*(1.-open));
  // looking towards the sun, grains shine through
  vec3 H=normalize(L+V);float toward=pow(max(dot(-V,L),0.),5.);c+=alb*uSunC*sh*toward*.20*(1.-film_);
  float sp=pow(max(dot(n,H),0.),42.)*.35+pow(max(dot(n,H),0.),9.)*.10;c+=uSunC*sp*sh*(1.-film_)*(.3+.7*pow(1.-max(dot(V,H),0.),3.));
  if(uGlit>.001&&film_<.99){float q=glitter(P,normalize(H+vec3(s.x,0.,s.y)*.35),max(px,.00022));c+=uSunC*q*(5.+9.*toward)*uGlit*sh*(1.-film_)*smoothstep(260.,20.,dist);}
  vec3 lamp=vec3(0.);if(uLamp.w>0.){float r=length(vW.xz-uLamp.xy)/uLamp.z;lamp=uLampC*uLamp.w*exp(-r*r*1.6)*(.35+.65*n.y)*feet;c+=alb*lamp;}vec3 f=film(c);
  // a mirror of water, a little darker than the sky, clearer the flatter one looks at it
  if(film_>.001){vec3 w=n;float q=uTime*.35;vec2 rp=(texture(uGrain,P/2.7+q*.03).rg-texture(uGrain,P/2.1-q*.025+.5).rg)*smoothstep(80.,3.,dist)+(texture(uGrain,P/27.+q*.01).rg-texture(uGrain,P/21.-q*.008+.5).rg)*smoothstep(900.,40.,dist)*smoothstep(1.,30.,dist);w.xz+=rp*.010;vec3 R=reflect(-V,normalize(w));R.y=abs(R.y)+.002;float fr=.04+.96*pow(1.-max(dot(V,vec3(0.,1.,0.)),0.),4.2);vec3 deep=film(alb*(uSunC*L.y*.55*(.72+.28*sh)+uUp*.55+uSide*.25+lamp*.7)*vec3(.70,.73,.76)*feet);vec3 mir=pano(R);vec4 slab=mirrored(vec3(vW.x,0.,vW.z),rp*vec2(.05,.09),mir);vec3 f2=mix(deep,slab.rgb,clamp(fr*1.12,0.,.97));float rl=max(dot(R,L),0.);vec3 path=uSunC*(pow(rl,2600.)*3.4+pow(rl,420.)*.62+pow(rl,60.)*.045)*(1.-slab.a)*step(.0,L.y+.05);f2=1.-(1.-f2)*exp(-path*uPath);f=mix(f,f2,film_);}
  // far away everything is as pale as the sky above it
  float air=1.-exp(-pow(dist/uAir,1.15));vec3 D=normalize(vec3(-V.x,.012,-V.z));vec3 hor=pano(D);f=mix(f,hor,clamp(air,0.,1.));
  o=vec4(f+(hash(gl_FragCoord.xy)-.5)/200.,melt(length(cameraPosition-vW)));
}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -50;
    this.mesh.onBeforeRender = (_, __, cam) => { this.u.uMid.value.set(cam.matrixWorld.elements[12], 0, cam.matrixWorld.elements[14]); };
  }
}
