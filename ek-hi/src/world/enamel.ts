/* What every tile is made of: a thick, smooth glaze over a warm body, like old dominoes and good crockery. */
export const ENAMEL = /* glsl */ `
/** the sky in a smooth surface, down below the bright salt */
vec3 glance(vec3 R){vec3 e=env(R);return mix(uDown*1.05,e,smoothstep(-.10,.05,R.y));}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
/** base: its colour, n: which way it looks, V: to the eye, r: how rough, sh: how much sun reaches it, ao: how much sky, thin: how much light comes through from behind */
vec3 enamel(vec3 base,vec3 n,vec3 V,float r,float sh,float ao,float thin){
  vec3 L=uSunDir,H=normalize(L+V);float nl=dot(n,L),nv=max(dot(n,V),.03),nh=max(dot(n,H),0.),fr=.04+.96*pow(1.-nv,5.),fh=.04+.96*pow(1.-max(dot(V,H),0.),5.);
  float wrap=max((nl+.18)/1.18,0.);vec3 sky=(n.y>0.?mix(uSide,uUp,n.y*n.y):mix(uSide,uDown,n.y*n.y))+uDown*.30*(1.-abs(n.y));
  vec3 c=base*(uSunC*mix(max(nl,0.),wrap*wrap,.35)*sh+sky*ao*(1.+.45*base*(1.-ao)));
  c+=base*base*uSunC*thin*sh*.55*pow(max(dot(-V,L),0.),3.);
  vec3 R=reflect(-V,n);c=c*(1.-fr*.8)+glance(R)*fr*ao*(1.-.35*r);
  c+=uSunC*sh*max(nl,0.)*fh*(ggx(nh,r)*.55+ggx(nh,r*.42)*.45)*.9;return c;}
/** gold leaf */
vec3 gilt(vec3 tone,vec3 n,vec3 V,float r,float sh,float ao){vec3 L=uSunDir,H=normalize(L+V),R=reflect(-V,n);vec3 f=tone+(1.-tone)*pow(1.-max(dot(n,V),0.),5.);return f*(glance(R)*ao*1.15+uSunC*sh*max(dot(n,L),0.)*(ggx(max(dot(n,H),0.),r)*.55+.16));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
`;
