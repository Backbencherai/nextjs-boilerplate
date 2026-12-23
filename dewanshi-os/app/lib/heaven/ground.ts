import type { Flower, Scene } from "../flower/engine";
import { FULL2_VS, PLANE_VS, RING_FS, SOIL_FS } from "./glsl";
import { HOLLOW } from "./marks";

/* ──────────────────────────────────────────────────────────────
   The garden by night. The drop lands in the hollow, and the stem
   grows out of exactly that spot: it is drawn with the flower's own
   camera, behind the flower, until the camera has moved on.
   ────────────────────────────────────────────────────────────── */

/** where the stem begins, in the flower's own units */
const FOOT = [0, -3.94, 0] as const;
/** how many of those units the picture is wide */
const WIDE = 5.6;

export type Spot = { x: number; y: number; unit: number };

export class Ground implements Scene {
  readonly alone = false;
  readonly under = true;
  s = {
    seen: 0,
    up: 0, // 0: still far below, 1: where it belongs
    moon: 0.5,
    lit: 0, // light that falls on it from the drop
    beat: 0,
    r1: 0, // two rings that run away from where it landed
    r2: 0,
    seed: 0, // the light in the earth
  };
  private img: HTMLImageElement | null = null;
  private tex: WebGLTexture | null = null;
  private soil: ReturnType<Flower["kit"]["prog"]> | null = null;
  private ring: ReturnType<Flower["kit"]["prog"]> | null = null;
  private f: Flower;

  constructor(f: Flower) {
    this.f = f;
  }
  set picture(img: HTMLImageElement | null) {
    this.img = img;
  }
  /** make everything it needs; says whether there was something to do */
  warm() {
    const { gl, prog } = this.f.kit;
    if (!this.soil) {
      this.soil = prog(FULL2_VS, SOIL_FS);
      return true;
    }
    if (!this.ring) {
      this.ring = prog(PLANE_VS, RING_FS);
      return true;
    }
    if (!this.tex && this.img) {
      this.tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return true;
    }
    return false;
  }
  lost() {
    this.tex = this.soil = this.ring = null;
  }
  end() {
    const { gl } = this.f.kit;
    if (this.tex) gl.deleteTexture(this.tex);
    if (this.soil) gl.deleteProgram(this.soil.p);
    if (this.ring) gl.deleteProgram(this.ring.p);
    this.lost();
    this.img = null;
    this.f.scenes = this.f.scenes.filter((x) => x !== this);
  }

  /** the hollow on the glass (−1…1), and how much of the height one unit is there */
  spot(): Spot {
    const { vp, proj } = this.f.kit.basis;
    const [x, y, z] = FOOT;
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15] || 1;
    return { x: (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, y: (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w, unit: proj[5] / w };
  }

  draw(f: Flower) {
    const s = this.s;
    if (s.seen < 0.002 || !f.ok) return;
    while (this.warm());
    const { gl, bind, quad, tri } = f.kit;
    const at = this.spot();
    const unit = at.unit * (0.5 + 0.5 * s.up);
    const y = at.y - (1 - s.up) * 2.3;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.tex && this.img) {
      const shape = this.img.width / this.img.height;
      const u = this.soil!.u;
      gl.useProgram(this.soil!.p);
      bind(0, this.tex, u.uImg);
      gl.uniform4f(u.uFoot, at.x, y, f.aspect / unit / WIDE, shape / unit / WIDE);
      gl.uniform4f(u.uTone, s.seen, s.moon, s.lit + s.seed * 0.8, s.beat);
      gl.uniform3f(u.uHol, HOLLOW[0], HOLLOW[1], shape);
      gl.bindVertexArray(tri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const plane = (half: number, flat: number, a: number, b: number, c: number) => {
      const u = this.ring!.u;
      gl.useProgram(this.ring!.p);
      gl.uniform4f(u.uAt, at.x, y, (half * unit) / f.aspect, half * unit * flat);
      gl.uniform2f(u.uFlat, 1, 1);
      gl.uniform4f(u.uGlow, a, b, c * s.seen, s.beat);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    if (s.r1 > 0 && s.r1 < 1) plane(1.5, 0.27, s.r1, s.r2, 0);
    if (s.seed > 0.003) plane(0.95, 0.5, 0, 0, s.seed);
    gl.disable(gl.BLEND);
  }
}
