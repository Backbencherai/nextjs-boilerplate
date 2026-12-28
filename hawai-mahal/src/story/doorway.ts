import { DataTexture, GLSL3, LinearFilter, Matrix4, Mesh, Quaternion, RawShaderMaterial, RedFormat, UnsignedByteType, Vector2, Vector3, type Texture } from "three";
import { HEAD } from "../engine/glsl";
import { leaf, skin } from "./paper";
import { mix } from "./track";

/* The two of them in the open door. The photo stays the photo it is, from one door post to the other, so both faces are
   whole. Round it the picture goes on a little (the arch is higher and a bit wider than a photo). Where the file knows who
   stands in front, the room behind them lies deeper than they do: come closer, and they really stand there. */
type Pic = CanvasImageSource & { width: number; height: number };
type Info = { G0: number; front: number };
const WIDE = 1.34, SIDE = .085, HIGH = 2.38, FAR = 1.1, NARROW = WIDE / HIGH;
/** the right half of the hole that studio/palace.py has cut into the wall */
const ARCH = [[.66, -.4], [.66, 1.42], [.69, 1.453], [.706, 1.495], [.706, 1.54], [.691, 1.582], [.661, 1.616], [.622, 1.638], [.637, 1.68], [.637, 1.725], [.621, 1.766], [.591, 1.8], [.551, 1.82], [.506, 1.826], [.507, 1.871], [.491, 1.913], [.461, 1.947], [.422, 1.968], [.377, 1.974], [.334, 1.964], [.322, 2.007], [.295, 2.044], [.258, 2.069], [.214, 2.079], [.17, 2.072], [.13, 2.051], [.14, 2.102], [.114, 2.125], [.068, 2.135], [.024, 2.15], [0, 2.186]];
const X = .80, Y0 = -.10, YH = 2.44, REACH = .25;
/** how far every point of the wall is from the edge of the hole: below 0 inside, above 0 in the wall */
function edge(): DataTexture {
  const w = 82, h = 248, d = new Uint8Array(w * h), n = ARCH.length;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) / w * X, y = Y0 + (j + .5) / h * YH; let best = 9, inside = false;
    for (let k = 0; k < n; k++) { const [ax, ay] = ARCH[k], [bx, by] = k + 1 < n ? ARCH[k + 1] : [0, -.4]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside; if (k + 1 === n) break; const ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); best = Math.min(best, Math.hypot(x - ax - ux * t, y - ay - uy * t)); }
    d[j * w + i] = Math.max(0, Math.min(255, Math.round(128 + ((inside ? -best : best) / REACH) * 127)));
  }
  const t = new DataTexture(d, w, h, RedFormat, UnsignedByteType); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t;
}
/** the photo between the posts, and what goes on round it. px: dots from post to post */
function picture(im: Pic, px: number): { c: HTMLCanvasElement; high: number } {
  const r = im.width / im.height, want = Math.max(NARROW, Math.min(.81, r)), sw = Math.min(im.width, im.height * want), sh = sw / want, sx = (im.width - sw) / 2, sy = (im.height - sh) * .35;
  const k = px / WIDE, high = WIDE / want, up = (HIGH - high) * k, H = high * k, S = SIDE * k, c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = Math.round(px + 2 * S); c.height = Math.round(HIGH * k); g.imageSmoothingQuality = "high";
  if (up > 1) {
    g.save(); g.translate(S, up); g.scale(1, -1); g.drawImage(im, sx, sy, sw, sh, 0, 0, px, H); g.restore();
    // higher up it gets soft, the way things do that are not looked at
    const s = document.createElement("canvas"), q = s.getContext("2d")!, f = document.createElement("canvas"), e = f.getContext("2d")!; s.width = Math.ceil(px / 13); s.height = Math.ceil(up / 13); q.imageSmoothingQuality = "high"; q.drawImage(c, S, 0, px, up, 0, 0, s.width, s.height); f.width = Math.ceil(px); f.height = Math.ceil(up); e.imageSmoothingQuality = "high"; e.drawImage(s, 0, 0, f.width, f.height); e.globalCompositeOperation = "destination-in"; const l = e.createLinearGradient(0, 0, 0, f.height); l.addColorStop(0, "#000"); l.addColorStop(.70, "#000"); l.addColorStop(1, "#0000"); e.fillStyle = l; e.fillRect(0, 0, f.width, f.height); g.drawImage(f, S, 0);
  }
  g.drawImage(im, sx, sy, sw, sh, S, up, px, H);
  for (const [at, from] of [[S, S], [S + px, px]]) { g.save(); g.translate(at, 0); g.scale(-1, 1); g.drawImage(c, from, 0, S, c.height, from === S ? 0 : -S, 0, S, c.height); g.restore(); } return { c, high };
}

