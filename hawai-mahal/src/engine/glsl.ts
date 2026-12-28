/* Pieces of shader that everything shares: the curve of film, the light of the moment, and a little noise. */
export const HEAD = /* glsl */ `precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 hash3(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
`;
/** light in, what a screen shows out: bright colours bend towards white the way film does (the same curve as studio/film.py) */
export const FILM = /* glsl */ `
uniform vec3 uGrade; // exposure, colour, contrast
vec3 film(vec3 x){
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),
             B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x=max(A*max(x*uGrade.x,vec3(1e-7)),vec3(1e-7));x=(clamp(log2(x),-12.47393,4.026069)+12.47393)/16.499999;
  vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
  x=pow(max(x,vec3(0.)),vec3(uGrade.z));x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,uGrade.y);return clamp(B*x,0.,1.);}
`;
/** the light of the moment. Seven times of day share these; mood.ts fills them */
export const LIGHT = /* glsl */ `
uniform vec3 uSunDir,uSunC,uUp,uSide,uDown,uSkyC,uDayC,uSetC,uRiseC,uLampC,uFlash;
uniform sampler2D uEnv;uniform vec3 uEnvRow; // two rows of the small skies, and how far between them
vec3 around(vec3 d){float a=d.y*d.y;return uSide*(1.-a)+(d.y>0.?uUp:uDown)*a;}
vec3 env1(float row,vec2 q){return texture(uEnv,vec2(q.x,(row+clamp(q.y,.004,.996))/7.)).rgb;}
vec3 env(vec3 d){float y=atan(d.x,-d.z)/PI;y=abs(y)>.5?sign(y)*(1.-abs(y)):y;vec2 q=vec2(y+.5,asin(clamp(d.y,-1.,1.))/PI+.5);vec3 c=mix(env1(uEnvRow.x,q),env1(uEnvRow.y,q),uEnvRow.z);return c*c*(1.+2.5*c*c);}
`;
