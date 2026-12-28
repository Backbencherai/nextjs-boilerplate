import { BufferAttribute, BufferGeometry, CanvasTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, Quaternion, RawShaderMaterial, Sphere, Vector3, type Texture } from "three";
import { decode, file } from "../engine/assets";
import { FILM, HEAD, LIGHT } from "../engine/glsl";
import { light } from "../engine/light";
import { crop, INSTANT, photo, ratio } from "../photos";
import { U } from "../sky/mood";

/* Photos in the real world: as instant pictures that hang from balloons, behind glass on a wall, behind a door. */
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
export function skin(c: HTMLCanvasElement) { const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.onUpdate = () => { c.width = c.height = 1; t.onUpdate = null; }; return t; }
/** a photo cut to a shape, both faces in it */
export async function cut(id: string, w: number, shape: number): Promise<Texture> { const im = await decode(await file(`/photos/${id}.webp`)), c = sheet(w, w / shape), [x, y, a, b] = crop(id, shape); c.getContext("2d")!.drawImage(im, x * im.width, y * im.height, a * im.width, b * im.height, 0, 0, c.width, c.height); if ("close" in im) im.close(); return skin(c); }
/** width and height of an instant picture in metres */
export const sizeOf = (id: string) => { const long = ratio(id) > 1.1, W = long ? 1.30 : 1, m = .055, pw = W - 2 * m; return { W, H: .06 + pw / (long ? INSTANT.long : INSTANT.tall) + .20, m, pw, ph: pw / (long ? INSTANT.long : INSTANT.tall) }; };
/** a photo in its whole width; above it the picture goes on a little (only ceiling there), so that it fills a tall arch */
export async function tall(id: string, w: number, up: number, off: number) { const im = await decode(await file(`/photos/${id}.webp`)), q = tallOf(im, w, up, off); if ("close" in im) im.close(); return q; }
export function tallOf(im: CanvasImageSource & { width: number; height: number }, w: number, up: number, off: number): { map: Texture; shape: number } {
  const k = w / im.width, h = im.height * k, c = sheet(w, h * (1 + up - off)), g = c.getContext("2d")!, u = h * up; g.save(); g.translate(0, u); g.scale(1, -1); g.drawImage(im, 0, 0, w, h); g.restore();
  const s = sheet(w / 14, u / 14), q = s.getContext("2d")!; q.drawImage(c, 0, 0, w, u, 0, 0, s.width, s.height); g.imageSmoothingQuality = "high"; const fade = sheet(w, u + 2), f = fade.getContext("2d")!; f.imageSmoothingQuality = "high"; f.drawImage(s, 0, 0, w, u + 2); f.globalCompositeOperation = "destination-in"; const l = f.createLinearGradient(0, 0, 0, u); l.addColorStop(0, "#000"); l.addColorStop(.82, "#000"); l.addColorStop(1, "#0000"); f.fillStyle = l; f.fillRect(0, 0, w, u + 2); g.drawImage(fade, 0, 0); g.drawImage(im, 0, u, w, h); const shape = c.width / c.height; return { map: skin(c), shape };
}
/** two lines at most, as large as they fit */
export function lines(g: CanvasRenderingContext2D, text: string, wide: number, high: number, font: string): { px: number; rows: string[] } {
  for (let px = high * .62; px > 6; px *= .95) { g.font = `${px}px ${font}`; const words = text.split(" "), rows: string[] = []; let r = ""; for (const w of words) { const t = r ? `${r} ${w}` : w; if (g.measureText(t).width > wide && r) { rows.push(r); r = w; } else r = t; } rows.push(r); if (rows.every((q) => g.measureText(q).width <= wide) && rows.length * px * 1.06 <= high * 1.06 && rows.length < 3) return { px, rows: rows.length < 2 ? rows : even(g, words, wide) }; } return { px: 6, rows: [text] };
}
/** two lines of about the same length; a new sentence likes to start a new line */
function even(g: CanvasRenderingContext2D, words: string[], wide: number) { let best: string[] = [], least = 1e9; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), x = g.measureText(a).width, y = g.measureText(b).width; if (Math.max(x, y) > wide) continue; const q = Math.abs(x - y) - (/[.,?!]$/.test(a) ? wide * .55 : 0); if (q < least) { least = q; best = [a, b]; } } return best.length ? best : [words.join(" ")]; }
/** an instant picture with a few words under it */
export async function instant(id: string, px = light ? 480 : 640): Promise<Texture> { const s = sizeOf(id), im = await decode(await file(`/photos/${id}.webp`)), c = framedBy(im, crop(id, s.pw / s.ph), photo(id).note, s, px / Math.min(1, s.W)); if ("close" in im) im.close(); return skin(c); }
/** the paper around any picture. k: dots in one metre */
export function framedBy(im: CanvasImageSource & { width: number; height: number }, [x, y, a, b]: readonly [number, number, number, number], note: string, s: ReturnType<typeof sizeOf>, k: number) {
  const c = sheet(s.W * k, s.H * k), g = c.getContext("2d")!; g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(im, x * im.width, y * im.height, a * im.width, b * im.height, s.m * k, .06 * k, s.pw * k, s.ph * k); g.strokeStyle = "#2a1c1430"; g.lineWidth = Math.max(1, k * .003); g.strokeRect(s.m * k, .06 * k, s.pw * k, s.ph * k);
  if (note) { const q = lines(g, note, s.pw * k, .150 * k, "Kalam, cursive"); g.fillStyle = "#1f2f5c"; g.textAlign = "center"; g.textBaseline = "middle"; q.rows.forEach((r, i) => g.fillText(r, c.width / 2, (.06 + s.ph + .104) * k + (i - (q.rows.length - 1) / 2) * q.px * 1.02)); }
  return c;
}