export class Doorway {
  readonly mesh: Mesh; readonly u; readonly at = new Vector3(); scale = 1; readonly w = WIDE + 2 * SIDE; readonly h = HIGH; private rest = new Vector3(0, 0, -99);
  /** deep: the room behind them, who stands in front, and the same a little wider, side by side in one file */
  constructor(im: Pic, deep: Texture | null, private px: number) {
    const q = picture(im, px); this.u = { uTex: { value: skin(q.c) }, uDeep: { value: deep }, uHas: { value: deep ? 1 : 0 }, uArch: { value: edge() }, uSize: { value: new Vector2(this.w, this.h) }, uTall: { value: q.high }, uM: { value: new Matrix4() }, uWall: { value: new Vector3() }, uRest: { value: this.rest }, uScale: { value: 1 } };
    this.mesh = new Mesh(leaf(this.w, this.h, 1, 1), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, vertexShader: `${HEAD}in vec3 position;uniform mat4 projectionMatrix,viewMatrix,uM;out vec2 vP;out vec3 vW;void main(){vec4 w=uM*vec4(position,1.);vP=position.xy;vW=w.xyz;gl_Position=projectionMatrix*(viewMatrix*w);}`, fragmentShader: `${HEAD}
in vec2 vP;in vec3 vW;out vec4 o;uniform sampler2D uTex,uDeep,uArch;uniform vec3 cameraPosition,uWall,uRest;uniform vec2 uSize;uniform float uHas,uTall,uScale;
vec2 field(vec2 p,float i){vec2 q=vec2(p.x/${WIDE}+.5,(p.y+uSize.y*.5)/uTall);q.x=1.-abs(1.-abs(q.x));return vec2((clamp(q.x,.003,.997)+i)/3.,clamp(q.y,.002,.998));}
void main(){
  // where this ray goes through the wall, and how far that is from the edge of the arch
  vec3 C=cameraPosition,d=vW-C;vec2 a=C.xy+d.xy*((uWall.z-C.z)/d.z)-uWall.xy;float s=(texture(uArch,vec2(abs(a.x)/${X.toFixed(2)},(a.y-(${Y0.toFixed(2)}))/${YH.toFixed(2)})).r*255.-128.)/127.*${REACH};if(s>.022)discard;
  vec3 c=texture(uTex,vP/uSize+.5).rgb;
  if(uHas>.5){
    float D=C.z-vW.z,R=uRest.z-vW.z;vec2 b=C.xy+d.xy*(D+${FAR.toFixed(1)})/D,q=uRest.xy+(b-uRest.xy)*R/(R+${FAR.toFixed(1)}),p=vP+(q-vW.xy)/uScale;
    float m=texture(uDeep,field(vP,1.)).r,w=texture(uDeep,field(p,2.)).r*smoothstep(0.,.010,length(p-vP));
    c=mix(mix(texture(uTex,p/uSize+.5).rgb,texture(uDeep,field(p,0.)).rgb,w),c,m);
  }
  // the wall is as thick as a hand, and its edge throws a soft shadow
  float e=max(0.,-s);c*=(1.-.44*exp(-e/.014)-.17*exp(-e/.075))*(1.-.36*smoothstep(1.50,2.15,a.y))*mix(.62,1.,smoothstep(-.03,.07,a.y));o=vec4(c,1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false;
  }
  /** somebody else */
  show(im: Pic) { const q = picture(im, this.px); (this.u.uTex.value as Texture).dispose(); this.u.uTex.value = skin(q.c); this.u.uTall.value = q.high; }
  /** k: 0 far back in the hall, 1 at the doorstep. The room behind them follows the eye a moment later than they do */
  stand(f: Info, k: number, eye: Vector3, dt: number) {
    const s = this.scale = mix(1.5, 1, k), e = mix(1.32, .225, k), r = this.rest; this.at.set(0, f.G0 - .02 - .25 * e + (HIGH * s) / 2, f.front - e); this.u.uM.value.compose(this.at, STILL, S.setScalar(s)); this.u.uScale.value = s; this.u.uWall.value.set(0, f.G0, f.front - .24);
    if (r.distanceTo(eye) > 2.5) r.copy(eye); else r.lerp(eye, 1 - Math.exp(-dt * 1.25)); const x = eye.x - r.x, y = eye.y - r.y, l = Math.hypot(x, y), z = eye.z - r.z; if (l > .32) { r.x = eye.x - (x * .32) / l; r.y = eye.y - (y * .32) / l; } if (Math.abs(z) > .9) r.z = eye.z - Math.sign(z) * .9;
  }
  dispose() { (this.u.uTex.value as Texture).dispose(); this.u.uDeep.value?.dispose(); this.u.uArch.value.dispose(); this.mesh.geometry.dispose(); }
}
const S = new Vector3(), STILL = new Quaternion();
