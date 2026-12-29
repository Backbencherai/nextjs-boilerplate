import { GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, Vector4, type IUniform, type Texture } from "three";
import { CANDLE, FOCUS, HEAD } from "../engine/glsl";
import { sizeOf } from "../engine/tex";
import { PRINT } from "./mosaic";

/* A round mirror with somebody in it, in a rim of gold beads. Its radius is 1, the rim reaches 1.17. */
export class Medal {
  readonly mesh: Mesh; readonly u = { uPhoto: { value: null as Texture | null }, /** its middle, how much of it, height and width */ uPart: { value: new Vector4(.5, .5, .4, 1) }, /** how much one sees of the photo, how bright it is, how many beads, how much light without a flame */ uShow: { value: new Vector4(1, .92, 72, 0) } };
  constructor(light: Record<string, IUniform>, order = 2) {
    this.mesh = new Mesh(new PlaneGeometry(2.4, 2.4), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...light, ...this.u } as never, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;out vec2 v;out vec3 vP,vX,vY,vN;out float vZ;void main(){v=position.xy;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vX=normalize(modelMatrix[0].xyz);vY=normalize(modelMatrix[1].xyz);vN=normalize(modelMatrix[2].xyz);vec4 q=viewMatrix*w;vZ=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `${HEAD}${CANDLE}${FOCUS}${PRINT}in vec2 v;in vec3 vP,vX,vY,vN;in float vZ;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uPhoto;uniform vec4 uPart,uShow;void main(){float r=length(v),px=fwidth(r);if(r>1.17)discard;vec3 e=normalize(vP-cameraPosition),N=normalize(vN);vec2 g=v/max(r,1e-4);float f=atan(v.y,v.x);
        vec3 c;if(r<1.02){vec3 p=print(texture(uPhoto,uPart.xy+v*vec2(1.,uPart.w)*uPart.z).rgb)*uShow.y;vec3 R=reflect(e,N);float s=0.;for(int i=0;i<4;i++){vec3 l=uFire[i].xyz-vP;float t=max(0.,dot(l,R));vec3 q=R*t-l;s+=uFire[i].w*exp(-dot(q,q)*90.)/(1.+t);}c=p*uShow.x+WARM*s*.5*(1.-.8*uShow.x);c*=.55+.45*smoothstep(1.,.93,r);}
        else{ // first a smooth roll, then beads, then a rope
          float a;vec3 n;if(r<1.045){a=(r-1.0325)/.0125;n=normalize(vec3(g*a,.6));}else if(r<1.115){float w=6.28318/uShow.z,k=(fract(f/w)-.5)*w;vec2 q=vec2(k*1.08,r-1.08)/vec2(w*.54,.035);float d=dot(q,q);n=d<1.?normalize(vec3(g*q.y+vec2(-g.y,g.x)*q.x,sqrt(1.-d)+.1)):vec3(g*.4,.12);a=d;}else{a=(r-1.1425)/.0275;float tw=fract(f/6.28318*uShow.z*1.5+a*.35)-.5;n=normalize(vec3(g*a*.8+vec2(-g.y,g.x)*tw*1.5,.7));}
          vec3 nn=normalize(vX*n.x+vY*n.y+N*n.z);float deep=r>1.045&&r<1.115?mix(1.,.10,smoothstep(.7,1.1,a)):1.;c=metal(vP,e,nn,vec3(1.,.69,.30),.27,deep)+vec3(1.,.69,.30)*uShow.w*(.12+.7*pow(max(0.,nn.y*.6+.4),3.))*deep;}
        o=vec4(c*smoothstep(1.17,1.17-px*1.5,r),blur(vZ));}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  photo(t: Texture, [x, y, r]: [number, number, number]) { const { width, height } = sizeOf(t); this.u.uPhoto.value = t; this.u.uPart.value.set(x, 1 - y, r, width / height); }
  at(x: number, y: number, z: number, r: number) { this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(r); return this; }
}