/** a sheet of paper that bends a little and trembles in the wind */
export function leaf(w: number, h: number, nx = 6, ny = 9) { const P: number[] = [], I: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push((i / nx - .5) * w, (j / ny - .5) * h, 0); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.boundingSphere = new Sphere(new Vector3(), Math.hypot(w, h)); return g; }
export type How = { /** 0 stiff, 1 paper in the wind */ bend?: number; /** how round the corners are, in metres */ round?: number; /** 0 lit by the sky, 1 shines by itself */ own?: number; gloss?: number; back?: string };
export class Paper {
  readonly mesh: Mesh; readonly u; readonly q = new Quaternion(); readonly at = new Vector3(); scale = 1;
  constructor(readonly w: number, readonly h: number, tex: Texture | null, o: How = {}, seed = Math.random()) {
    this.u = { uTex: { value: tex }, uSize: { value: [w, h] }, uBend: { value: o.bend ?? 0 }, uRound: { value: o.round ?? 0 }, uOwn: { value: o.own ?? 0 }, uGloss: { value: o.gloss ?? .5 }, uSeed: { value: seed }, uAlpha: { value: 1 }, uFlap: { value: 1 }, uTint: { value: new Vector3(1, 1, 1) }, uM: { value: new Matrix4() } };
    this.mesh = new Mesh(o.bend ? leaf(w, h) : leaf(w, h, 1, 1), new RawShaderMaterial({ glslVersion: GLSL3, side: 2, alphaToCoverage: true, uniforms: { ...U, ...this.u }, vertexShader: `${HEAD}
in vec3 position;uniform mat4 projectionMatrix,viewMatrix,uM;uniform vec3 cameraPosition;uniform vec2 uSize;uniform float uBend,uSeed,uTime,uFlap;out vec3 vN,vV;out vec2 vP;
float dip(vec2 p){vec2 q=p/uSize;float s=uSeed*40.;return uBend*((q.x*q.x*.16+q.y*q.y*.05)+uFlap*(.030*sin(uTime*2.1+q.y*4.+s)*(.4-q.y)+.014*sin(uTime*3.7+q.x*5.-q.y*3.+s*1.7)));}
void main(){vec3 p=position;float z=dip(p.xy);vec2 e=vec2(.02,0.);vec3 n=normalize(vec3(dip(p.xy)-dip(p.xy+e.xy),dip(p.xy)-dip(p.xy+e.yx),.02));p.z+=z;vec4 w=uM*vec4(p,1.);vN=mat3(uM)*n;vV=cameraPosition-w.xyz;vP=position.xy;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${HEAD}${FILM}${LIGHT}
in vec3 vN,vV;in vec2 vP;out vec4 o;uniform sampler2D uTex;uniform vec2 uSize;uniform float uRound,uOwn,uGloss,uAlpha;uniform vec3 uTint;
void main(){vec2 d=abs(vP)-uSize*.5+uRound;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-uRound;float a=uRound>0.?sat(.5-s/max(fwidth(s),1e-5)):1.;a*=uAlpha;if(a<.02)discard;
  vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(vV);vec3 lit=around(N)*.9+uSunC*(sat(dot(N,uSunDir))*.55+.10)+uLampC*.25+uFlash;float most=max(max(lit.r,lit.g),lit.b);
  // a photo stays the photo it is; the light of the hour only breathes on it
  vec3 k=mix(vec3(1.),lit/(most+.001),.42)*mix(.86,1.03,smoothstep(.35,1.6,most));vec3 c;if(gl_FrontFacing){c=texture(uTex,vP/uSize+.5).rgb;vec3 R=reflect(-V,N);float f=.02+.30*pow(1.-sat(dot(N,V)),4.);c=c*mix(k,vec3(1.),uOwn)*uTint+env(R)*f*uGloss*(1.-uOwn)*.7;}else c=vec3(.93,.91,.87)*k*(.86+.08*sin(vP.y*3.));
  o=vec4(c,a);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  /** a matrix somebody else gives */
  put(m: Matrix4) { this.u.uM.value.copy(m); }
  place() { this.u.uM.value.compose(this.at, this.q, S.setScalar(this.scale)); }
}
const S = new Vector3();
