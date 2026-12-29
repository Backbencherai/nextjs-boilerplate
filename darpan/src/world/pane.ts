import { BufferAttribute, BufferGeometry, GLSL3, RawShaderMaterial, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, DEEP, FOCUS, HEAD } from "../engine/glsl";
import { sizeOf } from "../engine/tex";
import { PRINT } from "./mosaic";

/* A tall mirror in a gilded frame, hung into an arch by a chain. There is a photo in it; and one can walk through. In metres. */
export const PANE = { w: .565, h: .803, /** its middle */ y: 1.34, frame: .085, z: -.10, top: 2.60 };
const P = PANE, X = P.w + P.frame;
export function pane(light: Record<string, IUniform>, maps: { relief: Texture; grain: Texture }) {
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-X, P.y - P.h - P.frame, P.z, X, P.y - P.h - P.frame, P.z, X, P.top, P.z, -X, P.top, P.z]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const u = { uPhoto: { value: null as Texture | null }, /** left, top, width and height of the part one sees */ uPart: { value: new Vector4(0, 0, 1, 1) }, /** how much of it is there, how wide it has opened, the time, how bright */ uShow: { value: new Vector4(1, 0, 0, .92) } };
  const m = new RawShaderMaterial({ glslVersion: GLSL3, side: 2, transparent: true, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 205, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 205, uniforms: { ...light, ...u, uRelief: { value: maps.relief }, uGrain: { value: maps.grain } } as never,
    vertexShader: `${HEAD}${DEEP}in vec3 position;uniform mat4 projectionMatrix,viewMatrix;out vec3 vP;out vec2 vQ;out float vZ;void main(){vP=position;vQ=position.xy-vec2(0.,${P.y.toFixed(3)});vec4 v=viewMatrix*vec4(position-vec3(0.,0.,uDeep.x),1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `${HEAD}${DEEP}${CANDLE}${FOCUS}${PRINT}in vec3 vP;in vec2 vQ;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uPhoto,uRelief,uGrain;uniform vec3 uLac;uniform vec4 uPart,uShow;const vec2 H=vec2(${P.w.toFixed(4)},${P.h.toFixed(4)});const float F=${P.frame.toFixed(4)};
void main(){vec2 a=abs(vQ)-H;float d=max(a.x,a.y),px=fwidth(vQ.x)+1e-5;vec3 v=normalize(vP-EYE),c,more=vec3(0.);float al=uShow.x;
  if(vQ.y>H.y+F){ // the chain
    float l=(vQ.y-H.y-F)/.030,k=fract(l)-.5,w=mod(floor(l),2.)<.5?.0095:.0035;float e=length(vec2(max(0.,abs(vQ.x)-w*.4)/(w*.6),max(0.,abs(k)-.28)/.26));float ring=smoothstep(1.15,.9,e)*(w>.005?smoothstep(.10,.42,length(vec2(vQ.x/w,k*1.7))):1.);if(ring<.02)discard;c=metal(vP,v,normalize(vec3(vQ.x/w*.9,k*.8,.6)),vec3(1.,.68,.29),.30,.8);al*=ring;}
  else if(d<0.){ // the glass, with a slanted edge
    float e=smoothstep(-.026,-.024,d);vec2 q=vQ/H*.5+.5,b=a.x>a.y?vec2(sign(vQ.x),0.):vec2(0.,sign(vQ.y));q-=b*e*.030;vec3 p=print(texture(uPhoto,vec2(uPart.x+q.x*uPart.z,1.-uPart.y-(1.-q.y)*uPart.w)).rgb)*uShow.w;vec3 n=normalize(vec3(b*e*.30,1.)),r=reflect(v,n);float s=0.;for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-vP;float t=max(0.,dot(l,r));vec3 k=r*t-l;s+=uFire[i].w*exp(-dot(k,k)*110.);}
    c=p*(1.+e*.35)+WARM*s*(.10+.6*e);c*=1.-.5*smoothstep(-.012,0.,d);
    if(uShow.y>0.){ // she walks through it: from the middle on it gives way, like a film of light
      float R=length(vQ/H),f=atan(vQ.y,vQ.x),w=.05*sin(f*5.+uShow.z*1.7)+.03*sin(f*9.-uShow.z*2.3),h=uShow.y*2.1,k=R+w*min(1.,h*2.)-h;al*=smoothstep(-.05,.62,k);more=WARM*(.55*exp(-sq((k-.12)/.10))+.16*exp(-sq((k-.45)/.22)))*sat(uShow.y*6.)*(1.-smoothstep(.75,1.,uShow.y));}}
  else if(d<F){ // the frame: beads, a carved band, a roll
    bool side=a.x>a.y;vec2 b=side?vec2(sign(vQ.x),0.):vec2(0.,sign(vQ.y));float s=side?vQ.y:vQ.x,t=d/F;vec3 n;float deep=1.;vec3 lac=vec3(0.);float gold=1.;
    if(t<.17){float w=.0135,k=(fract(s/w)-.5)*2.,m=(t/.17-.5)*2.,q=k*k+m*m;n=q<1.?normalize(vec3(b*m+vec2(b.y,b.x)*k,sqrt(1.-q)+.12)):vec3(0.,0.,1.);deep=mix(1.,.12,smoothstep(.6,1.1,q));}
    else if(t<.74){vec4 r=texture(uRelief,vec2(s,d+.13)/.30);vec2 e=(r.xy-.5)*2.;n=normalize(vec3(-e.x*1.1*vec2(b.y,b.x)*vec2(1.,1.)+b*(e.y*1.1+(t-.46)*1.3),1.));gold=smoothstep(.30,.52,r.b);deep=.4+.6*r.b;lac=uLac*.90;}
    else{float m=(t-.87)/.13;n=normalize(vec3(b*m,sqrt(max(0.,1.-m*m))+.08));deep=.9;}
    c=mix(lit(vP,n,.1)*lac,metal(vP,v,n,vec3(1.,.69,.30),.27,deep),gold);c*=mix(.45,1.,smoothstep(0.,.0025,abs(a.x-a.y)));al*=smoothstep(F,F-px*1.5,d);}
  else discard;
  c=aged(c);o=vec4(c*al+more,al);}` });
  return { g, m, u, photo(t: Texture, [x, y, w, h]: [number, number, number, number]) { u.uPhoto.value = t; u.uPart.value.set(x, y, w, h); void sizeOf; } };
}
