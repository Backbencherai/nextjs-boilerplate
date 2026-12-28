import { DepthTexture, LessEqualCompare, LinearFilter, Matrix4, OrthographicCamera, Scene, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, NearestFilter, type WebGLRenderer } from "three";
import { light } from "../engine/light";
import { U } from "../sky/mood";

/* Shadows of everything that stands in the desert. The picture is taken from the sun; who is not on it lies in the shade. */
export const SHADE = /* glsl */ `
uniform highp sampler2DShadow uShade;uniform mat4 uShadeM;uniform vec2 uShadeK; // one dot of it, how much
uniform sampler2D uTwin;uniform mat4 uTwinM;uniform float uTwinK;
float shaded(vec3 w,vec3 n){if(uShadeK.y<=0.)return 1.;vec4 q=uShadeM*vec4(w+n*uShadeK.x*0.,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0.002)))||any(greaterThan(p,vec3(.998))))return 1.;
  float s=0.,k=uShadeK.x;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*1.1-.55;s+=texture(uShade,vec3(p.xy+e*k,p.z));}s*=.25;vec2 b=min(p.xy,1.-p.xy);return mix(1.,s,uShadeK.y*smoothstep(0.,.03,min(b.x,b.y)));}
/** what stands on the water, upside down in it. w: the spot on the water, rip: how the ripples bend the look, sky: what is there otherwise */
vec4 mirrored(vec3 w,vec2 rip,vec3 sky){if(uTwinK<=0.)return vec4(sky,0.);vec4 q=uTwinM*vec4(w,1.);if(q.w<=0.)return vec4(sky,0.);vec2 p=clamp(q.xy/q.w*.5+.5+rip,vec2(.001),vec2(.999));vec4 t=texture(uTwin,p)*.4+texture(uTwin,p+vec2(rip.x*.6,.003+abs(rip.y)*.5))*.3+texture(uTwin,p-vec2(rip.x*.5,.003+abs(rip.y)*.5))*.3;return vec4(mix(sky,t.rgb/max(t.a,.001),t.a*uTwinK),t.a);}
`;
class Shade {
  readonly scene = new Scene(); private rt: WebGLRenderTarget; private cam = new OrthographicCamera(-1, 1, 1, -1, .1, 10); readonly size = light ? 1024 : 2048; readonly u;
  constructor() {
    const d = new DepthTexture(this.size, this.size, UnsignedIntType); d.compareFunction = LessEqualCompare; d.minFilter = d.magFilter = LinearFilter; this.rt = new WebGLRenderTarget(this.size, this.size, { depthTexture: d, depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter });
    this.u = { uShade: { value: d as unknown }, uShadeM: { value: new Matrix4() }, uShadeK: { value: new Vector2(1 / this.size, 0) }, uTwin: { value: null as unknown }, uTwinM: { value: new Matrix4() }, uTwinK: { value: 0 } };
  }
  /** the picture from the sun. mid: the middle of what matters, r: how far around it, deep: how far along the light */
  take(gl: WebGLRenderer, mid: Vector3, r: number, deep = r * 6, much = 1, rx = r) {
    this.u.uShadeK.value.y = much; if (much <= 0) return; const c = this.cam, L = U.uSunDir.value; c.left = -rx; c.right = rx; c.top = r; c.bottom = -r; c.near = .01; c.far = deep * 2; c.position.copy(mid).addScaledVector(L, deep); c.up.set(0, 1, 0); if (Math.abs(L.y) > .97) c.up.set(0, 0, -1); c.lookAt(mid); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    // whole dots only: otherwise the edges tremble when the eye moves
    const s = this.size / 2, o = new Vector3(0, 0, 0).applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix); c.projectionMatrix.elements[12] += Math.round(o.x * s) / s - o.x; c.projectionMatrix.elements[13] += Math.round(o.y * s) / s - o.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.u.uShadeM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const was = gl.getRenderTarget(); gl.setRenderTarget(this.rt); gl.clearDepth(); gl.render(this.scene, c); gl.setRenderTarget(was);
  }
}
export const shade = new Shade();
