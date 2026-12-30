import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Director } from "./direct";
import type { Sport } from "./sports";
import { netTexture } from "./textures";

/**
 * Builds a sport's equipment in real metres. `s` is the scale the group will be shown at;
 * it is only used to stop posts and wires from becoming thinner than a pixel on big grounds.
 */
export function buildKit(sport: Sport, s: number) {
  const g = new THREE.Group();
  const min = 0.024 / s;
  const mat = (color: string, roughness = 0.45, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const white = mat("#f4f5f2", 0.35);
  const steel = mat("#8d969c", 0.35, 0.8);
  const dark = mat("#1b2126", 0.5, 0.4);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = shadow;
    g.add(o);
    return o;
  };
  const rod = (a: [number, number, number], b: [number, number, number], r: number, m: THREE.Material) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const o = add(new THREE.CylinderGeometry(Math.max(r, min), Math.max(r, min), d.length(), 12), m, 0, 0, 0);
    o.position.copy(A).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return o;
  };
  const mesh = (w: number, h: number, cell: number, color = "#15191c", opacity = 1, cage = false) => {
    const size = Math.max(cell, 0.075 / s);
    const m = new THREE.MeshStandardMaterial({ map: netTexture(w / size, h / size, color), transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
    if (cage) {
      // A cage is only drawn faintly on the side the camera looks in through.
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vSide;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 wn=normalize(mat3(modelMatrix)*normal);float wall=dot((modelMatrix*vec4(position,1.)).xyz,wn),eye=dot(cameraPosition,wn);vSide=eye*wall>0.&&abs(eye)>abs(wall)?.22:1.;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSide;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a*=vSide;");
      };
      m.customProgramCacheKey = () => "cage";
    }
    return m;
  };
  const panel = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0) => {
    const o = add(new THREE.PlaneGeometry(w, h), m, x, y, z, false);
    o.rotation.set(rx, ry, 0);
    return o;
  };

  /** A net across the middle of the court. */
  const centreNet = (width: number, post: number, top: number, drop: number, postColor = dark) => {
    const h = top - drop;
    panel(width, h, mesh(width, h, 0.05), 0, drop + h / 2, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(Math.max(0.03, min), Math.max(0.07, min * 1.6), width), white, 0, top, 0);
    for (const z of [-1, 1]) rod([0, 0, (z * width) / 2], [0, post, (z * width) / 2], 0.045, postColor);
  };
  const goal = (side: number, w: number, h: number, depth: number, color: THREE.Material = white) => {
    const x = (side * sport.size[0]) / 2, b = x + side * depth, r = 0.06;
    for (const z of [-w / 2, w / 2]) {
      rod([x, 0, z], [x, h, z], r, color);
      rod([b, 0, z], [x + side * depth * 0.4, h, z], r * 0.5, steel);
      rod([x, h, z], [x + side * depth * 0.4, h, z], r * 0.5, steel);
      panel(depth, h, mesh(depth, h, 0.14, "#eef1f1", 0.75), x + (side * depth) / 2, h / 2, z);
    }
    rod([x, h, -w / 2], [x, h, w / 2], r, color);
    rod([b, 0, -w / 2], [b, 0, w / 2], r * 0.5, steel);
    const run = depth * 0.6, len = Math.hypot(h, run);
    const back = panel(w, len, mesh(w, len, 0.14, "#eef1f1", 0.75), x + side * depth * 0.7, h / 2, 0, Math.PI / 2);
    back.rotation.order = "YXZ";
    back.rotation.x = -side * Math.atan2(run, h);
    panel(depth * 0.4, w, mesh(depth * 0.4, w, 0.14, "#eef1f1", 0.75), x + side * depth * 0.2, h, 0, 0, -Math.PI / 2);
  };
  const glass = () => new THREE.MeshPhysicalMaterial({ color: "#bfe0ea", transparent: true, opacity: 0.17, roughness: 0.04, metalness: 0, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });

  switch (sport.kit) {
    case "tennis": centreNet(12.8, 1.07, 0.95, 0.02); break;
    case "pickleball": centreNet(6.7, 0.914, 0.88, 0.05); break;
    case "badminton": centreNet(6.1, 1.55, 1.54, 0.78, white); break;
    case "volleyball": {
      centreNet(9.6, 2.55, 2.43, 1.43, mat("#24507e", 0.4, 0.3));
      for (const z of [-4.5, 4.5]) rod([0, 1.43, z], [0, 3.23, z], 0.012, mat("#d23b32"));
      break;
    }
    case "football": goal(-1, 7.32, 2.44, 2.2); goal(1, 7.32, 2.44, 2.2); break;
    case "hockey": goal(-1, 3.66, 2.14, 1.2); goal(1, 3.66, 2.14, 1.2); break;
    case "futsal":
    case "handball": {
      const c = mat(sport.kit === "handball" ? "#c8322e" : "#f4f5f2", 0.4);
      goal(-1, 3, 2, 1, c);
      goal(1, 3, 2, 1, c);
      break;
    }
    case "padel": {
      const gl = glass(), H = 3, posts = mat("#20303b", 0.4, 0.6);
      centreNet(10, 0.92, 0.9, 0.02);
      for (const e of [-1, 1]) {
        panel(10, H, gl, e * 10, H / 2, 0, Math.PI / 2);
        panel(10, 1, mesh(10, 1, 0.1, "#20303b", 0.8, true), e * 10, 3.5, 0, Math.PI / 2);
        for (let z = -5; z <= 5; z += 2) rod([e * 10, 0, z], [e * 10, 4, z], 0.04, posts);
        rod([e * 10, 4, -5], [e * 10, 4, 5], 0.04, posts);
        for (const z of [-5, 5]) {
          panel(4, H, gl, e * 8, H / 2, z);
          panel(5, H, mesh(5, H, 0.1, "#20303b", 0.8, true), e * 3.5, H / 2, z);
          for (const x of [8, 6, 4, 1]) rod([e * x, 0, z], [e * x, x > 6 ? 4 : 3, z], 0.04, posts);
          rod([e * 1, 3, z], [e * 10, 3, z], 0.035, posts);
        }
      }
      break;
    }
    case "basketball": {
      const rim = mat("#e2571e", 0.35, 0.4), pad = mat("#1f3f66", 0.7);
      for (const e of [-1, 1]) {
        const x = e * 12.8, base = e * 15.3;
        add(new THREE.BoxGeometry(1.5, 0.35, 1.1), dark, base, 0.18, 0);
        add(new THREE.BoxGeometry(0.35, 2.1, 0.4), pad, base - e * 0.5, 1.2, 0);
        rod([base - e * 0.3, 0.3, 0], [x + e * 0.35, 3.3, 0], 0.09, dark);
        rod([base + e * 0.3, 0.3, 0], [x + e * 0.1, 3.75, 0], 0.05, dark);
        const b = add(new THREE.BoxGeometry(0.04, 1.05, 1.8), glass(), x, 3.43, 0);
        (b.material as THREE.MeshPhysicalMaterial).opacity = 0.35;
        for (const [w, h, y, m] of [[1.8, 1.05, 3.43, white], [0.59, 0.45, 3.28, white]] as const) {
          for (const d of [-1, 1]) {
            rod([x - e * 0.03, y - h / 2, (d * w) / 2], [x - e * 0.03, y + h / 2, (d * w) / 2], 0.02, m);
            rod([x - e * 0.03, y + (d * h) / 2, -w / 2], [x - e * 0.03, y + (d * h) / 2, w / 2], 0.02, m);
          }
        }
        const ring = add(new THREE.TorusGeometry(0.225, Math.max(0.012, min * 0.8), 8, 32), rim, e * 12.425, 3.05, 0);
        ring.rotation.x = Math.PI / 2;
        const netM = mesh(1.4, 0.45, 0.09, "#ffffff");
        add(new THREE.CylinderGeometry(0.22, 0.14, 0.42, 20, 1, true), netM, e * 12.425, 2.83, 0, false);
      }
      break;
    }
    case "cricket":
    case "box": {
      const k = 1, wood = mat("#e3c288", 0.5);
      const ends = sport.kit === "cricket" ? [-10.06, 10.06] : [-10.4, 7.9];
      for (const x of ends) {
        for (const z of [-0.1, 0, 0.1]) rod([x, 0, z * k], [x, 0.71 * k, z * k], 0.019, wood);
        rod([x, 0.71 * k, -0.11 * k], [x, 0.71 * k, 0.11 * k], 0.012, wood);
      }
      if (sport.kit === "cricket") {
        for (const x of [-1, 1]) add(new THREE.BoxGeometry(0.6, 7, 12), mat("#e9ece9", 0.8), x * 69.6, 3.5, 0);
        break;
      }
      const H = 6, [L, W] = sport.size;
      for (const z of [-W / 2, W / 2]) {
        panel(L, H, mesh(L, H, 0.13, "#16342a", 0.5, true), 0, H / 2, z);
        rod([-L / 2, H, z], [L / 2, H, z], 0.05, steel);
        for (let x = -L / 2; x <= L / 2; x += 5) rod([x, 0, z], [x, H, z], 0.06, steel);
      }
      for (const x of [-L / 2, L / 2]) {
        panel(W, H, mesh(W, H, 0.13, "#16342a", 0.5, true), x, H / 2, 0, Math.PI / 2);
        rod([x, H, -W / 2], [x, H, W / 2], 0.05, steel);
      }
      for (let x = -L / 2 + 5; x < L / 2; x += 5) rod([x, H, -W / 2], [x, H, W / 2], 0.018, steel);
      break;
    }
    case "track": {
      const bar = mat("#f4f5f2"), leg = mat("#d0402f", 0.4);
      const lane = (i: number) => 36.5 + 0.61 + i * 1.22;
      for (let i = 0; i < 8; i++) {
        for (const x of Director.hurdles) {
          // The bar faces the runner, on two uprights whose feet point back towards the start.
          add(new THREE.BoxGeometry(0.03, 0.07, 1.14), bar, x, 0.805, lane(i));
          add(new THREE.BoxGeometry(0.032, 0.035, 1.12), leg, x, 0.735, lane(i), false);
          for (const d of [-0.5, 0.5]) { rod([x, 0.03, lane(i) + d], [x, 0.8, lane(i) + d], 0.016, steel); rod([x, 0.02, lane(i) + d], [x - 0.62, 0.02, lane(i) + d], 0.02, steel); }
        }
        // Blocks sit just behind each runner's feet.
        add(new THREE.BoxGeometry(0.72, 0.05, 0.07), steel, -26.55, 0.03, lane(i));
        for (const [x, z] of [[-26.42, -0.11], [-26.72, 0.11]]) { const pad = add(new THREE.BoxGeometry(0.03, 0.18, 0.11), leg, x, 0.12, lane(i) + z); if (pad) pad.rotation.z = 0.5; }
      }
      for (const e of [-1, 1]) {
        rod([e * 50, 0, -3.66], [e * 50, 2.44, -3.66], 0.06, white);
        rod([e * 50, 0, 3.66], [e * 50, 2.44, 3.66], 0.06, white);
        rod([e * 50, 2.44, -3.66], [e * 50, 2.44, 3.66], 0.06, white);
      }
      break;
    }
    case "kabaddi": {
      const seam = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.13 });
      for (let x = -8; x <= 8; x++) add(new THREE.BoxGeometry(0.015, 0.002, 14), seam, x, 0.003, 0, false);
      for (let z = -6; z <= 6; z++) add(new THREE.BoxGeometry(17, 0.002, 0.015), seam, 0, 0.003, z, false);
      break;
    }
    case "skating": {
      // A rounded barrier, open at one side for the gate.
      const rail = mat("#eef1f0", 0.4), base = mat("#c8f03c", 0.5), pts: [number, number][] = [];
      for (let i = 0; i <= 24; i++) pts.push([10.3 + Math.sin((i / 24) * Math.PI) * 10.3, -Math.cos((i / 24) * Math.PI) * 10.3]);
      const ring = [...pts, ...pts.map(([x, z]): [number, number] => [-x, -z])];
      ring.forEach(([x, z], i) => {
        const [x2, z2] = ring[(i + 1) % ring.length], len = Math.hypot(x2 - x, z2 - z);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 0.75, 0.08), rail), kick = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 0.2, 0.1), base);
        for (const [m, y] of [[wall, 0.55], [kick, 0.1]] as const) {
          m.position.set((x + x2) / 2, y, (z + z2) / 2);
          m.rotation.y = -Math.atan2(z2 - z, x2 - x);
          m.castShadow = true;
          g.add(m);
        }
        rod([x, 0.9, z], [x2, 0.9, z2], 0.04, steel);
      });
      break;
    }
    case "squash": {
      const wall = mat("#eceeea", 0.6), red = mat("#b3262b"), X = 4.875, Z = 3.2, gl = glass();
      add(new THREE.BoxGeometry(0.2, 5.6, 6.6), wall, -X - 0.1, 2.8, 0).receiveShadow = true;
      for (const y of [4.57, 1.78, 0.48]) add(new THREE.BoxGeometry(0.02, 0.05, 6.4), red, -X + 0.01, y, 0, false);
      const far = add(new THREE.BoxGeometry(9.75, 4.57, 0.2), wall, 0, 2.285, -Z - 0.1);
      far.receiveShadow = true;
      panel(9.75, 2.13, gl, 0, 1.065, Z);
      panel(6.4, 2.13, gl, X, 1.065, 0, Math.PI / 2);
      const slope = Math.hypot(9.75, 2.44);
      const l = add(new THREE.BoxGeometry(slope, 0.05, 0.02), red, 0, 3.35, -Z + 0.01, false);
      l.rotation.z = -Math.atan2(2.44, 9.75);
      break;
    }
  }
  return fuse(g);
}

/** Joins every solid piece that shares a material, so a whole set of equipment costs a handful of draws. */
function fuse(g: THREE.Group) {
  const sets = new Map<string, THREE.Mesh[]>();
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material) || m.material.transparent || m.children.length) return;
    const k = `${m.material.uuid}${m.castShadow}${m.receiveShadow}`;
    sets.set(k, [...(sets.get(k) ?? []), m]);
  });
  for (const all of sets.values()) {
    if (all.length < 2) continue;
    const merged = mergeGeometries(all.map((m) => {
      const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
      for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") q.deleteAttribute(k);
      return q;
    }));
    const one = new THREE.Mesh(merged, all[0].material);
    one.castShadow = all[0].castShadow;
    one.receiveShadow = all[0].receiveShadow;
    for (const m of all) { m.removeFromParent(); m.geometry.dispose(); }
    g.add(one);
  }
  return g;
}
