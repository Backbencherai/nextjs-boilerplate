/* Pieces of shader that everything shares: a little arithmetic, the curve of film, and the light of a flame. */
export const HEAD = /* glsl */ `precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 hash3(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
`;
/** light in, what a screen shows out: bright colours bend towards white the way film does. The first page uses it, too */
export { default as FILM } from "../world/film.glsl?raw";
/** every surface writes down how far out of focus it is: below zero in front of the sharp distance, above zero behind it */
export const FOCUS = /* glsl */ `uniform vec4 uFocus; // sharp here, how strong, the most in front, the most behind
float blur(float z){return clamp((z-uFocus.x)/max(z,1e-4)*uFocus.y,-uFocus.z,uFocus.w);}
`;
/** the one light there is. Up to four flames; what the room throws back; and how a flame looks from anywhere, also in a mirror */
export const CANDLE = /* glsl */ `
uniform vec4 uFire[4]; // where a flame is (its middle), and how strong it burns
uniform vec4 uRoom;    // half the width, the height, the back, how much light the room keeps
uniform vec4 uSway;    // how the flame leans (x, y), how tall it is, the time
const vec3 WARM=vec3(1.,.585,.255);
// a flame in its own measure: x across, y from the wick (0) to the tip (1)
float wide(float y){return .335*pow(max(y,0.),.46)*pow(max(1.-y,0.),.66);}
vec3 little(vec2 q){float y=q.y+.5,w=wide(y)+.012,e=smoothstep(1.,.35,abs(q.x-uSway.x*y*y*.6)/w)*step(0.,y)*step(y,1.);return mix(vec3(1.,.42,.10),vec3(1.,.80,.46),e)*e;}
// light that falls onto something at p with the normal n. It gets weaker with the distance, but the room gives some of it back
vec3 lit(vec3 p,vec3 n,float wrap){float s=0.;for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-p;float d=dot(l,l);l*=inversesqrt(d);s+=uFire[i].w*max(0.,(dot(n,l)+wrap)/(1.+wrap))/(d+.12);}return WARM*s;}
float burning(){return uFire[0].w+uFire[1].w+uFire[2].w+uFire[3].w;}
float ggx(float nh,float a){a*=a;float d=nh*nh*(a-1.)+1.;return a/(PI*d*d);}
// polished or beaten metal in this light
vec3 metal(vec3 p,vec3 v,vec3 n,vec3 f0,float rough,float shade){
  float nv=max(.05,dot(n,-v)),a=rough*rough;vec3 c=vec3(0.);
  for(int i=0;i<4;i++){if(uFire[i].w<.001)continue;vec3 l=uFire[i].xyz-p;float d=dot(l,l);l*=inversesqrt(d);float nl=max(0.,dot(n,l));vec3 h=normalize(l-v);float nh=max(0.,dot(n,h)),k=a*.5;float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);c+=WARM*uFire[i].w*nl*min(ggx(nh,a)*g,24.)/(d+.10);}
  vec3 f=f0+(1.-f0)*pow(1.-nv,5.),r=reflect(v,n);
  // the rest of the room, seen in it: brighter where the flame is, darker below
  vec3 q=normalize(uFire[0].xyz-p);float up=.5+.5*r.y,to=pow(max(0.,.5+.5*dot(r,q)),6.);return(c+WARM*uRoom.w*burning()*(.10+.30*up+1.5*to)*shade)*f;}
`;
