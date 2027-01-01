import { InstancedBufferAttribute, InstancedBufferGeometry, Vector2, Vector4, type IUniform, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { work } from "./kit";
import { PRINT, Thing } from "./things";
import { LAC as L, type Uniforms } from "./wood";

/* Picture cubes: a picture that was cut into pieces and glued onto wooden cubes. They come hopping from everywhere and stack
   themselves up. And when they roll over, there is another picture on their next side. */
const MOVE = /* glsl */ `in vec3 position,normal;in vec3 work;in vec4 iCell; // the middle of this cube, when it lands, luck
uniform mat4 uM;uniform mat4 viewMatrix,projectionMatrix;uniform float uT,uCube;uniform vec4 uGrid,uRoll,uFrom; // how many; how far the roll has come, where it goes to, how much one waits for the other; where they come from
mat3 about(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(a.x*a.x*k+c,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s,a.x*a.y*k-a.z*s,a.y*a.y*k+c,a.y*a.z*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,a.z*a.z*k+c);}
float place(out vec3 w,out vec3 n,out vec3 face){
  vec2 d=uRoll.yz;float wait=(dot(iCell.xy/uGrid.xy*2.,uGrid.w<0.?d:-d)*.5+.5)*.8+iCell.w*.2,k=clamp(uRoll.x*(1.+uRoll.w)-wait*uRoll.w,0.,1.);k=k*k*(3.-2.*k);float a=k*PI*.5;
  // which side is the picture on? 0: in front now, 1: the one that will be
  face=vec3(-1.,0.,0.);if(normal.z>.5)face=vec3(0.,position.xy);else if(uRoll.x>0.&&dot(normal.xy,-d)>.5)face=vec3(1.,abs(d.x)>.5?vec2(position.z*sign(d.x),position.y):vec2(position.x,position.z*sign(d.y)));
  mat3 R=abs(d.x)>.5?about(vec3(0.,1.,0.),a*sign(d.x)):about(vec3(1.,0.,0.),-a*sign(d.y));vec3 p=R*position;n=R*normal;p.z+=(abs(sin(a))+abs(cos(a))-1.)*.5+.30*sin(k*PI);
  float t=uT-iCell.z,T=.85+.3*iCell.w;if(t<-T){w=vec3(0.,-90.,0.);return 0.;}vec3 c=(uM*vec4(iCell.xy*uCube,0.,1.)).xyz;mat3 M=mat3(uM);
  if(t<0.){float u=1.+t/T,g=iCell.w*6.283*3.;vec3 from=uFrom.xyz+vec3(cos(g),0.,sin(g))*uFrom.w;vec3 ax=normalize(vec3(sin(g*3.),cos(g*2.),.4));mat3 S=about(ax,(1.-u)*(5.+4.*iCell.w));p=S*p;n=S*n;c=mix(from,c,1.-(1.-u)*(1.-u))+vec3(0.,sin(u*PI)*(9.+14.*iCell.w),0.);}
  w=c+M*(p*uCube*1.004);n=normalize(M*n);
  // once all of them lie still, nobody can see a side between two cubes: then it isn't there
  if(uRoll.x<=0.&&uT>uGrid.z&&normal.z<.5){vec2 e=iCell.xy+normal.xy*.9;if(normal.z<-.5||max(abs(e.x)*2./uGrid.x,abs(e.y)*2./uGrid.y)<1.)return 0.;}return 1.;}`;
const VERT = `${HEAD}${MOVE}out vec3 vW,vN,vP,vK;flat out float vTone;flat out vec3 vC;flat out vec2 vL;void main(){vec3 w,n,f;if(place(w,n,f)<.5){gl_Position=vec4(2.,2.,2.,1.);return;}vW=w;vN=n;vTone=work.x;vP=position*uCube+iCell.xyx;vK=vec3(work.x,2.,position.x);if(f.x>-.5){vTone=7.;vK.y=f.x;vP=vec3((iCell.xy+f.yz)/uGrid.xy+vec2(0.,.5),0.);}vC=vec3(mod(iCell.w*53.,1.)<.5?12.:3.,0.,0.);vL=vec2(iCell.w*9.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const CAST = `${HEAD}${MOVE}out float vH;void main(){vec3 w,n,f;if(place(w,n,f)<.5){gl_Position=vec4(2.,2.,2.,1.);return;}vH=w.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
// the joints between two cubes: a fine groove in the picture itself. From further away one does not see them any more
const TWO = PRINT.replace("uniform sampler2D uPic;", "uniform sampler2D uPic,uNext;uniform vec4 uGrid;").replace("vec3 p=unfilm(texture(uPic,uv).rgb);", "vec2 cell=uv*uGrid.xy,fw=max(vec2(.014),fwidth(cell)),j=(1.-smoothstep(vec2(0.),fw*1.25,.5-abs(fract(cell)-.5)))*min(vec2(1.),.030/fw);vec3 p=unfilm((vK.y>.5?texture(uNext,uv):texture(uPic,uv)).rgb)*(1.-.36*max(j.x,j.y));");
export class Cubes extends Thing {
  readonly a: IUniform<Texture | null>; readonly b: IUniform<Texture | null>; readonly roll: IUniform<Vector4>; readonly clock: IUniform<number>; readonly from: IUniform<Vector4>; readonly bright: IUniform<Vector4>; /** how many, when the last one has landed, and -1 if the wave runs towards the direction they roll in */ readonly grid: IUniform<Vector4>; readonly cube: IUniform<number>; readonly w: number; readonly h: number;
  /** when: the second in which the cube in this column and row (from below) stands in its place */
  constructor(shared: Uniforms, readonly nx: number, readonly ny: number, readonly size: number, when: (x: number, y: number, luck: number) => number = () => -99) {
    const g = work((w) => { w.move({ y: -.5 }, (q) => q.box(1, 1, 1, 0, [3, 3, 3, 3, 3, 3])); }), q = new InstancedBufferGeometry(), A = new Float32Array(nx * ny * 4); for (const [k, v] of Object.entries(g.attributes)) q.setAttribute(k, v);
    // a cube without round edges: only its six sides, nothing in between
    { const I = g.index!.array, N = g.attributes.normal, l: number[] = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], same = (u: number, v: number) => N.getX(u) * N.getX(v) + N.getY(u) * N.getY(v) + N.getZ(u) * N.getZ(v) > .9; if (same(a, b) && same(b, c)) l.push(a, b, c); } q.setIndex(l); }
    let last = -99; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x, luck = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1, t = when(x, y, luck); last = Math.max(last, t); A.set([x - (nx - 1) / 2, y - (ny - 1) / 2, t, luck], i * 4); } q.setAttribute("iCell", new InstancedBufferAttribute(A, 4)); q.instanceCount = nx * ny;
    const a: IUniform<Texture | null> = { value: null }, b: IUniform<Texture | null> = { value: null }, roll = { value: new Vector4(0, -1, 0, 1.6) }, clock = { value: 0 }, from = { value: new Vector4(0, 0, 0, 40) }, bright = { value: new Vector4(1, 1, 1, .0) };
    const grid = { value: new Vector4(nx, ny, last, 0) }, cube = { value: size }; super(q, shared, [L.wood], null, { frag: TWO, vert: VERT, shadow: CAST, more: { uPic: a, uNext: b, uRoll: roll, uT: clock, uFrom: from, uCube: cube, uGrid: grid, uSize: bright } }); this.grid = grid; this.cube = cube; this.a = a; this.b = b; this.roll = roll; this.clock = clock; this.from = from; this.bright = bright; this.w = nx * size; this.h = ny * size;
  }
}
void Vector2;
