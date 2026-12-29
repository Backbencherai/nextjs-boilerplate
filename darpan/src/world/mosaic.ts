import { Vector3, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { sizeOf } from "../engine/tex";
import { random } from "../lib/random";
import { inside, type Point } from "./arch";
import { empty, Pieces, SEEN } from "./pieces";

/** a photo keeps its colours although the picture goes through the curve of a film afterwards */
export const PRINT = /* glsl */ `vec3 print(vec3 s){vec3 c=pow(s,vec3(2.2));return c*1.06/(1.10-c);}`;
/* One large mirror made of many small ones. At first each of them looks somewhere else. When all of them have turned the
   same way, they show one picture: the one that was in front of them the whole time. */
const FRAG = /* glsl */ `${HEAD}${CANDLE}${FOCUS}${SEEN}${PRINT}
in vec2 vQ;in vec3 vP;flat in vec4 vForm;flat in vec4 vLuck;flat in vec3 vX,vY,vN,vAt;in float vZ;flat in float vHere;out vec4 o;
uniform vec3 cameraPosition;uniform sampler2D uPhoto;
uniform vec4 uPic;   // where its middle is, how wide it is, its light
uniform vec4 uTurn;  // where the turning begins, how far it has come, how soft
uniform vec4 uSet;   // how far behind the glass the picture stands, how crooked they are at first, height by width of the picture, how much of the flame they still show
float whole(vec3 at,vec4 l){return clamp((uTurn.z-distance(at.xy,uTurn.xy)-l.w*uTurn.w*.7)/uTurn.w,0.,1.);}
void main(){
  float k=whole(vAt,vLuck),e=vForm.x;vec2 a=abs(vQ);float d=max(a.x,a.y)-e,aa=max(fwidth(d),1e-5);
  // it swings a little before it stands still
  float s=(1.-k)*(1.-k)*cos(k*11.)*step(k,.9999);vec2 tilt=(vLuck.xy-.5)*2.*uSet.y*s;tilt+=normalize(vLuck.xy-.5+1e-3)*uSet.y*.35*s;
  float edge=smoothstep(-e*.16,-e*.02,d)*(1.-smoothstep(.75,1.,k));vec2 g=a.x>a.y?vec2(sign(vQ.x),0.):vec2(0.,sign(vQ.y));vec2 n2=tilt+g*edge*.22;
  vec3 v=normalize(vP-cameraPosition),n=normalize(vX*n2.x+vY*n2.y+vN),r=reflect(v,n);
  vec3 c=around(vP,r)*vec3(.93,.93,.87);
  // the flame, exactly where it would be seen in this mirror
  for(int i=0;i<4;i++){if(uFire[i].w<.002)continue;vec3 l=uFire[i].xyz-vP;float t=dot(l,r);if(t<0.)continue;vec3 q=vP+r*t-uFire[i].xyz;float h=.10;vec2 f=vec2(dot(q,normalize(cross(r,vec3(0.,1.,0.)))),q.y)/h;float m=uFire[i].w*uSet.w*(1.-k);c+=little(f)*m*34.+vec3(1.,.36,.07)*m*.34*exp(-dot(q,q)*30.);}
  if(r.z>.05&&uPic.w>0.){vec2 at=vP.xy+r.xy/r.z*uSet.x,uv=(at-uPic.xy)/vec2(uPic.z,uPic.z*uSet.z)+.5;vec2 b=smoothstep(vec2(0.),vec2(.015),uv)*smoothstep(vec2(0.),vec2(.015),1.-uv);float in_=b.x*b.y;vec3 p=print(textureLod(uPhoto,uv,0.).rgb)*uPic.w;c=mix(c,p+c*(.10*(1.-k)+(uOpen.w>0.?0.:.02)),in_*smoothstep(.0,.55,k));}
  c*=1.+edge*.8;float gap=smoothstep(-aa,aa,d+e*.022*(1.-smoothstep(.8,1.,k)))*(1.-smoothstep(.86,1.,k));c=mix(c,vec3(.012,.007,.004),gap);
  o=vec4(c*smoothstep(0.,.25,vHere),blur(vZ));
}`;
export class Mosaic {
  readonly pieces: Pieces; readonly mesh;
  readonly u = { uPhoto: { value: null as Texture | null }, uPic: { value: new Vector4(0, 1.42, 1.96, 1) }, uTurn: { value: new Vector4(0, 1.2, -1, .9) }, uSet: { value: new Vector4(.30, .30, 1.42, 1) } };
  constructor(line: Point[], z: number, side: number, shared: Record<string, IUniform>) {
    const set = empty(), rnd = random(21), h = side * .5, wide = line.reduce((m, p) => Math.max(m, p[0]), 0) + side, lo = line.reduce((m, p) => Math.min(m, p[1]), 9) - side, hi = line.reduce((m, p) => Math.max(m, p[1]), -9) + side, d = side / Math.SQRT2, q = Math.PI / 8;
    const grown = line.map(([x, y]) => [x * 1.10, y + (y - (lo + hi) / 2) * .09] as Point);
    for (let j = Math.floor(lo / d); j <= Math.ceil(hi / d); j++) for (let i = -Math.ceil(wide / d); i <= Math.ceil(wide / d); i++) { if ((i + j) & 1) continue; const x = i * d, y = j * d; if (!inside(grown, x, y)) continue; set.at.push(x, y, z); set.turn.push(0, 0, Math.sin(q), Math.cos(q)); set.form.push(h, h, 4, 0); set.luck.push(rnd(), rnd(), rnd(), rnd()); }
    this.pieces = new Pieces(set, { ...shared, ...this.u } as Record<string, IUniform>, FRAG); this.mesh = this.pieces.mesh;
  }
  /** the mirror next to x, y gets turned so that somebody at eye sees the fire in it. Gives back where it is */
  aim(x: number, y: number, fire: Vector3, eye: Vector3) {
    const g = this.pieces.mesh.geometry, at = g.getAttribute("iAt"), luck = g.getAttribute("iLuck"); let i = 0, best = 9; for (let k = 0; k < at.count; k++) { const d = Math.hypot(at.getX(k) - x, at.getY(k) - y); if (d < best) { best = d; i = k; } }
    const p = new Vector3(at.getX(i), at.getY(i), at.getZ(i)), h = fire.clone().sub(p).normalize().add(eye.clone().sub(p).normalize()), a = h.x / h.z, b = h.y / h.z, c = Math.SQRT1_2, u = (a + b) * c, v = (b - a) * c, l = Math.hypot(u, v) || 1e-4, s = this.u.uSet.value.y, d = Math.min(.48, Math.max(.01, (l / s - .35) / 2)); luck.setXYZW(i, .5 + (u / l) * d, .5 + (v / l) * d, luck.getZ(i), 0); luck.needsUpdate = true; return p;
  }
  photo(t: Texture, wide = this.u.uPic.value.z) { this.u.uPhoto.value = t; const { width, height } = sizeOf(t); this.u.uSet.value.z = height / width; this.u.uPic.value.z = wide; }
}
