import { CubeCamera, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector3, Vector4, WebGLCubeRenderTarget, type Scene, type WebGLRenderer } from "three";

/* A picture of a room in all directions, taken from one place. That is what the mirrors in it see. */
export class Probe {
  /** how much light there was */ full = 1;
  readonly rt: WebGLCubeRenderTarget; private readonly eye: CubeCamera;
  readonly u: { uEnv: { value: unknown }; /** where it was taken, and how much light there was */ uEnvAt: { value: Vector4 } };
  constructor(size = 256) { this.rt = new WebGLCubeRenderTarget(size, { type: HalfFloatType, colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); this.eye = new CubeCamera(.03, 60, this.rt); this.u = { uEnv: { value: this.rt.texture }, uEnvAt: { value: new Vector4(0, 0, 0, 0) } }; }
  /** a second one is taken so that there are mirrors in the mirrors, too */
  take(gl: WebGLRenderer, scene: Scene, at: Vector3, burning: number, twice = true) {
    const to = gl.getRenderTarget(), other = twice ? new WebGLCubeRenderTarget(this.rt.width >> 1, { type: HalfFloatType, colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }) : null;
    this.eye.position.copy(at); this.u.uEnvAt.value.set(0, 0, 0, 0);
    if (other) { const c = new CubeCamera(.03, 60, other); c.position.copy(at); c.update(gl, scene); this.u.uEnv.value = other.texture; this.u.uEnvAt.value.set(at.x, at.y, at.z, burning); }
    this.eye.update(gl, scene); this.u.uEnv.value = this.rt.texture; this.full = burning; this.u.uEnvAt.value.set(at.x, at.y, at.z, burning); other?.dispose(); gl.setRenderTarget(to);
  }
}
