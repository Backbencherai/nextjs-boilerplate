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
/** the same room once more behind a mirror: how much further away it is, what is cut off in front of it, how many mirrors the light has passed on its way.
    Every mirror keeps a little of the light, and least of the green */
export const DEEP = /* glsl */ `uniform vec4 uDeep;
#define EYE (cameraPosition+vec3(0.,0.,uDeep.x))
vec3 aged(vec3 c){return c*exp(vec3(-.235,-.115,-.200)*uDeep.z);}
`;
/** the one light there is. Up to four flames; what the room throws back; and how a flame looks from anywhere, also in a mirror */
export const CANDLE = /* glsl */ `
uniform vec4 uFire[4]; // where a flame is (its middle), and how strong it burns
uniform vec4 uRoom;    // half the width, the height, the back, how much light the room keeps
uniform vec4 uSway;    // how the flame leans (x, y), how tall it is, the time
const vec3 WARM=vec3(1.,.585,.255);
// the day: how much light comes from the sky, how much from the sun itself, how low it still stands, how far its reflections have wandered
uniform vec4 uDay;
uniform vec4 uBeam; // the colour of the sun (or of the moon), and how blue the sky is
#define SUN uBeam.rgb
vec3 sunward(){return normalize(vec3(1.,uDay.z,.75));}
// three windows of pierced stone, high up in the wall on the right. What of the sun comes through them to p
float window(vec2 w,float soft,float half_){float x=w.x-4.2,k=clamp(floor(x/1.2+.5),-1.,1.);vec2 q=vec2(x-k*1.2,w.y-2.45);float d=q.y>.30?length(vec2(q.x,(q.y-.30)*.80))-half_:max(abs(q.x)-half_,-q.y-.80);if(d>soft)return 0.;vec2 g=mat2(.7071,.7071,-.7071,.7071)*q/.20,c=abs(fract(g)-.5),e=abs(fract(g+.5)-.5);float s=soft*3.2,hole=max(smoothstep(.40+s,.40-s,max(c.x,c.y)+.10*min(c.x,c.y)),smoothstep(.10+s,.10-s,length(e)));return smoothstep(soft,-soft,d)*(.06+.94*hole);}
float sunny(vec3 p){float t=uRoom.x+.3-p.x;return t<0.?0.:window(p.zy+vec2(.75,uDay.z)*t,.008+.0042*t,.33);}
// every small mirror that the sun meets throws a piece of it somewhere else. They are set as flowers, so the light comes back as flowers
float flower(vec2 q,float s,float n){q=q*s+n;vec2 i=floor(q),f=fract(q)-.5;float a=hash(i),b=hash(i+17.3),c=hash(i+5.1);if(c>.52)return 0.;f-=(vec2(a,b)-.5)*.22;float w=a*6.3+uDay.w*(b-.5)*1.4;f=vec2(cos(w)*f.x+sin(w)*f.y,(cos(w)*f.y-sin(w)*f.x)*(1.+b*.8));
  float l=length(f),k=floor(5.+a*3.99),g=(atan(f.y,f.x)/6.2832+.5)*k,h=(fract(g)-.5)*6.2832/k,r=.036+.030*fract(a*7.);vec2 e=vec2(cos(h),sin(h))*l-vec2(.16+.08*b,0.);float m=smoothstep(r,r*.30,length(e*vec2(.66,1.2)))*(.30+.70*step(.22,hash(vec2(floor(g),a*90.))))+.8*smoothstep(r*.9,r*.25,l);return m*(.22+1.3*sq(fract(a*31.)));}
float specks(vec3 p,vec3 N){vec3 a=abs(N);vec2 q=a.y>.98&&p.y<.01?p.xz:a.x>.5?vec2(p.z,p.y+uRoom.x-abs(p.x)):vec2(p.x,p.y+p.z);float w=uDay.w;return(flower(q+w*vec2(.13,-.10),1.35,3.)*.55+flower(q+w*vec2(.09,-.13),2.3,31.)+flower(q+w*vec2(.16,-.07),3.9,77.)*.85)*(.35+.65*smoothstep(.02,.14,abs(a.x-.5)));}
// daylight that falls onto something at p. n: with all its small unevenness, N: the surface itself
vec3 day(vec3 p,vec3 n,vec3 N){if(uDay.x+uDay.y<.001)return vec3(0.);vec3 c=mix(vec3(1.,.74,.52),vec3(.93,.96,1.),sat(.4+.6*n.z))*mix(vec3(1.),vec3(.40,.62,1.30),uBeam.w)*uDay.x*(.30+.70*max(0.,dot(n,vec3(.12,.34,.93))));if(uDay.y>.001)c+=SUN*uDay.y*6.*max(0.,dot(n,sunward()))*sunny(p);return c;}
// the spots themselves: they lie on everything, whatever it is made of
vec3 spots(vec3 p,vec3 N){float k=uDay.y>.001?smoothstep(0.,.55,uDay.y*1.9-distance(p,vec3(-1.5,1.5,.2))*.24):0.;return k>0.?SUN*k*2.05*(1.-uSway.y)*specks(p,N):vec3(0.);}
// what a polished thing sees of the day: the bright windows, the room
vec3 shine(vec3 p,vec3 r){if(uDay.x+uDay.y<.001)return vec3(0.);float w=dot(r,vec3(.10,.24,.965));return uDay.x*mix(vec3(1.),vec3(.40,.62,1.30),uBeam.w)*(vec3(.62,.44,.28)*(.55+.45*r.y)+vec3(1.,.97,.92)*(1.6*smoothstep(.62,.97,w)+.35*smoothstep(-.2,.8,w)));}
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
  vec3 q=normalize(uFire[0].xyz-p);float up=.5+.5*r.y,to=pow(max(0.,.5+.5*dot(r,q)),6.);if(uDay.y>.001)c+=SUN*uDay.y*max(0.,dot(n,sunward()))*(min(ggx(max(0.,dot(n,normalize(sunward()-v))),a),30.)*1.8+2.4)*sunny(p);return(c+(WARM*uRoom.w*burning()*(.10+.30*up+1.5*to)+shine(p,r))*shade)*f;}
`;
