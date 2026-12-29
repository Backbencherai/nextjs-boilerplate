// noise that is soft
float fN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
// a flame. q: measured in flames, x across, y from the wick (0) to the tip (1). sway: how it leans at the tip and in the middle. tall: how high it burns. w: how strong. t: time
vec4 flame(vec2 q,vec2 sway,float tall,float w,float t){
  float y=q.y/max(tall,.05),e=clamp(y,0.,1.25);
  float wob=(fN(vec2(y*2.1-t*2.7,7.))-.5)*.11*e+(fN(vec2(y*4.6-t*6.2,3.))-.5)*.05*e*e;
  float x=q.x-sway.x*e*e*.62-sway.y*sin(min(e,1.)*3.14159)*.22-wob*tall,u=clamp((y-.30)/.70,0.,1.);
  float b=(.30-y)/.335,s=(y<.30?sqrt(max(0.,1.-b*b)):pow(max(cos(u*1.5707),0.),1.12)*(1.+.10*u))*.132*mix(1.12,1.,tall);
  float d=abs(x)/max(s,1e-4),soft=mix(.16,.62,e),body=y<-.035||y>1.?0.:smoothstep(1.04,1.04-soft,d);
  float hot=smoothstep(.10,.44,y)*(1.-.30*smoothstep(.72,1.,y)),dark=smoothstep(1.,.15,length(vec2(x/.092,(y-.155)/.185)));
  vec3 c=mix(vec3(1.,.25,.018),vec3(1.,.545,.120),smoothstep(1.02,.42,d));c=mix(c,vec3(1.,.34,.045),smoothstep(.62,1.,y)*.55);
  c*=body*(.05+hot)*(1.-.90*dark)*4.2;
  // the blue foot: a thin skin around the place where it turns into light
  float foot=smoothstep(.50,.96,d)*smoothstep(1.20,1.,d)*smoothstep(.34,.06,y)*smoothstep(-.035,.02,y);c+=vec3(.022,.105,1.)*foot*.36+vec3(.05,.035,.20)*body*smoothstep(.30,.0,y)*.35;
  vec2 g=vec2(x*1.15,y-.52);float r=length(g);float halo=exp(-r*5.2)*.62+exp(-r*2.1)*.085;
  return vec4((c+vec3(1.,.40,.10)*halo*smoothstep(1.9,.9,length(q-vec2(0.,.45))))*w,clamp(body*(.12+hot)*1.4,0.,1.)*w);
}
// a match, in the same measure. The flame sits on its head. lean: how it is held. lit: 0 to 1. burnt: how much of it is coal. moon: what little light there is without a flame
vec4 stick(vec2 q,float lean,float lit,float burnt,float moon,float t,float px){
  float c0=cos(lean),s0=sin(lean);vec2 l=vec2(q.x*c0+q.y*s0,-q.x*s0+q.y*c0);l.x+=burnt*.05*smoothstep(-burnt*1.6,.1,l.y)*sin(l.y*3.+1.);
  float coal=smoothstep(-burnt-.10,-burnt+.10,l.y+(fN(l*vec2(30.,14.))-.5)*.12)*step(.001,burnt),w=.050*(1.-.30*coal);
  float d=max(abs(l.x)-w,max(l.y-.02,-l.y-3.9));vec2 h=(l-vec2(0.,-.045))/(vec2(.092,.150)*(1.-.22*lit*step(.05,burnt)));float r=length(h),dh=(r-1.)*.09;bool head=dh<0.;
  float a=smoothstep(px,-px,min(d,dh));if(a<=0.)return vec4(0.);
  float fibre=fN(vec2(l.x*70.,l.y*2.4))*.6+fN(vec2(l.x*160.,l.y*7.))*.4,edge=smoothstep(.28,.36,l.x/w);
  vec3 col;float up;
  if(head){float z=sqrt(max(0.,1.-r*r)),n=fN(l*90.);vec3 N=normalize(vec3(h.x,h.y,z)+(n-.5)*.5);col=mix(vec3(.330,.036,.026),vec3(.013,.010,.009),smoothstep(.0,.12,burnt))*(.65+.7*n);up=.35+.65*max(0.,N.y)+.25*z;col=col*(vec3(.12,.16,.26)*moon*(max(0.,N.x*.55+N.y*.6+N.z*.45))+vec3(1.,.55,.22)*lit*up*1.4)+vec3(.55,.60,.75)*moon*.030*pow(max(0.,dot(N,normalize(vec3(.45,.6,.7)))),18.);
    col+=vec3(1.,.17,.012)*lit*smoothstep(.50,.80,n)*smoothstep(-.9,.6,h.y)*.55;}
  else{vec3 wood=mix(vec3(.60,.385,.20),vec3(.80,.57,.33),fibre)*mix(1.,.62,edge);wood=mix(wood,vec3(.017,.013,.011)*(.6+.9*fibre),coal);
    float dist=.30-l.y;up=1.25/(dist*dist+.32)*smoothstep(-3.85,-1.5,l.y);col=wood*(vec3(.12,.16,.26)*moon*mix(.55,1.,edge)*smoothstep(-3.6,-.4,l.y)+vec3(1.,.55,.22)*lit*up*mix(1.,.72,edge));
    float glow=smoothstep(.0,.5,coal)*smoothstep(1.,.45,coal);col+=vec3(1.,.20,.015)*lit*glow*(.4+1.4*smoothstep(.35,.75,fN(vec2(l.x*50.+t*.2,l.y*18.-t*.35))));}
  return vec4(col,a);
}
