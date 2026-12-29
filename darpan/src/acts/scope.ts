import { GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, Scene, Vector4, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { light as small } from "../engine/light";
import type { Stage } from "../engine/stage";
import { sizeOf } from "../engine/tex";
import type { Eye } from "../story/eye";
import type { Act, Look } from "../story/look";
import { Bits } from "../world/bits";
import { PRINT } from "../world/mosaic";

/* Three mirrors that lean against each other, and the eye between them. What lies in the triangle is thrown back and forth
   until it fills everything there is, a little darker every time. */
const FRAG = /* glsl */ `${HEAD}${PRINT}in vec2 v;out vec4 o;uniform sampler2D uBits,uPhoto;uniform vec4 uMid; // where the middle is (dots), how long a side of the triangle is, how it is turned
uniform vec4 uHow;  // how many times it is thrown back, how much light, how large the photo is (in sides), the time
uniform vec4 uPart,uLamp,uWarm;
const float K=1.7320508;
void main(){
  vec2 p=(gl_FragCoord.xy-uMid.xy)/uMid.z;float r=length(p),px=1./uMid.z;float c0=cos(uMid.w),s0=sin(uMid.w);p=vec2(c0*p.x+s0*p.y,-s0*p.x+c0*p.y);
  // the triangle stands on its tip, and the tip is in the middle of the picture. Every mirror folds the plane once
  float n=0.,seam=9.;const vec2 A=vec2(K*.5,.5),B=vec2(-K*.5,.5);
  for(int i=0;i<18;i++){float a=dot(p,vec2(A.x,-A.y)),b=dot(p,vec2(B.x,-B.y)),t=p.y-K*.5;if(a<=0.&&b<=0.&&t<=0.)break;if(a>=b&&a>=t)p-=2.*a*vec2(A.x,-A.y);else if(b>=t)p-=2.*b*vec2(B.x,-B.y);else p.y-=2.*t;n+=1.;}
  seam=min(min(-dot(p,vec2(A.x,-A.y)),-dot(p,vec2(B.x,-B.y))),K*.5-p.y);
  vec2 q=(p-vec2(0.,1./K))*K*.985;vec4 m=textureLod(uBits,q*.5+.5,0.),far=textureLod(uBits,q*.5+.5,4.5);
  float here=smoothstep(n-1.,n,uHow.x+.001)*step(n-.999,uHow.x),keep=pow(.925,n);vec2 e=q-uLamp.xy;vec3 back=vec3(.030,.0055,.010)+vec3(1.,.42,.12)*(.055*exp(-dot(e,e)*2.2)+.012)*uLamp.z;
  vec3 c=(back*(1.-m.a*.9)+m.rgb*(1.-.0*m.a)+far.rgb*.10)*keep*mix(vec3(1.),vec3(.90,1.,.93),min(1.,n*.06));c*=.30+.70*smoothstep(0.,.020,seam)+.0*px;c+=vec3(1.,.66,.30)*.05*smoothstep(3.*px,0.,abs(seam-.010))*uLamp.z*keep;c*=here*uHow.y;
  // what it was hiding the whole time
  if(uHow.z>.001){float R=uHow.z,d=r-R,rim=.022;vec2 w=vec2(gl_FragCoord.xy-uMid.xy)/uMid.z/R,uv=uPart.xy+w*vec2(1.,uPart.w)*uPart.z;c*=.34+.66*smoothstep(0.,.55,d);float a=smoothstep(rim+px,rim-px,d);vec2 g=w/max(length(w),1e-4);float u=clamp(d/rim,0.,1.)*2.-1.;float s=dot(normalize(vec3(g*u,sqrt(max(0.,1.-u*u))+.12)),normalize(vec3(uWarm.xy-w,1.1)));vec3 gold=vec3(1.,.62,.24)*(.10+.20*max(0.,s)+1.5*pow(max(0.,s),22.))*uHow.y;c=mix(c,gold,a);c=mix(c,print(texture(uPhoto,uv).rgb)*uHow.y,smoothstep(px,-px,d));}
  o=vec4(c,0.);
}`;
export class Scope implements Act {
  readonly scene = new Scene(); readonly room: [number, number, number, number] = [3, 3, 3, 0]; readonly bits: Bits; /** where the middle is on the screen (0 to 1), and how long a side of the triangle is, in screens */ mid = [.5, .4]; side = .47; roll = 0; turn = 0;
  readonly u = { uBits: { value: null as unknown }, uPhoto: { value: null as Texture | null }, uMid: { value: new Vector4() }, uHow: { value: new Vector4(0, 1, 0, 0) }, uPart: { value: new Vector4(.5, .5, .4, 1) }, uLamp: { value: new Vector4(0, 0, 1, 0) }, /** her flame, seen from the middle of the photo */ uWarm: { value: new Vector4() } };
  constructor(readonly eye: Eye) { this.bits = new Bits(small ? 512 : 768); this.u.uBits.value = this.bits.rt.texture; const q = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u as never, depthWrite: false, vertexShader: "in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}", fragmentShader: FRAG })); q.frustumCulled = false; this.scene.add(q); }
  photo(t: Texture, [x, y, r]: [number, number, number]) { const { width, height } = sizeOf(t); this.u.uPhoto.value = t; this.u.uPart.value.set(x, 1 - y, r, width / height); }
  tick(t: number, dt: number, l: Look) { const { stage, carry } = this.eye, k = stage.height / stage.cssH; this.u.uHow.value.w = t; this.u.uMid.value.set(this.mid[0] * stage.width, (1 - this.mid[1]) * stage.height, this.side * Math.min(stage.cssW, stage.cssH) * k, this.roll); this.bits.tick(dt, this.turn);
    // where her flame is between the mirrors: folded like everything else
    const m = this.u.uMid.value, K = Math.sqrt(3), px = (carry.x * k - m.x) / m.z, py = ((stage.cssH - carry.y) * k + carry.size * k * .45 - m.y) / m.z; let x = Math.cos(m.w) * px + Math.sin(m.w) * py, y = -Math.sin(m.w) * px + Math.cos(m.w) * py; this.u.uWarm.value.set(px / Math.max(.05, this.u.uHow.value.z), py / Math.max(.05, this.u.uHow.value.z), 0, 0);
    for (let i = 0; i < 24; i++) { const a = x * K * .5 - y * .5, b = -x * K * .5 - y * .5, c = y - K * .5; if (a <= 0 && b <= 0 && c <= 0) break; if (a >= b && a >= c) { x -= 2 * a * K * .5; y += a; } else if (b >= c) { x += 2 * b * K * .5; y += b; } else y -= 2 * c; }
    const X = x * K * .985, Y = (y - 1 / K) * K * .985, w = l.burn * (.9 + .1 * Math.sin(t * 9.1) * Math.sin(t * 3.7)); this.u.uLamp.value.set(X, Y, w, 0); this.bits.u.uLamp.value.set(X, Y, w, t); }
  before(stage: Stage) { this.bits.draw(stage.gl); }
}
