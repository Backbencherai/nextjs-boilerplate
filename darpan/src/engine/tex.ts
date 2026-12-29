import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, OneFactor, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, Texture, UnsignedByteType, GLSL3, WebGLRenderTarget, type WebGLRenderer, AddEquation, CustomBlending } from "three";
import { bitmap } from "./assets";

/** a picture on the chip, the way it is in the file */
export async function tex(path: string, o: { mips?: boolean; sharp?: number; repeat?: boolean; /** made smaller to so many dots */ wide?: number } = {}): Promise<Texture> {
  const b = await bitmap(path, true, o.wide), t = new Texture(b as unknown as HTMLImageElement); t.colorSpace = NoColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.unpackAlignment = 1; t.generateMipmaps = !!o.mips; t.minFilter = o.mips ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; t.anisotropy = o.sharp ?? 1; t.wrapS = t.wrapT = o.repeat ? RepeatWrapping : ClampToEdgeWrapping; t.needsUpdate = true; t.userData = { width: b.width, height: b.height };
  t.onUpdate = () => { b.close(); t.onUpdate = null; }; return t;
}
/** how large it was, also when the page has forgotten it because the chip has it now */
export const sizeOf = (t: Texture) => t.userData as { width: number; height: number };
export function data(a: Float32Array, w: number, h: number, type: import("three").TextureDataType) { const t = new DataTexture(a, w, h, RGBAFormat, type); t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }

const flat = new PlaneGeometry(2, 2), ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1), VERT = "in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
/** up to four grey pictures become the four colours of one: that is four times less to look up later */
export function merge(gl: WebGLRenderer, list: Texture[], size: number, mips = true): Texture {
  const rt = new WebGLRenderTarget(size, size, { type: UnsignedByteType, format: RGBAFormat, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }), scene = new Scene(), n = list.length;
  const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: `precision highp float;in vec2 v;out vec4 o;${list.map((_, i) => `uniform sampler2D t${i};`).join("")}void main(){o=vec4(${[0, 1, 2, 3].map((i) => (i < n ? `texture(t${i},v).r` : "0.")).join(",")});}`, uniforms: Object.fromEntries(list.map((t, i) => [`t${i}`, { value: t }])), depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: 200 });
  const q = new Mesh(flat, m); q.frustumCulled = false; scene.add(q); const was = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.render(scene, ortho); gl.setRenderTarget(was); m.dispose(); list.forEach((t) => t.dispose()); return rt.texture;
}
