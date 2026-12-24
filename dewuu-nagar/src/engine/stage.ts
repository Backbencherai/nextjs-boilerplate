import { CubeCamera, DepthTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, NoToneMapping, PerspectiveCamera, RGBAFormat, Scene, UnsignedByteType, UnsignedIntType, Vector2, Vector3, WebGLCubeRenderTarget, WebGLRenderTarget, WebGLRenderer } from "three";
import { Post } from "./post";

/** the camera as the rooms describe it: where it is and what it looks at */
export type Shot = { at: Vector3; to: Vector3; fov: number; roll?: number; shiftX?: number; shiftY?: number };

/* The stage draws one picture: first the room as the polished floor sees it, then the room itself,
   then glow and film. It lowers its own resolution when a device cannot keep up. */
export class Stage {
  readonly gl: WebGLRenderer;
  readonly scene = new Scene();
  readonly cam = new PerspectiveCamera(60, 1, 0.06, 160);
  readonly post: Post;
  readonly mirrorVP = { value: new Matrix4() };
  readonly mirrorMap = { value: null as WebGLRenderTarget["texture"] | null };
  readonly eye = { value: new Vector3() };
  readonly time = { value: 0 };
  /** 1 while the mirror picture is drawn: shiny things keep it simple then */
  readonly inMirror = { value: 0 };
  /** the head moves a little to the side and up, in metres, while looking at the same thing */
  readonly sway = new Vector2();
  readonly hdr: boolean;
  /** height of the reflecting floor or water; null when there is none */
  mirrorY: number | null = 0;
  /** things that must not appear in the floor */
  readonly noMirror: { visible: boolean }[] = [];
  width = 1; height = 1;
  private main!: WebGLRenderTarget;
  private mirror!: WebGLRenderTarget;
  private mcam = new PerspectiveCamera();
  private scale = 1;
  cssW = 1; cssH = 1;
  private locked = false;

  constructor(readonly canvas: HTMLCanvasElement, public maxDpr = 2) {
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" });
    this.gl.outputColorSpace = LinearSRGBColorSpace;
    this.gl.toneMapping = NoToneMapping;
    this.gl.autoClear = true;
    this.gl.info.autoReset = false;
    const ext = this.gl.getContext().getExtension("EXT_color_buffer_float") || this.gl.getContext().getExtension("EXT_color_buffer_half_float");
    this.hdr = !!ext;
    this.post = new Post(this.gl, this.hdr);
    this.scene.matrixWorldAutoUpdate = true;
    this.gl.setClearColor(0x000000, 0);
  }

  resize(cssW: number, cssH: number) {
    this.cssW = cssW; this.cssH = cssH;
    this.apply();
  }

  /** a fixed resolution (tests), or let the stage decide */
  lock(scale: number | null) {
    this.locked = scale !== null;
    if (scale) this.scale = scale;
    this.apply();
  }

