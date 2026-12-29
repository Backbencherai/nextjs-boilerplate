import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Vector4, type IUniform } from "three";
import { CANDLE, DEEP, FOCUS, HEAD } from "../engine/glsl";

/* Small mirrors, each one a real piece: cut to a shape, set into a rim of gold, a little bent and a little crooked.
   What is in it is worked out for every dot: the flame where it would really stand, the room, the other mirrors. */
export const CUTS = /* glsl */ `
float ndot(vec2 a,vec2 b){return a.x*b.x-a.y*b.y;}
float drop(vec2 p,float r,float h){p.x=abs(p.x);float t=r*.10,b=(r-t)/h,a=sqrt(max(0.,1.-b*b)),k=dot(p,vec2(-b,a));if(k<0.)return length(p)-r;if(k>a*h)return length(p-vec2(0.,h))-t;return dot(p,vec2(a,b))-r;}
float cut(vec2 q,vec2 s,int c){
  if(c==0)return length(q)-s.x;
  if(c==1){float r=(s.x*s.x+s.y*s.y)/(2.*s.x),d=r-s.x;q=abs(q);return(q.y-s.y)*d>q.x*s.y?length(q-vec2(0.,s.y)):length(q-vec2(-d,0.))-r;}
  if(c==2)return drop(q+vec2(0.,s.y-s.x),s.x,2.*s.y-s.x*1.1);
  if(c==3){q=abs(q);float h=clamp(ndot(s-2.*q,s)/dot(s,s),-1.,1.);return length(q-.5*s*vec2(1.-h,1.+h))*sign(q.x*s.y+q.y*s.x-s.x*s.y);}
  if(c==4){vec2 d=abs(q)-s;return length(max(d,0.))+min(max(d.x,d.y),0.);}
  if(c==5)return max(-q.y-s.y,dot(vec2(abs(q.x),q.y-s.y),normalize(vec2(2.*s.y,s.x))));
  float w=abs(s.x),t=(q.y+s.y)/(2.*s.y);q.x-=sign(s.x)*w*1.1*(t*t-.28);return drop(q+vec2(0.,s.y-w),w,2.*s.y-w*1.1);
}
`;
/** what a mirror sees apart from the flames: the walls in their light, and all the other mirrors as points */
export const SEEN = /* glsl */ `
uniform float uLow; // where the room ends below (0, unless somebody says otherwise)
uniform samplerCube uEnv;uniform vec4 uEnvAt;uniform float uSoft; // the picture of the room; where it was taken, and in how much light; how soft
uniform vec4 uOpen; // at home the hall is open to a courtyard behind her: the light of its sky, how low the sun stands there
// the sky above the courtyard, the stones below it, and the pillars in front
vec3 outside(vec3 q,vec3 r){float h=r.y/max(.25,r.z),a=abs(fract(q.x/2.1+.5)-.5)*2.1,top=2.95-1.35*sq(max(0.,a-.10));vec3 sky=uOpen.rgb*mix(vec3(1.25,1.05,.86),vec3(.62,.80,1.12),smoothstep(-.05,.95,h))*(1.+.9*exp(-sq((h-.10)*3.4)));float az=r.x/max(.25,r.z)*1.6+.21,u=abs(fract(az)-.5),w=abs(fract(az*2.+.31)-.5),big=.10+.20*sqrt(max(0.,1.-sq(u/.17)))+.12*smoothstep(.012,.0,u),low=.08+.075*sqrt(max(0.,1.-sq(w/.20)))+.05*smoothstep(.016,.0,w),town=max(big*step(u,.17),low);
  float lamp=smoothstep(.16,.02,length(vec2(fract(az*17.)-.5,(h-.055)*11.)))+.8*smoothstep(.20,.02,length(vec2(fract(az*9.)-.5,(h+.05)*6.)));vec3 far=uOpen.rgb*mix(vec3(.52,.36,.27),vec3(.80,.62,.50),smoothstep(.0,.3,h));vec3 stone=uOpen.rgb*vec3(.40,.27,.19)*(.7+.6*step(.5,fract(q.x*.7+h*3.)));
  return (mix(stone,mix(far,sky,smoothstep(-.012,.012,h-town)),smoothstep(-.03,.03,h))+vec3(1.,.56,.20)*lamp*.55)*smoothstep(1.02,.90,a+.0)*smoothstep(.10,-.10,q.y-top)*step(uLow+.02,q.y);}
vec3 around(vec3 p,vec3 r){
  vec3 hi=vec3(uRoom.x,uRoom.y,uRoom.z),lo=vec3(-uRoom.x,uLow,-.2),t3=max((hi-p)/r,(lo-p)/r);float t=min(t3.x,min(t3.y,t3.z));vec3 q=p+r*t;
  if(uEnvAt.w>.001){vec3 c=textureLod(uEnv,q-uEnvAt.xyz,uSoft).rgb*burning()/uEnvAt.w;if(uDay.y>.001&&q.x>uRoom.x-.02)c+=mix(SUN,vec3(1.),.45)*uDay.y*5.*window(q.zy,.02,.33);if(uOpen.w>0.&&q.z>uRoom.z-.02)c+=outside(q,r)*uOpen.w;return c;}
  vec3 b=abs(fract(q*3.1)-.5);float pat=.35+.65*smoothstep(.05,.45,b.x+b.y+b.z-.35),s=0.;for(int i=0;i<4;i++){vec3 l=uFire[i].xyz-q;s+=uFire[i].w/(dot(l,l)+.35);}
  return vec3(1.,.60,.26)*(s*.16+uRoom.w*burning()*.3)*pat*(q.y<uLow+.02?.35:1.);
}
`;
export const VERT = /* glsl */ `${HEAD}${DEEP}
in vec3 position;in vec3 iAt;in vec4 iTurn;in vec4 iForm;in vec4 iLuck;
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;
uniform vec4 uCome; // where it all begins, and how far the wave has come
uniform vec2 uWay;  // how soft the wave is, how far they come from
out vec2 vQ;out vec3 vP;flat out vec4 vForm;flat out vec4 vLuck;flat out vec3 vX,vY,vN,vAt;out float vZ;flat out float vHere;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 spin(vec3 v,vec3 a,float w){float c=cos(w),s=sin(w);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
void main(){
  vForm=iForm;vLuck=iLuck;vec2 s=vec2(abs(iForm.x),iForm.y);float e=min(s.x,s.y);vQ=position.xy*(s*(iForm.z>5.5?vec2(1.75,1.12):vec2(1.04))+clamp(e*.24,.0012,.0046)*1.9);
  vec3 X=turn(iTurn,vec3(1.,0.,0.)),Y=turn(iTurn,vec3(0.,1.,0.)),N=turn(iTurn,vec3(0.,0.,1.));
  float far=distance(iAt,uCome.xyz)+iLuck.w*uWay.x*.6,k=clamp((uCome.w-far)/uWay.x,0.,1.),b=1.-k;vHere=k;
  if(b>0.){vec3 ax=normalize(X*(iLuck.x-.5)+Y*(iLuck.y-.5)+N*.001);float w=b*b*(6.+9.*iLuck.z);X=spin(X,ax,w);Y=spin(Y,ax,w);N=spin(N,ax,w);}
  vec3 at=iAt+turn(iTurn,vec3((iLuck.x-.5)*.9,(iLuck.y-.5)*.9-b*.5,1.))*b*b*uWay.y*(.4+iLuck.z);
  /*move*/
  vX=X;vY=Y;vN=N;vAt=at;vP=at+X*vQ.x+Y*vQ.y;vec4 v=viewMatrix*vec4(vP-vec3(0.,0.,uDeep.x),1.);vZ=-v.z;gl_Position=k<=0.||iAt.z>uDeep.y?vec4(0.,0.,-9.,1.):projectionMatrix*v;
}`;
export const FRAG = /* glsl */ `${HEAD}${DEEP}${CANDLE}${FOCUS}${SEEN}${CUTS}
in vec2 vQ;in vec3 vP;flat in vec4 vForm;flat in vec4 vLuck;flat in vec3 vX,vY,vN,vAt;in float vZ;flat in float vHere;out vec4 o;
uniform vec3 cameraPosition;uniform vec4 uLook; // how crooked, how bent, how large the flame is in them, how old the silver is
vec3 glassy(int t){return t==0?vec3(.93,.93,.87):t==1?vec3(.95,.055,.07):t==2?vec3(.05,.62,.26):t==3?vec3(.06,.20,.88):vec3(1.,.50,.06);}
void main(){
  vec2 s=vec2(vForm.x,vForm.y);int c=int(vForm.z+.5),t=int(vForm.w+.5);float e=min(abs(s.x),s.y),rim=clamp(e*.24,.0012,.0046),d=cut(vQ,s,c);
  if(d>rim*1.8)discard;float h=e*.02;vec2 g=vec2(cut(vQ+vec2(h,0.),s,c)-d,cut(vQ+vec2(0.,h),s,c)-d);g/=max(length(g),1e-7);
  vec3 v=normalize(vP-EYE),N=dot(vN,v)>0.?-vN:vN;vec3 col;float aa=max(fwidth(d),1e-5);
  // the rim: a thin roll of gold around it
  float a=clamp(d/rim,0.,1.)*2.-1.;vec2 out2=g*a;vec3 nr=normalize(vX*out2.x+vY*out2.y+N*(sqrt(max(0.,1.-a*a))+.18));
  vec3 gold=d>-aa?metal(vP,v,nr,vec3(1.,.70,.31),.34,.75)*mix(.12,1.,smoothstep(rim*1.7,rim*.75,d)):vec3(0.);
  // the glass: bent, and with a slanted edge
  if(d<aa){
    vec2 q=vQ/e,tilt=(vLuck.xy-.5)*uLook.x*2.;float bend=uLook.y*(.6+.8*vLuck.z)*(c==0?1.35:1.),edge=smoothstep(-e*.26,-e*.10,d);vec2 n2=tilt+q*bend+g*edge*.30;vec3 n=normalize(vX*n2.x+vY*n2.y+N),r=reflect(v,n);
    vec3 m=around(vP,r);
    if(uDay.y>.001){float s=sunny(vP);if(s>.01)m+=SUN*uDay.y*s*90.*smoothstep(.9965,.9992,dot(r,sunward()));m+=spots(vP,N)*.3;}
    vec3 eye=normalize(EYE-vAt);
    for(int i=0;i<4;i++){if(uFire[i].w<.002)continue;vec3 l=normalize(uFire[i].xyz-vAt),hv=normalize(l+eye);float hn=dot(hv,N);if(hn<.05)continue;vec2 at=(vec2(dot(hv,vX),dot(hv,vY))/hn-tilt)/bend;
      vec3 ax=vec3(0.,1.,0.)-2.*N.y*N,dir=reflect(-eye,N);dir=-eye;vec3 D=ax-dir*(dot(ax,N)/min(dot(dir,N),-.12));vec2 up=vec2(dot(D,vX),dot(D,vY));up/=max(length(up),1e-4);
      vec2 f=q-at;f=vec2(dot(f,vec2(up.y,-up.x)),dot(f,up))/uLook.z;m+=little(f)*uFire[i].w*46.;m+=WARM*uFire[i].w*.30*exp(-dot(q-at,q-at)*2.2);}
    vec3 tint=glassy(t);tint*=t==0?1.:1.25;float old=1.-uLook.w*(.25+.75*smoothstep(-e*.5,0.,d))*(.4+.6*hash(floor(vP.xy*900.)+vAt.z));m*=tint*old*(edge>0.?mix(1.,1.25,edge):1.);
    col=mix(m,gold,smoothstep(-aa*.7,aa*.7,d));
  }else col=gold;
  o=vec4(aged(col*smoothstep(0.,.25,vHere)),blur(vZ));
}`;
export type Set3 = { at: number[]; turn: number[]; form: number[]; luck: number[] };
export const empty = (): Set3 => ({ at: [], turn: [], form: [], luck: [] });
export class Pieces {
  readonly mesh: Mesh; readonly count: number;
  readonly u = { uCome: { value: new Vector4(0, 1.5, 0, 99) }, uWay: { value: { x: .5, y: .35 } as { x: number; y: number } }, uLook: { value: new Vector4(.055, .20, .95, .35) }, uSoft: { value: .6 } };
  constructor(set: Set3, shared: Record<string, IUniform>, frag = FRAG, vert = VERT) {
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.count = set.at.length / 3; g.instanceCount = this.count;
    g.setAttribute("iAt", new InstancedBufferAttribute(new Float32Array(set.at), 3)); g.setAttribute("iTurn", new InstancedBufferAttribute(Int16Array.from(set.turn, (v) => Math.round(v * 32767)), 4, true)); g.setAttribute("iForm", new InstancedBufferAttribute(new Float32Array(set.form), 4)); g.setAttribute("iLuck", new InstancedBufferAttribute(Uint8Array.from(set.luck, (v) => Math.round(v * 255)), 4, true));
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, uniforms: { ...shared, ...this.u } as Record<string, IUniform>, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); this.mesh.frustumCulled = false;
  }
}
