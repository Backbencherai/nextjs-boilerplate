import { BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, Object3D, RawShaderMaterial, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { PRINT } from "./mosaic";
import { SEEN } from "./pieces";

/* A carved frame with small mirrors in it, on a chain. In front a photo behind glass, on the back a sheet of paper that
   somebody has written on. It can be turned round like a real one, and everything in it catches the light while it turns. */
const VERT = /* glsl */ `${HEAD}in vec3 position,face;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 uSize;out vec3 vP,vL;flat out vec3 vF,vX,vY,vZ3;out float vZ;
void main(){vec3 l;if(face.x>1.5)l=vec3(position.x*uSize.z*1.25,uSize.y+uSize.z*(.90+position.y),0.);else l=position*vec3(uSize.xy+uSize.z,uSize.w);vL=l;vF=face;vec4 w=modelMatrix*vec4(l,1.);vP=w.xyz;mat3 m=mat3(modelMatrix);vX=m[0];vY=m[1];vZ3=m[2];vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const FRAG = /* glsl */ `${HEAD}${CANDLE}${FOCUS}${SEEN}${PRINT}in vec3 vP,vL;flat in vec3 vF,vX,vY,vZ3;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uPhoto,uBack,uRelief,uGrain;uniform vec3 uLac;
uniform vec4 uSize;  // half the photo, how wide the frame is, half its depth
uniform vec4 uPart;  // left, top, width and height of the part of the photo one sees
uniform vec4 uShow;  // how much of the photo is there, its light, how much of the writing, how far it is turned away
const vec3 GOLD=vec3(1.,.69,.30);
vec3 X,Y,Z;vec3 to(vec3 n){return normalize(X*n.x+Y*n.y+Z*n.z);}
// a small bent mirror that shows the room, and the flame as a point
vec3 bulge(vec3 v,vec2 g,float bend){vec3 n=to(vec3(g*bend,1.)),r=reflect(v,n),c=around(vP,r)*vec3(.93,.93,.87);for(int i=0;i<4;i++){if(uFire[i].w<.002)continue;vec3 l=normalize(uFire[i].xyz-vP);float k=1.-dot(r,l);c+=vec3(1.,.72,.40)*uFire[i].w*(150.*smoothstep(.0045,.0008,k)+3.*exp(-k*60.));}return c;}
vec3 gold(vec3 v,vec3 n,float rough,float deep){return metal(vP,v,to(n),GOLD,rough,deep);}
// a rim around something round. g: from its middle, 1 at the outside, from: where it begins
vec3 rim(vec3 v,vec2 g,float r,float from){float m=((r-from)/(1.-from)-.5)*2.;return gold(v,vec3(g/max(r,1e-4)*m,sqrt(max(0.,1.-m*m))+.10),.27,mix(.25,.95,sqrt(max(0.,1.-m*m))));}
void main(){
  X=normalize(vX);Y=normalize(vY);Z=normalize(vZ3);vec3 v=normalize(vP-cameraPosition),c;float al=1.,F=uSize.z,px=max(fwidth(vL.x),fwidth(vL.y))+1e-6;bool behind=dot(Z,v)>0.;
  if(vF.x>1.5){ // on top: a round mirror in beads, and the eye it hangs from
    vec2 p=vec2(vL.x,vL.y-uSize.y-F*1.62)/F;px/=F;if(behind){X=-X;Z=-Z;p.x=-p.x;}float r=length(p),R=.60,f=atan(p.y,p.x);vec2 e=p-vec2(0.,.98);float re=length(e);
    // two leaves hold it from below
    vec2 q=vec2(abs(p.x),p.y+.52);float leaf=length((q-vec2(.44,.02))*vec2(1.,2.5))-.50+.12*sin(q.x*17.);
    al=max(max(smoothstep(R+px,R-px,r),smoothstep(.30+px,.30-px,re)*smoothstep(.15-px,.15+px,re)),smoothstep(px*2.,-px*2.,leaf));if(al<.01)discard;
    if(r<R){if(r>.44){float n_=22.,k=(fract((f/6.2832+.5)*n_)-.5)*2.,m=((r-.44)/(R-.44)-.5)*2.,s=k*k+m*m;vec2 a=p/max(r,1e-4);c=s<1.?gold(v,vec3(a*m+vec2(-a.y,a.x)*k,sqrt(1.-s)+.15),.25,.9):gold(v,vec3(0.,0.,1.),.5,.10);}else if(behind)c=gold(v,vec3(p*.7,1.),.33,.8);else c=r>.37?rim(v,p/.44,r/.44,.84):bulge(v,p/.37,.30);}
    else if(re<.30)c=rim(v,e/.30,re/.30,.48);
    else c=gold(v,vec3(sign(p.x)*.5*sin(q.x*17.),q.y*2.,1.),.33,.55);
  }else if(abs(vF.z)<.5){ // its side
    bool up=abs(vF.y)>.5;vec3 n=vF;float g=vL.z/uSize.w;Z=vZ3;c=metal(vP,v,normalize(X*n.x+Y*n.y+Z*(g*.9)),GOLD,.33,.35+.5*sqrt(max(0.,1.-g*g)));if(up&&vF.y>0.)c*=1.2;
  }else if(vF.z>0.){ // in front
    vec2 q=vL.xy,H=uSize.xy,a=abs(q)-H;float d=max(a.x,a.y);bool side=a.x>a.y;vec2 b=side?vec2(sign(q.x),0.):vec2(0.,sign(q.y));float face=sat(-dot(v,Z));
    if(d<0.){float w=F*.24,e=smoothstep(-w,-w*.90,d);vec2 uv=q/H*.5+.5-b*e*.010;vec3 r=reflect(v,to(vec3(b*e*.24+(texture(uGrain,q*2.1).rg-.5)*.006,1.))),p=print(texture(uPhoto,vec2(uPart.x+uv.x*uPart.z,1.-uPart.y-(1.-uv.y)*uPart.w)).rgb)*uShow.y;float fr=.03+.97*pow(1.-face,4.),turned=uShow.w;
      c=(p*uShow.x+vec3(.045,.020,.009)*(1.-uShow.x))*mix(.34,1.,smoothstep(.05,.80,face))*(1.+.28*e)+around(vP,r)*mix(fr*mix(.25,1.,turned),.86,1.-uShow.x);
      // a small flame runs over the glass while it turns (never a bright disc: there are faces), and it always sits in the slanted edge
      for(int i=0;i<4;i++){if(uFire[i].w<.002)continue;vec3 m=uFire[i].xyz-vP,l=normalize(m);float k=1.-dot(r,l);m=(r*max(0.,dot(m,r))-m)*vec3(1.,.42,1.);c+=vec3(1.,.70,.36)*uFire[i].w*((34.*smoothstep(.010,.001,k)+2.2*exp(-k*42.))*e*.5+(4.*exp(-dot(m,m)*2600.)+.5*exp(-k*70.))*turned*(1.-e)*.8);}
      c*=1.-.62*smoothstep(-F*.13,0.,d);}
    else{vec2 cq=abs(q)-H-F*.47;float R=F*.40,cr=length(cq)/R;
      if(cr<1.)c=cr>.76?rim(v,cq*sign(q)/R,cr,.76):bulge(v,cq*sign(q)/R/.76,.30)*(1.-.5*smoothstep(.66,.76,cr));
      else{float s=side?q.y:q.x,L=side?H.y:H.x,t=d/F;vec3 n;float deep=1.,au=1.;vec3 lac=vec3(0.);
        if(t<.17){float w=F*.165,k=(fract(s/w)-.5)*2.,m=(t/.17-.5)*2.,z=k*k+m*m;n=z<1.?vec3(b*m+vec2(b.y,b.x)*k,sqrt(1.-z)+.12):vec3(0.,0.,1.);deep=mix(1.,.12,smoothstep(.6,1.1,z));}
        else if(t<.76){ // the carved band. Between the scrolls sit small mirrors
          float N=max(2.,floor(L*2./(F*2.1)+.5)),w=2.*L/N,id=floor((s+L)/w);vec2 at=vec2(s+L-(id+.5)*w,d-F*.465)/(F*.205);float ar=length(at);vec2 tilt=(vec2(hash(vec2(id,b.x*3.+b.y*7.+9.)),hash(vec2(id+31.,b.x*5.+b.y*3.+4.)))-.5)*.30;vec2 g=side?vec2(at.y*b.x,at.x):vec2(at.x,at.y*b.y);
          if(ar<1.&&abs(s)<L){if(ar>.74){c=rim(v,g,ar,.74);}else c=bulge(v,g/.74+tilt/.34,.34)*(1.-.45*smoothstep(.60,.74,ar));n=vec3(9.);}
          else{vec4 r=texture(uRelief,vec2(s,d+F*1.5)/(F*3.7));vec2 e=(r.xy-.5)*2.;n=vec3(-e.x*1.1*vec2(b.y,b.x)+b*(e.y*1.1+(t-.46)*1.3),1.);au=smoothstep(.30,.52,r.b)*smoothstep(1.0,1.12,ar);au=max(au,smoothstep(1.28,1.18,ar));deep=.4+.6*r.b;lac=uLac*.96;}}
        else{float m=(t-.88)/.12;n=vec3(b*m,sqrt(max(0.,1.-m*m))+.08);deep=.9;}
        if(n.x<8.){vec3 N=to(n);c=mix((lit(vP,N,.1)+day(vP,N,Z))*lac,metal(vP,v,N,GOLD,.27,deep),au);c*=mix(.45,1.,smoothstep(0.,F*.03,abs(a.x-a.y)));}
        c*=mix(.35,1.,smoothstep(R*1.0,R*1.16,length(cq)));}}
  }else{ // the back: an old board in a rim of gold, and the sheet
    X=-X;Z=-Z;vec2 q=vec2(-vL.x,vL.y),H=uSize.xy,a=abs(q)-H;float d=max(a.x,a.y);bool side=a.x>a.y;vec2 b=side?vec2(sign(q.x),0.):vec2(0.,sign(q.y));float t=d/F;
    if(t>.52){float m=(t-.76)/.24;c=gold(v,vec3(b*m,sqrt(max(0.,1.-m*m))+.08),.36,.75);}
    else{vec2 uv=q/(H+F*.52)*.5+.5;vec4 g=texture(uGrain,vec2(q.x*1.2,q.y*9.)),h=texture(uGrain,q*4.3);vec4 s=texture(uBack,uv);float under=textureLod(uBack,uv+vec2(-.008,.010),3.).a;
      vec3 n=to(vec3((g.r-.5)*.16*(1.-s.a)+(h.g-.5)*.10,(h.b-.5)*.10,1.));vec3 wood=mix(vec3(.105,.036,.014),vec3(.20,.080,.032),g.r*.8+.2*h.a),paper=pow(s.rgb/max(s.a,.01),vec3(2.2));wood*=1.-.62*under;vec3 l=lit(vP,n,.42)+day(vP,n,Z)+WARM*uRoom.w*burning()*.9;l=mix(l,vec3(dot(l,vec3(.42,.46,.12))),.34);
      c=mix(wood*l*1.4,paper*(l*1.22+vec3(.44,.335,.215)*uShow.z),s.a);c*=1.-.75*smoothstep(.36,.52,t);}
  }
  o=vec4(c*al,al);
}`;
/** links of a chain. They turn with what hangs on them, less and less further up */
const CHAIN = /* glsl */ `${HEAD}${CANDLE}in vec3 vP;in vec2 vL;out vec4 o;uniform vec3 cameraPosition;uniform vec4 uLink; // how large a link is, how far it is twisted, how long the chain is
void main(){vec3 v=normalize(vP-cameraPosition);float w=uLink.x,y=vL.y/(w*2.15),al=0.;vec3 c=vec3(0.);
  for(int i=-1;i<2;i++){float k=floor(y)+float(i),turn=k*1.5708+uLink.y*(1.-sat((k+.5)*w*2.15/uLink.z)),face=abs(cos(turn)),e=(y-k-.5)*2.15*w;vec2 p=vec2(vL.x/mix(.22,1.,face),e);float h=w*.95,r=length(vec2(max(0.,abs(p.x)-w*.02),max(0.,abs(p.y)-h*.62)))-w*.52,t=w*.20,px=fwidth(vL.y)*1.2,a=smoothstep(t+px,t-px,abs(r));if(a<.01||a<al&&face<.7)continue;
    float m=r/t;vec2 g=normalize(vec2(p.x,p.y-clamp(p.y,-h*.62,h*.62))+1e-5);vec3 n=normalize(vec3(g*m*vec2(mix(.3,1.,face),1.),sqrt(max(0.,1.-m*m))+.1));vec3 q=metal(vP,v,n,vec3(1.,.68,.29),.28,.8);c=mix(c,q,a);al=max(al,a);}
  if(al<.01)discard;o=vec4(c*al,al);}`;
const BLEND = { transparent: true, blending: 5, blendSrc: 201, blendDst: 205, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 205 } as const;
/** a drawing that ends up on the chip */
export function sheet(c: HTMLCanvasElement) { const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; t.premultiplyAlpha = false; return t; }
export class Frame {
  /** the hook; it swings from there */ readonly hook = new Object3D(); /** what turns */ readonly body = new Object3D(); readonly front: Mesh; readonly chain: Mesh; readonly long = 1.6;
  readonly u = { uPhoto: { value: null as Texture | null }, uBack: { value: null as Texture | null }, uSize: { value: new Vector4(.2, .29, .03, .008) }, uPart: { value: new Vector4(0, 0, 1, 1) }, uShow: { value: new Vector4(1, .92, 1, 0) } }; readonly link = { uLink: { value: new Vector4(.008, 0, 1, 0) } };
  constructor(shared: Record<string, IUniform>, maps: { relief: Texture; grain: Texture }) {
    const p: number[] = [], f: number[] = [], ix: number[] = [], quad = (c: number[][], n: number[]) => { const o = p.length / 3; for (const q of c) { p.push(...q); f.push(...n); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    quad([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [0, 0, -1]); for (const s of [-1, 1]) { quad([[s, -1, -1], [s, -1, 1], [s, 1, 1], [s, 1, -1]], [s, 0, 0]); quad([[-1, s, -1], [1, s, -1], [1, s, 1], [-1, s, 1]], [0, s, 0]); } quad([[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, 1]); quad([[-1, 0, 0], [1, 0, 0], [1, 2.1, 0], [-1, 2.1, 0]], [2, 0, 0]);
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("face", new BufferAttribute(new Float32Array(f), 3)); g.setIndex(ix);
    this.front = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...shared, ...this.u, uRelief: { value: maps.relief }, uGrain: { value: maps.grain } } as never, ...BLEND })); this.front.frustumCulled = false; this.front.renderOrder = 6; this.body.add(this.front);
    const h = new BufferGeometry(); h.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); h.setIndex([0, 1, 2, 0, 2, 3]);
    this.chain = new Mesh(h, new RawShaderMaterial({ glslVersion: GLSL3, side: 2, depthWrite: false, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;uniform vec4 uLink;out vec3 vP;out vec2 vL;void main(){vL=vec2(position.x*uLink.x*1.1,position.y*uLink.z);vec4 w=modelMatrix*vec4(vL,0.,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: CHAIN, uniforms: { ...shared, ...this.link } as never, ...BLEND })); this.chain.frustumCulled = false; this.chain.renderOrder = 5;
    this.hook.add(this.body, this.chain);
  }
  /** turn: around itself, swing: like a pendulum, tip: towards her */
  pose(x: number, y: number, z: number, turn: number, swing: number, tip: number) { const L = this.long, { uSize } = this.u, F = uSize.value.z; this.hook.position.set(x, y + L, z); this.hook.rotation.set(tip, 0, swing); this.body.position.set(0, -L, 0); this.body.rotation.set(0, turn, 0); const top = uSize.value.y + F * 2.62; this.chain.position.set(0, -L + top, 0); this.link.uLink.value.set(F * .27, turn, Math.max(.1, L - top + .6), 0); }
}
