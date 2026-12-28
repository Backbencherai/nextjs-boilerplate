import { BoxGeometry, Color, GLSL3, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, RawShaderMaterial, Texture, Vector3, Vector4, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { lens, LENS } from "../engine/lens";
import { U } from "../sky/mood";
import { ENAMEL } from "./enamel";
import { SHADE, shade } from "./shade";

/* One big tile. Its face has been painted by hand (faces.ts): the paint lies a little deeper than the glaze around it. */
const shapes = new Map<string, BufferGeometry>();
const shape = (w: number, h: number, t: number, r: number) => { const k = [w, h, t, r].map((x) => x.toFixed(4)).join(); let g = shapes.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, t, 5, r); g.translate(0, h / 2, 0); shapes.set(k, g); } return g; };
/** a drawing becomes the face of a tile */
export function face(c: HTMLCanvasElement | ImageBitmap): Texture { const t = new Texture(c as HTMLCanvasElement); t.colorSpace = NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }
export type Paint = { base: string; /** how much of the paint is gold leaf */ gold?: number };
export const srgb = (c: string) => { const q = new Color(c); return new Vector3(q.r, q.g, q.b); }; // three keeps colours linear
let blank: Texture | null = null; const none = () => { if (!blank) { const c = document.createElement("canvas"); c.width = c.height = 4; c.getContext("2d")!.clearRect(0, 0, 4, 4); blank = face(c); } return blank; };
export class Slab {
  readonly group = new Group(); readonly mesh: Mesh; readonly dark: Mesh; readonly u; readonly size: Vector3;
  constructor(w: number, h: number, t: number, o: Paint & { front?: Texture; back?: Texture; round?: number; grain: Texture | null }) {
    this.size = new Vector3(w, h, t); const g = shape(w, h, t, o.round ?? Math.min(w, t) * .16);
    this.u = { uBase: { value: srgb(o.base) }, uArt: { value: o.front ?? none() }, uArt2: { value: o.back ?? none() }, uGold: { value: o.gold ?? 0 }, uDim: { value: new Vector4(w, h, t, 1) }, uGrain: { value: o.grain }, /** 1: old and tall, with salt on its foot */ uAge: { value: 0 }, /** a photograph instead of paint: front and back */ uPhoto: { value: null as Texture | null }, uPhotoK: { value: 0 }, uPhotoBox: { value: new Vector4(0, 0, 1, 1) }, uGlow: { value: 0 }, uFoot: { value: 1 }, uAir: { value: 0 }, uFar: { value: new Vector3() }, uCut: { value: 0 } };
    const all = { ...U, ...shade.u, uLens: lens, ...this.u };
    this.mesh = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: all, vertexShader: `${HEAD}in vec3 position,normal;uniform mat4 modelMatrix,projectionMatrix,viewMatrix;out vec3 vW,vN,vP,vO,vX,vY;void main(){vP=position;vO=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;mat3 m=mat3(modelMatrix);vN=m*normal;vX=normalize(m*vec3(1.,0.,0.));vY=normalize(m*vec3(0.,1.,0.));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}${SHADE}${ENAMEL}${LENS}
in vec3 vW,vN,vP,vO,vX,vY;out vec4 o;uniform vec3 cameraPosition,uBase,uFar;uniform sampler2D uArt,uArt2,uGrain,uPhoto;uniform vec4 uDim,uPhotoBox;uniform float uGold,uAge,uPhotoK,uGlow,uFoot,uAir,uCut;uniform vec4 uFire;
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);bool front=vO.z>.55,back=vO.z<-.55;vec2 q=vec2(vP.x/uDim.x+.5,vP.y/uDim.y);if(back)q.x=1.-q.x;
  vec4 p=vec4(0.);vec2 g=vec2(0.);if(front||back){vec2 e=vec2(1./uDim.x,1./uDim.y)*uDim.x*.0035;vec2 a=dFdx(q),b=dFdy(q);
#define ART(u) (front?textureGrad(uArt,u,a,b):textureGrad(uArt2,u,a,b))
    p=ART(q);vec2 k=e*2.;g=vec2(ART(q+vec2(k.x,0.)).a-ART(q-vec2(k.x,0.)).a,ART(q+vec2(0.,k.y)).a-ART(q-vec2(0.,k.y)).a);}
  if(uCut>.5&&p.a>.5)discard;
  vec4 N=texture(uGrain,vP.xy/uDim.x*1.3+vP.z*3.),N2=texture(uGrain,(vP.xy+vP.z*vec2(.37,1.9))/uDim.x*5.7+.3);
  // paint lies deeper: its edge catches the light. The glaze itself is never quite flat
  vec3 X=back?-vX:vX;n=normalize(n+(X*g.x+vY*g.y)*.62+(X*(N.r-.5)+vY*(N.g-.5))*.012);
  vec3 base=uBase*(.95+.10*N.b);float salt=uAge*smoothstep(.05+.07*N.r,.0,vP.y/uDim.y)*smoothstep(.30,.75,N2.r+.3*N.g);base=mix(base,vec3(.82,.82,.83),salt*.85);
  float sh=shaded(vW,n),low=vP.y/uDim.x,ao=1.-uFoot*.42*exp(-low*4.5)*step(abs(vO.y),.6);float rough_=mix(.17,.6,salt)+.05*N2.g;vec3 paint=p.a>.004?lin(p.rgb/p.a):vec3(0.);
  vec3 c=enamel(mix(base,paint,p.a*(1.-uGold)),n,V,rough_,sh,ao*(1.-.25*smoothstep(.02,.2,length(g))),.22);
  if(uGold>.001&&p.a>.004)c=mix(c,gilt(paint,n,V,.26,sh,ao),p.a*uGold);
  if(uGlow>0.)c+=paint*p.a*uGlow;
  if(uFire.w>0.){vec3 l=uFire.xyz-vW;float d=length(l);l/=d;float near=uFire.w/(.25+d*d);vec3 h=normalize(l+V);c+=(mix(base,paint,p.a*(1.-uGold))*max(dot(n,l),0.)*.9+vec3(.10)*pow(max(dot(n,h),0.),60.))*vec3(1.,.56,.24)*near*3.0;}
  vec3 s=film(c);
  if(uPhotoK>.001&&(front||back)){vec2 t=(vP.xy/uDim.xy+vec2(.5,0.)-uPhotoBox.xy)/uPhotoBox.zw;if(back)t.x=1.-t.x;vec2 i=min(t,1.-t)*uPhotoBox.zw*uDim.xy;float on=smoothstep(0.,uDim.x*.004,min(i.x,i.y));if(on>0.){vec3 im=texture(uPhoto,t).rgb;vec3 R=reflect(-V,n);float full=dot(uSunC,vec3(.4))*.35+dot(uUp,vec3(.2))+dot(uSide,vec3(.2)),got=dot(uSunC,vec3(.4))*max(dot(n,uSunDir),0.)*sh+(dot(uUp,vec3(.2))+dot(uSide,vec3(.2)))*ao;float fr=.03+.5*pow(1.-max(dot(n,V),0.),5.);vec3 a=im*mix(1.,pow(clamp(got/full,.2,1.2),.35),.6)*(1.-fr*.5)+film(glance(R)*fr)*.45;s=mix(s,a,on*uPhotoK);}}
  s=mix(s,uFar,uAir);o=vec4(s+(hash(gl_FragCoord.xy)-.5)/220.,melt(length(cameraPosition-vW)));}` })); this.mesh.frustumCulled = false;
    this.dark = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, vertexShader: `in vec3 position;uniform mat4 modelMatrix,projectionMatrix,viewMatrix;out vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, fragmentShader: "precision mediump float;in vec3 vP;out vec4 o;uniform sampler2D uArt;uniform vec4 uDim;uniform float uCut;void main(){if(uCut>.5&&texture(uArt,vec2(vP.x/uDim.x+.5,vP.y/uDim.y)).a>.5)discard;o=vec4(1.);}", polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 })); this.dark.frustumCulled = false;
    this.group.add(this.mesh); this.dark.matrixAutoUpdate = false; shade.scene.add(this.dark); this.dark.onBeforeRender = () => {};
  }
  /** its shadow stands where it stands */
  sync() { this.group.updateMatrixWorld(true); this.dark.matrix.copy(this.mesh.matrixWorld); this.dark.matrixWorld.copy(this.mesh.matrixWorld); this.dark.visible = this.group.visible && this.mesh.visible; }
  /** nobody needs it any more */
  drop() { shade.scene.remove(this.dark); (this.mesh.material as RawShaderMaterial).dispose(); (this.dark.material as RawShaderMaterial).dispose(); }
  set visible(v: boolean) { this.group.visible = v; this.dark.visible = v; }
  get visible() { return this.group.visible; }
}
void BoxGeometry;
