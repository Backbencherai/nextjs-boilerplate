// light in, what a screen shows out: bright colours bend towards white the way film does
vec3 film(vec3 x,vec3 grade){ // exposure, colour, contrast
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),
             B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x=max(A*max(x*grade.x,vec3(1e-7)),vec3(1e-7));x=(clamp(log2(x),-12.47393,4.026069)+12.47393)/16.499999;
  vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
  x=pow(max(x,vec3(0.)),vec3(grade.z));x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,grade.y);return clamp(B*x,0.,1.);}
