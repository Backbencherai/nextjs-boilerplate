import { BufferAttribute, BufferGeometry, GLSL3, Mesh, RawShaderMaterial, type IUniform, type Texture } from "three";
import { CANDLE, HEAD } from "../engine/glsl";
import { light } from "../engine/light";

/* Sun that falls through the pierced windows into the air of a room. The air is never quite clean, so one can see it. */
export function shafts(shared: Record<string, IUniform>, grain: Texture) {
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const u = { uGrain: { value: grain }, /** how thick the air is; how much of it there is in front of the picture in the arch */ uAir: { value: 1 }, uClear: { value: .1 }, /** where the room ends below */ uFloor: { value: 0 } };
  const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { ...shared, ...u } as never, transparent: true, depthTest: false, depthWrite: false, blending: 5, blendSrc: 201, blendDst: 201, blendEquation: 100, blendSrcAlpha: 200, blendDstAlpha: 201,
    vertexShader: "precision highp float;in vec3 position;uniform mat4 projectionMatrix,viewMatrix;out vec3 vD;void main(){vec4 q=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=transpose(mat3(viewMatrix))*(q.xyz/q.w);gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `${HEAD}${CANDLE}in vec3 vD;out vec4 o;uniform vec3 cameraPosition;uniform sampler2D uGrain;uniform float uAir,uClear,uFloor;
void main(){vec3 d=normalize(vD),e=cameraPosition,t3=max((vec3(uRoom.x,uRoom.y,uRoom.z)-e)/d,(vec3(-uRoom.x,uFloor,0.)-e)/d);float far=min(t3.x,min(t3.y,t3.z)),N=${light ? "9." : "15."},j=hash(gl_FragCoord.xy+fract(uSway.w)*37.),c=0.;vec3 end=e+d*far;
  for(float i=0.;i<N;i++){vec3 p=e+d*far*(i+j)/N;float t=uRoom.x+.3-p.x,s=t<0.?0.:window(p.zy+vec2(.75,uDay.z)*t,.010+.0042*t,.15);if(s>.002)c+=s*(.45+1.1*texture(uGrain,p.xy*.17+vec2(p.z*.11+uSway.w*.006,-uSway.w*.004)).g);}
  c*=far/N;float towards=max(0.,dot(d,sunward()));c*=.55+1.4*towards*towards;
  // the picture in the arch stays clear
  vec2 q=vec2(abs(end.x)-.94,end.y);float in_=end.z<.01?smoothstep(.10,-.10,max(q.x,max(.34-q.y,q.y-2.5))):0.;c*=mix(1.,uClear,in_);o=vec4(SUN*(uDay.y*uAir*.105*c),0.);}` }));
  m.frustumCulled = false; m.renderOrder = 7; return { mesh: m, u };
}
