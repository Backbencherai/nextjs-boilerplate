// The first page draws the same dot on the same paper in the same light as the program does later (sun.ts, floor.ts, dot.ts),
// only with one ray for every spot of the screen instead of a whole workshop.
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float soften(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
vec3 film(vec3 x,vec3 g){
  x=max(x*g.x,vec3(0.));float top=max(x.r,max(x.g,x.b));x=mix(x,vec3(dot(x,vec3(.25,.60,.15))),.035+.45*smoothstep(1.2,9.,top));
  float y=dot(x,vec3(.2126,.7152,.0722));x=max(mix(vec3(y),x,g.y),vec3(0.));
  const float m=.24,l=.42;float a=1.,l0=(1.-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a/(1.-S1);
  vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2,T=m*pow(x/m,vec3(g.z)),S=1.-(1.-S1)*exp(-C2*(x-S0)),L=m+a*(x-m);
  x=clamp(T*w0+L*w1+S*w2,0.,1.);return mix(1.055*pow(x,vec3(1./2.4))-.055,x*12.92,lessThan(x,vec3(.0031308)));}
uniform vec2 uRes;uniform vec4 uCam,uBall,uLeaf;uniform mat3 uRoll;uniform sampler2D uLeaves,uRoom;
const vec3 SUN=vec3(-.61425,.61425,-.49537),SUNC=vec3(7.6,6.5,4.95),PAPER=vec3(.86,.80,.69),UP=vec3(0.,1.,0.);
vec3 soft(vec3 n){return max(vec3(.05),vec3(.9846,.9846,.9751)+vec3(.8613,.8767,.9261)*n.y+vec3(.2289,.0181,-.2032)*n.z+vec3(-.1117,-.3011,-.4878)*n.x+vec3(-.2049,-.3616,-.5632)*n.x*n.y+vec3(.0067,-.1537,-.3578)*n.y*n.z+vec3(.7998,.8450,.8642)*n.x*n.z+vec3(.1322,.1108,.0815)*(3.*n.z*n.z-1.)+vec3(.0456,.0595,.0480)*(n.x*n.x-n.y*n.y));}
vec3 room(vec3 d,float l){vec2 p=d.xz/sqrt(1.+max(d.y,0.));p*=min(1.,.985/max(length(p),1e-4));vec3 c=textureLod(uRoom,vec2(p.x*.5+.5,.5-p.y*.5),l).rgb;return c*c*22.8;}
float leaves(vec3 w){vec2 p=(w.xz-SUN.xz*(w.y/SUN.y))/64.;float a=textureLod(uLeaves,p+uLeaf.zw,0.).r*textureLod(uLeaves,p*.73+uLeaf.wz*.6+.37,0.).g;return mix(1.,a,.62);}
float shadow(vec3 g){vec3 d=uBall.xyz-g;float t=dot(d,SUN);if(t<=0.)return 1.;float e=.03+.055*t;return smoothstep(uBall.w-e,uBall.w+e,length(d-SUN*t));}
vec3 near(vec2 q){float r=uBall.w,y=max(0.,uBall.y-r*(1.-uLeaf.x)),d=length(q-uBall.xz),h=r+y,z=d*d+h*h,k=r*r*h/(z*sqrt(z));k+=exp(-max(d-r*.5,0.)*3.)*.45*exp(-y*3.);float e=1.-smoothstep(.75,1.,d/(r*2.5+2.));k=min(k,.95)*e;return 1.-k*vec3(.86,.975,.97)-e*.13*exp(-max(d-r*.6,0.)*.55)*vec3(0.,1.,.95);}
vec3 floorAt(vec3 g){return PAPER*(SUNC*SUN.y*shadow(g)*.83+soft(UP)*near(g.xz));}
vec3 see(vec2 px){
  vec2 e=px/uRes*2.-1.;e.y-=uCam.z;float t=.249328;vec3 O=vec3(0.,1.1+uCam.x*.44395,uCam.x*.89605),f=vec3(0.,-.44395,-.89605),u=vec3(0.,.89605,-.44395),d=normalize(f+vec3(1.,0.,0.)*e.x*t*uCam.y+u*e.y*t);
  vec3 w=O+d*(O.y/max(-d.y,1e-3)),v=-d,c;float z=length(w-O);
  {vec2 q=w.xz;vec4 g=vec4(soften(vec2(q.x*.92+q.y*.39,q.y*.92-q.x*.39)*vec2(3.6,19.)),soften(vec2(q.x*.17-q.y*.98,q.y*.17+q.x*.98)*vec2(3.1,21.)+7.),soften(vec2(q.x*.71-q.y*.71,q.x*.71+q.y*.71)*vec2(4.3,23.)+19.),soften(vec2(q.x*.34+q.y*.94,q.y*.34-q.x*.94)*vec2(3.3,17.)+31.))-.5;float k=.30*exp(-z*.012)*smoothstep(150.,40.,z);vec3 n=normalize(vec3((g.x+g.y)*k,1.,(g.z+g.w)*k)),base=PAPER*(.985+.03*soften(q*.21)+.035*(g.x+g.z));
    c=base*(SUNC*max(dot(n,SUN),0.)*shadow(w)*leaves(w)+soft(n)*near(w.xz));c+=room(normalize(reflect(d,UP)+vec3(0.,.25,0.)),5.)*pow(1.-max(v.y,0.),5.)*.2;}
  // the ball: squashed a little, so the ray is stretched instead
  float s=uLeaf.x,r=uBall.w;vec3 k=vec3(sqrt(max(1.-s,.2)),1./(1.-s),sqrt(max(1.-s,.2))),o=(O-uBall.xyz)*k,q=d*k;float ql=length(q);q/=ql;float b=-dot(o,q),far=length(o+q*b),p1=b/ql*t*2./uRes.y,a=sat((r-far)/p1+.5);
  if(a>0.){vec3 h=o+q*(b-sqrt(max(r*r-far*far,0.))),n=normalize(h*k),W=uBall.xyz+h/k,p=normalize(h)*uRoll;
    float A=acos(clamp(p.y,-1.,1.)),pole=min(A,PI-A),held=smoothstep(.115,.085,pole),ring=sin(A*71.)*.5+sin(A*167.+1.)*.5;vec3 T=p.y*p-UP;T/=max(length(T),.05);n=normalize(n+ring*.006*T);
    vec3 base=mix(vec3(.60,.0075,.014)*(.95+.05*ring),vec3(.60,.36,.19)*.95,held*.85);float gloss=mix(1.,.3,held);
    float nv=max(dot(n,v),.04),nl=dot(n,SUN),foot=sat(W.y/(r*1.5));vec3 close=vec3(mix(.28,1.,smoothstep(0.,1.,foot*.62+.38*sat(n.y*.5+.5)))),S=SUNC*leaves(W);
    float up=.5-.5*n.y;vec3 g=vec3(W.x+n.x*r*.9,0.,W.z+n.z*r*.9),back=PAPER*(SUNC*SUN.y*shadow(g)*.72+soft(UP)*.8)*up*up*1.5;
    vec3 B=base*(S*max(nl,0.)+(soft(n)+back)*close)+base*base*S*.10*sat(.45+nl)*(1.-max(nl,0.));
    float F=.04+mix(.22,.55,gloss)*pow(1.-nv,5.),rough=mix(3.4,.55,gloss);vec3 m=reflect(d,n),hit=W+m*min(W.y/max(-m.y,.02),60.);B+=mix(room(vec3(m.x,max(m.y,0.),m.z),rough),floorAt(hit),smoothstep(.20,-.20,m.y))*F*mix(.35,1.,gloss)*mix(vec3(1.),close,.75);
    vec3 H=normalize(v+SUN);float nh=max(dot(n,H),0.),a1=mix(.30,.055,gloss),a2=a1*a1,Q=nh*nh*(a2-1.)+1.;B+=S*max(nl,0.)*min(a2/(PI*Q*Q),70.)*F*mix(.2,.42,gloss);
    c=mix(c,B,a);}
  vec2 i=px/uRes*2.-1.;c*=1.-.10*smoothstep(.35,1.5,dot(i,i)*.75);return film(c,vec3(.2,1.1,1.25));}
