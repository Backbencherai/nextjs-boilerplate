/* Pieces of shader that everything shares. */
export const HEAD = /* glsl */ `precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 hash3(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
`;
/** light in, what a screen shows out: a curve like that of a colour slide. Straight and clear in the middle, soft where it gets bright; very bright colours bend towards white */
export const FILM = /* glsl */ `
/* g: exposure, colour, contrast */
vec3 film(vec3 x,vec3 g){
  x=max(x*g.x,vec3(0.));float top=max(x.r,max(x.g,x.b));x=mix(x,vec3(dot(x,vec3(.25,.60,.15))),.035+.45*smoothstep(1.2,9.,top));
  float y=dot(x,vec3(.2126,.7152,.0722));x=max(mix(vec3(y),x,g.y),vec3(0.));
  const float m=.24,l=.42;float a=1.,l0=(1.-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a/(1.-S1);
  vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2,T=m*pow(x/m,vec3(g.z)),S=1.-(1.-S1)*exp(-C2*(x-S0)),L=m+a*(x-m);
  x=clamp(T*w0+L*w1+S*w2,0.,1.);return mix(1.055*pow(x,vec3(1./2.4))-.055,x*12.92,lessThan(x,vec3(.0031308)));}
`;
/** how far something is out of focus */
export const FOCUS = /* glsl */ `uniform vec4 uFocus; // sharp here, how strong, the most in front, the most behind
float blur(float z){return clamp((z-uFocus.x)/max(z,1e-4)*uFocus.y,-uFocus.z,uFocus.w);}
`;
/** what has to be there so that the film shows exactly this colour: for photographs. uEye: the same three numbers that the film has */
export const UNFILM = /* glsl */ `uniform vec3 uEye;
vec3 curve_(vec3 x){const float m=.24,S0=.5592,C=2.2686;vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(S0),x);return m*pow(max(x,vec3(1e-5))/m,vec3(uEye.z))*w0+x*(1.-w0-w2)+(1.-.4408*exp(-C*(x-S0)))*w2;}
vec3 unfilm(vec3 c){vec3 y=mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThan(c,vec3(.04045)));y=min(y,vec3(.975));const float S0=.5592;vec3 x=mix(y,S0-log((1.-y)/.4408)/2.2686,step(vec3(S0),y));for(int i=0;i<3;i++)x+=(y-curve_(x))*(1.-step(vec3(S0),y));x=max(x,vec3(0.));float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1./uEye.y);float g=dot(x,vec3(.25,.60,.15));x=(x-g*.035)/.965;return max(x,vec3(0.))/uEye.x;}
`;
