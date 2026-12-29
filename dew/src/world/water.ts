/* How water looks. A drop is a lens: what is behind it shows upside down in it and very small, its rim is dark or bright, its skin
   mirrors a little, and where the light comes in there is a spark. */
export const WATER = /* glsl */ `
uniform vec4 uAbove,uBelow; // what hangs over the drop (a leaf) or lies under it: its colour, and how much of it there is
/** what a look that leaves the water sees */
vec3 around(vec3 d,float lod){vec3 c=min(sharp(d,lod),vec3(14.));float a=acos(clamp(dot(d,uSun),-1.,1.));c+=uSunC*(smoothstep(.075,.05,a)*5.+exp(-a*9.)*.35);c=mix(c,uAbove.rgb*(fill(vec3(0.,1.,0.))*.6+uSunC*.14+uKeyC*.05),uAbove.a*smoothstep(.55,.80,d.y+d.z*.12));
  // on a lotus leaf there is air under the water: there it shines like silver
  // over a pond the lower half of the world is water: dark when one looks into it, a mirror when one looks across
  if(uBelow.a>1.5){float f=.05+.95*pow(1.-min(1.,abs(d.y)),4.);c=mix(c,mix(uBelow.rgb*(fill(vec3(0.,1.,0.))+uKeyC*.08),min(sharp(vec3(d.x,-d.y,d.z),max(lod,2.)),vec3(9.)),f),smoothstep(.02,-.02,d.y));}
  else if(uBelow.a>0.){float k=uBelow.a*smoothstep(.04,-.06,d.y);vec3 l=uBelow.rgb*(fill(vec3(0.,1.,0.))*.9+uKeyC*.20+uSunC*.05),s=min(sharp(normalize(vec3(d.x,.25-d.y,d.z)),max(lod,3.)),vec3(6.))*.95+uKeyC*.05;c=mix(c,mix(l,s,smoothstep(-.12,-.55,d.y)*.85),k);}
  return c;}
/** a look into a ball of water. rd: the look, n: the skin there, q: the place seen from the middle, in radii. lod: how small the drop is on the screen */
vec3 inside(vec3 rd,vec3 n,vec3 q,float lod,float colours){vec3 w=refract(rd,n,.7502),sum=vec3(0.);float b0=dot(w,q),d0=b0*b0-dot(q,q)+1.,t=max(d0>0.?-b0+sqrt(d0):.3,.12);vec3 e=normalize(q+w*t);
  float cs=dot(w,e),k=1.-1.7769*(1.-cs*cs);
  if(k<=0.){vec3 r=reflect(w,-e);t=max(-2.*dot(r,e),.12);vec3 f=normalize(e+r*t);vec3 o=refract(r,-f,1.333);return around(dot(o,o)<.1?r:o,lod)*.75;}
  // red bends less than blue: thin seams of colour, only near the rim
  vec3 o=refract(w,-e,1.333);if(colours<=0.)return around(o,lod);vec3 a=refract(w,-e,1.333-.017*colours),b=refract(w,-e,1.333+.017*colours);if(dot(a,a)<.1)a=o;if(dot(b,b)<.1)b=o;return vec3(around(a,lod).r,around(o,lod).g,around(b,lod).b);}
/** the skin: a faint mirror, and the light itself as a spark. px: size of a dot of the screen in radii of the drop */
vec3 skinOf(vec3 rd,vec3 n,float px,float lod,out float F,vec3 spark){float nv=max(dot(n,-rd),0.);F=.02+.98*pow(1.-nv,5.);vec3 r=reflect(rd,n),c=F*min(sharp(r,lod),vec3(9.));float e=min(2600.,.55/max(px*px,1e-6)),s=max(dot(r,spark),0.);c+=uKeyC*(pow(s,e)*e*.016+pow(s,70.)*.035)*step(-.3,dot(n,spark));s=max(dot(r,uSun),0.);c+=uSunC*pow(s,e)*e*.012*step(-.05,dot(n,uSun));return c;}
`;
