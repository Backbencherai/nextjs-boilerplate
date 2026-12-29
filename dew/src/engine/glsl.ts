/* Pieces of shader that everything shares: a little arithmetic, the curve of film, and the light of the garden. */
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
vec3 film(vec3 x,vec3 grade){ // exposure, colour, contrast
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),
             B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x=max(A*max(x*grade.x,vec3(1e-7)),vec3(1e-7));x=(clamp(log2(x),-12.47393,4.026069)+12.47393)/16.499999;
  vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
  x=pow(max(x,vec3(0.)),vec3(grade.z));x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,grade.y);return clamp(B*x,0.,1.);}
`;
/** the garden all around, at an hour between two hours: sharp (what water shows), soft (what lies behind), and what falls onto a surface */
export const GARDEN = /* glsl */ `
uniform sampler2D uSharp0,uSharp1,uSoft0,uSoft1;uniform float uHour;
uniform vec3 uSun,uSunC,uKey,uKeyC,uFill[9]; // the sun behind, a second light from the front (a cloud, a wall, the moon), and everything else
vec3 wide(vec3 s){s*=s;return s/(1.004-s);}
vec2 pano(vec3 d){return vec2(.5+atan(d.x,-d.z)/(2.*PI),.5+asin(clamp(d.y,-1.,1.))/PI);}
vec3 sharp(vec3 d,float lod){vec2 p=pano(d);return mix(wide(textureLod(uSharp0,p,lod).rgb),wide(textureLod(uSharp1,p,lod).rgb),uHour);}
vec3 soft(vec3 d){vec2 p=pano(d);return mix(wide(textureLod(uSoft0,p,0.).rgb),wide(textureLod(uSoft1,p,0.).rgb),uHour);}
vec3 fill(vec3 n){return max(vec3(0.),uFill[0]*.282095+.488603*(uFill[1]*n.y+uFill[2]*n.z+uFill[3]*n.x)+1.092548*(uFill[4]*n.x*n.y+uFill[5]*n.y*n.z+uFill[7]*n.x*n.z)+uFill[6]*.315392*(3.*n.z*n.z-1.)+uFill[8]*.546274*(n.x*n.x-n.y*n.y));}
`;
/** every surface writes down how far out of focus it is: below zero in front of the sharp distance, above zero behind it */
export const FOCUS = /* glsl */ `uniform vec4 uFocus; // sharp here, how strong, the most in front, the most behind
float blur(float z){return clamp((z-uFocus.x)/max(z,1e-4)*uFocus.y,-uFocus.z,uFocus.w);}
`;
