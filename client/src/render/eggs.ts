// Egg-shaped lathed meshes with tapered tips, matte speckled shells, and recessed twig nest bowls.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Species } from "../../../shared/constants";
import { mulberry32 } from "../../../shared/map";
import { radialTex, shellTex, strawTex } from "./textures";

export const EGG_HEIGHT: Record<Species, number> = { goose: 0.24, turkey: 0.2, ostrich: 0.34 };

let eggGeo: THREE.LatheGeometry | null = null;
/** Unit-height egg: blunt base, tapered tip (lathe profile), origin at the bottom. */
export function eggGeometry() {
  if (eggGeo) return eggGeo;
  const pts: THREE.Vector2[] = [];
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const phi = (i / N) * Math.PI;
    const y = (1 - Math.cos(phi)) / 2;
    const r = Math.sin(phi) * 0.36 * (1 + 0.16 * Math.cos(phi)); // wider low, narrower tip
    pts.push(new THREE.Vector2(Math.max(r, 1e-4), y));
  }
  eggGeo = new THREE.LatheGeometry(pts, 28);
  return eggGeo;
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
export function eggMaterial(sp: Species, marked: boolean) {
  const k = marked ? "marked" : sp;
  if (!mats.has(k)) {
    mats.set(k, new THREE.MeshStandardMaterial({
      map: shellTex(marked ? "marked" : sp), roughness: 0.82, metalness: 0,
      emissive: marked ? new THREE.Color(0x3a2a00) : new THREE.Color(0), emissiveIntensity: marked ? 0.6 : 0,
    }));
  }
  return mats.get(k)!;
}

export function makeEgg(sp: Species, marked: boolean): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.Mesh(eggGeometry(), eggMaterial(sp, marked));
  const h = EGG_HEIGHT[sp];
  m.scale.setScalar(h);
  m.castShadow = true;
  g.add(m);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.4, h * 1.4), new THREE.MeshBasicMaterial({ map: radialTex("rgba(0,0,0,0.6)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; sh.name = "contact";
  g.add(sh);
  return g;
}

let twigGeo: THREE.BufferGeometry | null = null;
let twigMat: THREE.MeshStandardMaterial | null = null;
let dishMat: THREE.MeshStandardMaterial | null = null;

/** Recessed bowl of twigs (ring of thin cylinders) with a straw-lined dish. */
export function makeNestBowl(scale: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  if (!twigGeo) {
    const r = mulberry32(99);
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + r() * 0.2;
      const len = 0.28 + r() * 0.2;
      const c = new THREE.CylinderGeometry(0.012, 0.016, len, 4);
      c.rotateZ(Math.PI / 2);
      c.rotateY(-a + Math.PI / 2 + (r() - 0.5) * 0.9);
      c.rotateX((r() - 0.5) * 0.5);
      const rad = 0.27 + r() * 0.07, y = 0.03 + r() * 0.09;
      c.translate(Math.cos(a) * rad, y, Math.sin(a) * rad);
      c.deleteAttribute("uv");
      parts.push(c);
    }
    twigGeo = mergeGeometries(parts)!;
    twigMat = new THREE.MeshStandardMaterial({ color: 0x6b5236, roughness: 0.95 });
    dishMat = new THREE.MeshStandardMaterial({ map: strawTex(), color: 0x8a7448, roughness: 1, side: THREE.DoubleSide });
  }
  const twigs = new THREE.Mesh(twigGeo, twigMat!);
  twigs.rotation.y = (seed % 100) / 15;
  twigs.castShadow = true; twigs.receiveShadow = true;
  // recessed dish: inverted shallow lathe
  const prof = [new THREE.Vector2(0.001, 0.015), new THREE.Vector2(0.14, 0.03), new THREE.Vector2(0.24, 0.08), new THREE.Vector2(0.31, 0.13), new THREE.Vector2(0.36, 0.06), new THREE.Vector2(0.38, 0.0)];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), dishMat!);
  dish.receiveShadow = true;
  g.add(dish, twigs);
  g.scale.setScalar(scale);
  return g;
}
