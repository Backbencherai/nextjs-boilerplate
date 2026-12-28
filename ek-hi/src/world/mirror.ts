import { LinearFilter, NoColorSpace, PerspectiveCamera, UnsignedByteType, Vector3, WebGLRenderTarget, type Object3D, type Scene } from "three";
import { lens } from "../engine/lens";
import type { Stage } from "../engine/stage";
import { shade } from "./shade";

/* A film of water shows what stands on it upside down. The same things once more, seen by an eye as deep below the ground as
   ours is above it. */
const P = new Vector3(), F = new Vector3(), V = new Vector3();
export class Mirror {
  private rt?: WebGLRenderTarget; private cam = new PerspectiveCamera();
  /** hide: what is not to be seen in it (sky, ground, dust) */
  take(stage: Stage, scene: Scene, eye: PerspectiveCamera, hide: Object3D[], much = 1, part = .5) {
    const u = shade.u; u.uTwinK.value = much; if (much <= .001) return; const { gl } = stage, w = Math.max(2, Math.round(stage.width * part)), h = Math.max(2, Math.round(stage.height * part)); if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new WebGLRenderTarget(w, h, { type: UnsignedByteType, depthBuffer: true, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace }); }
    const c = this.cam; eye.updateMatrixWorld(); P.setFromMatrixPosition(eye.matrixWorld); eye.getWorldDirection(F); V.set(0, 1, 0).applyQuaternion(eye.quaternion); c.position.set(P.x, -P.y, P.z); c.up.set(-V.x, V.y, -V.z); c.lookAt(P.x + F.x, -P.y - F.y, P.z + F.z); c.updateMatrixWorld(true);
    // seen from below, left and right change places: the picture is taken the other way round
    c.projectionMatrix.copy(eye.projectionMatrix); c.projectionMatrix.elements[9] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); u.uTwinM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const seen = hide.map((o) => o.visible), was = lens.value.w; hide.forEach((o) => { o.visible = false; }); lens.value.w = 0; gl.setClearColor(0, 0); gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, c); gl.setRenderTarget(null); gl.setClearColor(0xffffff, 1); lens.value.w = was; hide.forEach((o, i) => { o.visible = seen[i]; }); u.uTwin.value = this.rt.texture;
  }
  off() { shade.u.uTwinK.value = 0; }
}