  private apply() {
    const dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1) * this.scale;
    const w = Math.max(2, Math.round(this.cssW * dpr)), h = Math.max(2, Math.round(this.cssH * dpr));
    if (w === this.width && h === this.height && this.main) return;
    this.width = w; this.height = h;
    this.gl.setPixelRatio(1);
    this.gl.setSize(w, h, false);
    this.main?.dispose(); this.main?.depthTexture?.dispose(); this.mirror?.dispose();
    const type = this.hdr ? HalfFloatType : UnsignedByteType;
    this.main = new WebGLRenderTarget(w, h, { type, format: RGBAFormat, samples: 4, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: true, generateMipmaps: false });
    const mw = Math.max(2, Math.round(w * 0.5)), mh = Math.max(2, Math.round(h * 0.5));
    this.mirror = new WebGLRenderTarget(mw, mh, { type, format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
    this.mirror.depthTexture = new DepthTexture(mw, mh, UnsignedIntType);
    this.mirrorMap.value = this.mirror.texture;
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.post.resize(w, h);
  }

  get aspect() { return this.cssW / this.cssH; }

  shoot(s: Shot) {
    const c = this.cam;
    c.position.copy(s.at);
    if (this.sway.x || this.sway.y) { const dx = s.to.x - s.at.x, dz = s.to.z - s.at.z, l = Math.hypot(dx, dz) || 1; c.position.x += (-dz / l) * this.sway.x; c.position.z += (dx / l) * this.sway.x; c.position.y += this.sway.y; }
    c.up.set(Math.sin(s.roll ?? 0), Math.cos(s.roll ?? 0), 0);
    c.fov = s.fov;
    c.lookAt(s.to);
    c.updateProjectionMatrix();
    // the picture can be moved on the screen without turning the camera (room for text)
    c.projectionMatrix.elements[8] = -(s.shiftX ?? 0);
    c.projectionMatrix.elements[9] = -(s.shiftY ?? 0);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld(true);
    this.eye.value.copy(c.position);
  }

  /** a small picture of the room in all directions, for shiny things */
  capture(at: Vector3, into: WebGLCubeRenderTarget | null = null, size = 128) {
    const rt = into ?? new WebGLCubeRenderTarget(size, { type: this.hdr ? HalfFloatType : UnsignedByteType, format: RGBAFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    const c = new CubeCamera(0.05, 120, rt);
    c.position.copy(at);
    this.eye.value.copy(at);
    this.inMirror.value = 1;
    c.update(this.gl, this.scene);
    this.inMirror.value = 0;
    this.gl.setRenderTarget(null);
    return rt;
  }

  draw() {
    const { gl, cam, scene } = this;
    gl.info.reset();
    this.post.film.uniforms.uTime.value = this.time.value;
    if (this.mirrorY !== null) {
      const m = this.mcam, y = this.mirrorY;
      const e = cam.matrixWorld.elements;
      const look = new Vector3(-e[8], -e[9], -e[10]), up = new Vector3(e[4], e[5], e[6]);
      m.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
      m.up.set(up.x, -up.y, up.z);
      m.lookAt(m.position.x + look.x, m.position.y - look.y, m.position.z + look.z);
      m.projectionMatrix.copy(cam.projectionMatrix);
      m.projectionMatrix.elements[8] *= -1;   // the mirror picture is the other way round
      m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      m.updateMatrixWorld(true);
      this.mirrorVP.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
      const was = this.noMirror.map((o) => o.visible);
      this.noMirror.forEach((o) => (o.visible = false));
      this.inMirror.value = 1;
      const eye = this.eye.value.clone();
      this.eye.value.copy(m.position);
      gl.setRenderTarget(this.mirror);
      gl.clear();
      gl.render(scene, m);
      this.eye.value.copy(eye);
      this.inMirror.value = 0;
      this.noMirror.forEach((o, i) => (o.visible = was[i]));
    }
    gl.setRenderTarget(this.main);
    gl.clear();
    gl.render(scene, cam);
    this.post.run(this.main.texture, this.width, this.height);
  }

  private sum = 0; private n = 0; private cap = 9; private rest = 3; private fine = 0;
  private goal = 1; private even = 0; private lows: number[] = [];
  /** called while there is nothing to draw yet: a phone that saves its battery shows 30 pictures a second and not one more */
  idle(ms: number) {
    if (ms > 200 || this.lows.length > 120) return;
    const l = this.lows; l.push(ms);
    if (l.length >= 24 && l.length % 8 === 0) this.goal = [...l].sort((a, b) => a - b)[l.length >> 2] > 30 ? 1.75 : 1;
  }
  /** called once per picture with the time since the last one; keeps the walk smooth on every phone */
  pace(ms: number) {
    if (this.locked || ms > 260) return;
    this.sum += ms;
    if (++this.n < 40) return;
    const avg = this.sum / this.n, slow = avg > 21.5 * this.goal; this.sum = this.n = 0;
    const to = (scale: number, rest: number) => { this.scale = scale; this.rest = rest; this.apply(); };
    if (this.goal > 1 && avg < 26) { this.goal = 1; this.rest = 3; }
    // 30 a second even with the smallest picture: then the size is not the reason, and it gets the sharp one back
    if (avg > 31.5 && avg < 36) this.even = Math.max(this.even, this.scale);
    if (slow && avg < 36 && this.scale <= 0.43 && this.even > this.scale) { this.goal = 1.75; this.cap = 9; return to(this.even, 3); }
    if (!slow) this.fine = this.scale;
    if (slow && this.scale > 0.42) { this.cap = this.scale; to(this.fine && this.fine < this.scale ? this.fine : Math.max(0.42, this.scale * Math.min(0.92, Math.max(0.68, (17 * this.goal) / avg))), 7); }
    else if (avg < (this.goal > 1 ? 35 : 17.6) && this.scale < 1 && --this.rest <= 0) { const next = Math.min(1, this.scale * 1.12); if (next < this.cap * 0.99) to(next, 4); else this.rest = 4; }
  }
}
