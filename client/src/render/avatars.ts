// Player avatars: jointed low-poly runners with name labels, carry pose, crouch, stumble and treadmill run.
import * as THREE from "three";
import type { Species } from "../../../shared/constants";
import { makeEgg } from "./eggs";
import { labelTexture } from "./textures";

export interface Avatar {
  root: THREE.Object3D;
  setName(name: string, color: string): void;
  setCarry(sp: Species | null, marked: boolean): void;
  update(dt: number, t: number, s: { speed: number; sprint: boolean; crouch: boolean; stunned: boolean; training: boolean; immune: boolean }): void;
  dispose(): void;
}

const skin = new THREE.MeshStandardMaterial({ color: 0xd7a684, roughness: 0.8 });
const trousers = new THREE.MeshStandardMaterial({ color: 0x3b4250, roughness: 0.9 });
const boots = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 });
const hair = new THREE.MeshStandardMaterial({ color: 0x3a2b20, roughness: 0.9 });

function limb(r1: number, r2: number, len: number, m: THREE.Material) {
  const pivot = new THREE.Object3D();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry((r1 + r2) / 2, len - r1 - r2, 3, 8), m);
  mesh.position.y = -len / 2; mesh.castShadow = true;
  pivot.add(mesh);
  return pivot;
}

export function makeAvatar(name: string, color: string, isSelf: boolean): Avatar {
  const root = new THREE.Object3D();
  const shirt = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Object3D(); hips.position.y = 0.92; body.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 4, 10), shirt);
  torso.position.y = 0.3; torso.scale.set(1, 1, 0.72); torso.castShadow = true; hips.add(torso);
  const neck = new THREE.Object3D(); neck.position.y = 0.62; hips.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skin); head.position.y = 0.15; head.castShadow = true; neck.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), hair); cap.position.y = 0.17; cap.rotation.x = -0.25; neck.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12, 1, false, -Math.PI / 2, Math.PI), shirt); brim.position.set(0, 0.2, 0.1); brim.rotation.x = 0.15; neck.add(brim);
  const legs = [-1, 1].map((s) => {
    const thigh = limb(0.085, 0.075, 0.46, trousers); thigh.position.set(s * 0.1, 0.0, 0); hips.add(thigh);
    const shin = limb(0.07, 0.06, 0.44, trousers); shin.position.y = -0.46; thigh.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.24), boots); boot.position.set(0, -0.44, 0.05); boot.castShadow = true; shin.add(boot);
    return { thigh, shin };
  });
  const arms = [-1, 1].map((s) => {
    const upper = limb(0.06, 0.055, 0.3, shirt); upper.position.set(s * 0.25, 0.54, 0); hips.add(upper);
    const fore = limb(0.05, 0.045, 0.28, skin); fore.position.y = -0.3; upper.add(fore);
    return { upper, fore, s };
  });
  const carryHolder = new THREE.Object3D(); carryHolder.position.set(0, 0.32, 0.34); hips.add(carryHolder);
  let carried: THREE.Object3D | null = null;
  // label
  let label: THREE.Sprite | null = null;
  const setName = (n: string, c: string) => {
    if (label) { label.material.map?.dispose(); label.material.dispose(); root.remove(label); }
    label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(n, "#ffffff", hexA(c, 0.8)), depthTest: !isSelf, transparent: true }));
    label.scale.set(2.2, 0.41, 1); label.position.y = 2.15; label.renderOrder = 5;
    label.visible = !isSelf;
    root.add(label);
    shirt.color.set(c);
  };
  setName(name, color);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);

  let phase = 0, stumbleT = 0;
  return {
    root, setName,
    setCarry(sp, marked) {
      if (carried) { carryHolder.remove(carried); carried = null; }
      if (sp) { carried = makeEgg(sp, marked); carried.getObjectByName("contact")!.visible = false; carried.position.y = -0.12; carryHolder.add(carried); }
    },
    update(dt, t, s) {
      const run = s.training ? 5.5 : s.speed;
      const moving = run > 0.2;
      phase += dt * (moving ? 2.2 + run * 1.35 : 0);
      const amp = moving ? Math.min(1.0, 0.35 + run * 0.12) : 0;
      const crouch = s.crouch ? 1 : 0;
      hips.position.y = 0.92 - crouch * 0.28 + (moving ? Math.abs(Math.sin(phase)) * 0.05 : Math.sin(t * 2) * 0.006);
      hips.rotation.x = (moving ? Math.min(0.35, run * 0.05) : 0) + crouch * 0.35;
      legs.forEach((L, i) => {
        const p = phase + i * Math.PI;
        L.thigh.rotation.x = -Math.sin(p) * amp * 0.9 - crouch * 0.9;
        L.shin.rotation.x = (moving ? Math.max(0, -Math.cos(p)) * amp * 1.4 : 0) + crouch * 1.5;
      });
      arms.forEach((A, i) => {
        if (carried) { A.upper.rotation.set(-1.05, 0, A.s * 0.35); A.fore.rotation.set(-0.5, 0, 0); return; }
        const p = phase + i * Math.PI;
        A.upper.rotation.set(Math.sin(p) * amp * 0.9, 0, A.s * 0.08);
        A.fore.rotation.set(-0.3 - (moving ? 0.6 : 0), 0, 0);
      });
      // stumble: pitch forward briefly
      stumbleT = s.stunned ? Math.min(1, stumbleT + dt * 6) : Math.max(0, stumbleT - dt * 3);
      body.rotation.x = stumbleT * 0.9;
      body.position.y = -stumbleT * 0.25;
      if (label) label.material.opacity = s.immune ? 0.55 + Math.sin(t * 10) * 0.3 : 1;
    },
    dispose() { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); shirt.dispose(); },
  };
}

function hexA(hex: string, a: number) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}
