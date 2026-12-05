// Third-person shoulder camera with collision against shared colliders and the barn roof.
import * as THREE from "three";
import { BARN, MAP, pointInCollider } from "../../shared/map";

export class ShoulderCamera {
  yaw = Math.PI; // camera sits at player + (sin yaw, cos yaw) * dist
  pitch = 0.32;
  sensitivity = 1;
  invert = false;
  reducedMotion = false;
  dist = 4.4;
  private curDist = 4.4;
  private shake = 0;
  private blockers = MAP.solids.filter((c) => c.h > 0.9);

  constructor(public cam: THREE.PerspectiveCamera) {}

  applyLook(dx: number, dy: number) {
    const s = 0.0026 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * s * (this.invert ? -1 : 1), -0.35, 1.15);
  }

  addShake(a: number) { if (!this.reducedMotion) this.shake = Math.max(this.shake, a); }

  /** forward/right on the ground plane for camera-relative movement */
  basis() {
    const f = { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
    return { f, r: { x: -f.z, z: f.x } };
  }

  update(dt: number, px: number, pz: number, crouch: boolean, sprinting: boolean) {
    const headY = crouch ? 1.15 : 1.55;
    const sh = 0.55; // right-shoulder offset
    const { r } = this.basis();
    const pivot = new THREE.Vector3(px + r.x * sh, headY, pz + r.z * sh);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp);
    // collision: march from pivot outward; stop before solid colliders taller than the sample
    let allowed = this.dist;
    for (let i = 1; i <= 20; i++) {
      const d = (this.dist * i) / 20;
      const x = pivot.x + dir.x * d, y = pivot.y + dir.y * d, z = pivot.z + dir.z * d;
      let hit = y < 0.25;
      if (!hit) for (const c of this.blockers) if (y < c.h + 0.2 && pointInCollider(x, z, c, 0.25)) { hit = true; break; }
      // inside the barn the roof caps the camera
      const inBarn = x > BARN.minX && x < BARN.maxX && z > BARN.minZ - 0.8 && z < BARN.maxZ + 0.8;
      if (!hit && inBarn && y > BARN.eave - 0.4) hit = true;
      if (hit) { allowed = Math.max(0.6, d - this.dist / 20); break; }
    }
    // pull in fast, ease out slowly
    this.curDist = allowed < this.curDist ? allowed : this.curDist + (allowed - this.curDist) * Math.min(1, dt * 3);
    const pos = pivot.clone().addScaledVector(dir, this.curDist);
    if (this.shake > 0) {
      pos.x += (Math.random() - 0.5) * this.shake; pos.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 1.5);
    }
    this.cam.position.copy(pos);
    this.cam.lookAt(pivot.x - dir.x * 2, pivot.y - dir.y * 2 + 0.1, pivot.z - dir.z * 2);
    const fov = this.reducedMotion ? 62 : sprinting ? 68 : 62;
    this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4);
    this.cam.updateProjectionMatrix();
  }
}
