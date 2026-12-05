// Static world: terrain, water, foliage, rocks, fences, orchard, paddock, the hatchery barn and pens.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PEN_SYMBOLS, WORLD } from "../../../shared/constants";
import {
  BARN, BRIDGE, FORD, GATE_HALF, GRAVEL, MAP, PADDOCK, PEN_HALF_D, PEN_HALF_W, POND, REED_BEDS, STREAM, inEllipse, isFreeSpot, mulberry32, terrainAt,
} from "../../../shared/map";
import {
  beltTex, canvas, fbm, forestFloorMaps, grassDetail, gravelTex, loadPolyHaven, makeNoise, planksTex, radialTex, rockMaps, roofTex, strawTex, waterNormal,
} from "./textures";
import { makeNestBowl } from "./eggs";

export interface Quality { level: "high" | "low" }

export interface PenVisual {
  sign: THREE.Mesh; signTex: THREE.CanvasTexture; signCanvas: HTMLCanvasElement;
  belt: THREE.Texture; bulbs: THREE.Mesh[]; pools: THREE.Mesh[];
  gateLeaf: THREE.Object3D; owner: string | null; ownerName: string | null; capacity: number;
}

export interface WorldHandles {
  root: THREE.Group;
  pens: PenVisual[];
  doors: { pivot: THREE.Object3D; x: number; z: number; sign: number; open: number }[];
  windUniform: { value: number };
  water: THREE.Mesh[];
  cameraBlockers: THREE.Object3D[];
  setPen(i: number, owner: string | null, name: string | null, color: string, capacity: number): void;
  update(dt: number, time: number, people: { x: number; z: number }[], training: boolean[]): void;
}

const W = WORLD.maxX - WORLD.minX, D = WORLD.maxZ - WORLD.minZ;

function windify(mat: THREE.Material, wind: { value: number }, strength: number) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = "uniform float uWind;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
       vec2 ip = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
       #else
       vec2 ip = vec2(0.0);
       #endif
       float sway = sin(uWind * 1.6 + ip.x * 0.35 + ip.y * 0.21) * 0.6 + sin(uWind * 3.7 + ip.x * 1.3) * 0.25;
       float hgt = max(position.y, 0.0);
       transformed.x += sway * ${strength.toFixed(3)} * hgt * hgt;
       transformed.z += sway * ${(strength * 0.5).toFixed(3)} * hgt * hgt;`,
    );
  };
}

// ------------------------------------------------------------------ ground
function paintGround(): THREE.CanvasTexture {
  const PX = 4, Cw = W * PX, Ch = D * PX;
  const [c, g] = canvas(Cw, Ch);
  const n = makeNoise(101, 32), n2 = makeNoise(202, 64);
  const img = g.createImageData(Cw, Ch);
  for (let y = 0; y < Ch; y++) for (let x = 0; x < Cw; x++) {
    const wx = WORLD.minX + x / PX, wz = WORLD.minZ + y / PX;
    const v = fbm(n, (x / Cw) * 32, (y / Ch) * 32, 3), v2 = n2((x / Cw) * 64, (y / Ch) * 64);
    // muted meadow greens with dry patches
    let r = 88 + v * 40 + v2 * 10, gg = 112 + v * 38 + v2 * 8, b = 62 + v * 18;
    const dry = Math.max(0, v - 0.55) * 2.2;
    r += dry * 50; gg += dry * 22; b += dry * 6;
    if (wx >= PADDOCK.minX && wx <= PADDOCK.maxX && wz >= PADDOCK.minZ && wz <= PADDOCK.maxZ) { r += 26; gg += 12; b -= 4; }
    img.data.set([r, gg, b, 255], (y * Cw + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const P = (x: number, z: number): [number, number] => [(x - WORLD.minX) * PX, (z - WORLD.minZ) * PX];
  // worn dirt routes
  g.lineCap = "round"; g.lineJoin = "round";
  const path = (pts: [number, number][], w: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = w * PX; g.filter = "blur(3px)";
    g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z)))); g.stroke();
    g.filter = "none";
  };
  const dirt = "rgba(120,98,70,0.75)";
  path([[-8, 27], [-14, 18], [-15, 6], [-22, -6], [-30, -12]], 2.2, dirt);
  path([[8, 27], [12, 16], [14, 0], [14, -20], [13.7, -28], [16, -34]], 2.2, dirt);
  path([[-12.2, -28], [-10, -20], [-4, -6], [-3, 4]], 1.6, "rgba(120,98,70,0.55)");
  path([[-34, 40], [-48, 40], [-54, 30]], 2, "rgba(120,98,70,0.5)");
  path([[34, 40], [46, 40]], 2, "rgba(120,98,70,0.5)");
  path([[-30, 27], [30, 27]], 3.5, "rgba(115,95,68,0.6)"); // apron in front of the barn
  // orchard floor & reed mud
  const blob = (x: number, z: number, rx: number, rz: number, col: string, blur = 10) => {
    g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); g.ellipse(...P(x, z), rx * PX, rz * PX, 0, 0, 6.283); g.fill(); g.filter = "none";
  };
  blob(-33, -15, 15, 13, "rgba(92,72,48,0.55)", 14);
  for (const r of REED_BEDS) blob((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, (r.maxX - r.minX) / 2 + 1, (r.maxZ - r.minZ) / 2 + 1, "rgba(70,62,40,0.6)");
  // pond bed: muddy rim -> dark olive
  blob(POND.x, POND.z, POND.rx + 1.2, POND.rz + 1.2, "rgba(96,80,56,0.9)", 6);
  blob(POND.x, POND.z, POND.rx, POND.rz, "rgba(60,62,42,1)", 4);
  blob(POND.x, POND.z, POND.rx * 0.6, POND.rz * 0.6, "rgba(38,44,32,1)", 12);
  // stream bed
  g.fillStyle = "rgba(70,64,46,1)"; g.filter = "blur(4px)";
  g.fillRect(0, (STREAM.minZ - 0.8 - WORLD.minZ) * PX, Cw, (STREAM.maxZ - STREAM.minZ + 1.6) * PX); g.filter = "none";
  g.fillStyle = "rgba(40,46,36,1)"; g.fillRect(0, (STREAM.minZ - WORLD.minZ) * PX, Cw, (STREAM.maxZ - STREAM.minZ) * PX);
  // gravel strip
  g.fillStyle = "#8b857a"; g.filter = "blur(1px)";
  const [gx, gz] = P(GRAVEL.minX, GRAVEL.minZ);
  g.fillRect(gx, gz, (GRAVEL.maxX - GRAVEL.minX) * PX, (GRAVEL.maxZ - GRAVEL.minZ) * PX); g.filter = "none";
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function groundMesh(detail: THREE.Texture): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(W + 160, D + 160, 64, 64);
  geo.rotateX(-Math.PI / 2);
  // gentle hills beyond the fence only (play area stays flat)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const n = makeNoise(9, 8);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) ;
    const out = Math.max(0, Math.max(Math.abs(x) - (W / 2 + 2), Math.abs(z) - (D / 2 + 2)));
    pos.setY(i, out > 0 ? Math.min(14, out * 0.25) * (0.6 + fbm(n, x / 40 + 4, z / 40 + 4) * 0.8) : 0);
    uv.setXY(i, (x - WORLD.minX) / W, 1 - (z - WORLD.minZ) / D);
  }
  geo.computeVertexNormals();
  const map = paintGround();
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.flipY = true;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = { value: detail };
    sh.fragmentShader = "uniform sampler2D uDetail;\n" + sh.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
       vec3 det = texture2D(uDetail, vMapUv * vec2(${(W / 2).toFixed(1)}, ${(D / 2).toFixed(1)})).rgb;
       diffuseColor.rgb *= mix(vec3(1.0), det * 2.0, 0.55);`,
    );
  };
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ foliage
function bladeTuft(blades: number, h: number, w: number, seed: number) {
  const r = mulberry32(seed);
  const pos: number[] = [], col: number[] = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * Math.PI, ox = (r() - 0.5) * 0.18, oz = (r() - 0.5) * 0.18;
    const bh = h * (0.6 + r() * 0.5), lean = (r() - 0.5) * 0.35;
    const ca = Math.cos(a) * w, sa = Math.sin(a) * w;
    const p0 = [ox - ca, 0, oz - sa], p1 = [ox + ca, 0, oz + sa];
    const p2 = [ox + ca * 0.5 + lean * 0.5, bh * 0.55, oz + sa * 0.5], p3 = [ox - ca * 0.5 + lean * 0.5, bh * 0.55, oz - sa * 0.5];
    const tip = [ox + lean, bh, oz + lean * 0.3];
    const dark = [0.18, 0.26, 0.11], mid = [0.36, 0.45, 0.2], light = [0.6, 0.62, 0.3];
    const tri = (a1: number[], a2: number[], a3: number[], c1: number[], c2: number[], c3: number[]) => { pos.push(...a1, ...a2, ...a3); col.push(...c1, ...c2, ...c3); };
    tri(p0, p1, p2, dark, dark, mid); tri(p0, p2, p3, dark, mid, mid); tri(p3, p2, tip, mid, mid, light);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // normals up-ish for soft lighting
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < nrm.count; i++) { const v = new THREE.Vector3(nrm.getX(i) * 0.3, 1, nrm.getZ(i) * 0.3).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

function reedTuft(seed: number) {
  const r = mulberry32(seed);
  const parts: THREE.BufferGeometry[] = [];
  const blades = bladeTuft(9, 1.9, 0.035, seed);
  parts.push(blades);
  for (let i = 0; i < 2; i++) { // cattail heads
    const h = 1.5 + r() * 0.5;
    const stem = new THREE.CylinderGeometry(0.012, 0.015, h, 4); stem.translate((r() - 0.5) * 0.2, h / 2, (r() - 0.5) * 0.2);
    const head = new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6); head.translate((stem.boundingBox ? 0 : 0) + 0, h + 0.05, 0);
    head.translate((r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15);
    for (const gg of [stem, head]) {
      const c = gg === head ? [0.2, 0.13, 0.08] : [0.35, 0.42, 0.2];
      const arr = new Float32Array(gg.attributes.position.count * 3);
      for (let k = 0; k < arr.length; k += 3) arr.set(c, k);
      gg.setAttribute("color", new THREE.BufferAttribute(arr, 3));
      gg.deleteAttribute("uv");
      parts.push(gg.toNonIndexed());
    }
  }
  return mergeGeometries(parts.map((p) => { p.deleteAttribute("uv"); return p; }))!;
}

function scatterInstanced(geo: THREE.BufferGeometry, mat: THREE.Material, pts: { x: number; z: number; s: number; r: number }[]) {
  const m = new THREE.InstancedMesh(geo, mat, pts.length);
  const o = new THREE.Object3D();
  pts.forEach((p, i) => { o.position.set(p.x, 0, p.z); o.rotation.set(0, p.r, 0); o.scale.setScalar(p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.instanceMatrix.needsUpdate = true;
  m.frustumCulled = false;
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ rocks / trees
function boulderGeo(seed: number, r: number) {
  const g = new THREE.IcosahedronGeometry(r, 3);
  const n = makeNoise(seed, 8), pos = g.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    const k = 0.78 + fbm(n, d.x * 2 + 4, d.z * 2 + d.y * 1.3 + 4, 4) * 0.45;
    v.multiplyScalar(k); v.y = v.y < 0 ? v.y * 0.3 : v.y * 0.85;
    pos.setXYZ(i, v.x, v.y, v.z);
    uv[i * 2] = (v.x + v.z * 0.7) / 1.2; uv[i * 2 + 1] = (v.y + v.z * 0.4) / 1.2; // tile by world scale
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function treeGeos() {
  const trunk = new THREE.CylinderGeometry(0.16, 0.28, 2.4, 7);
  trunk.translate(0, 1.2, 0);
  const n = makeNoise(55, 8);
  const blobs: THREE.BufferGeometry[] = [];
  const offs = [[0, 3.1, 0, 1.5], [0.8, 2.7, 0.3, 1.05], [-0.7, 2.8, -0.4, 1.1], [0.1, 3.8, -0.2, 1.0]];
  for (const [x, y, z, r] of offs) {
    const b = new THREE.IcosahedronGeometry(r, 2);
    const p = b.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i), d = v.clone().normalize();
      v.multiplyScalar(0.82 + fbm(n, d.x * 3 + x, d.y * 3 + d.z * 2, 3) * 0.4);
      p.setXYZ(i, v.x + x, v.y * 0.85 + y, v.z + z);
    }
    b.deleteAttribute("uv");
    blobs.push(b);
  }
  const canopy = mergeGeometries(blobs)!;
  canopy.computeVertexNormals();
  // vertex colour: darker underside, sunlit top
  const p = canopy.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = THREE.MathUtils.clamp((p.getY(i) - 2) / 3, 0, 1); col.set([0.2 + t * 0.14, 0.3 + t * 0.16, 0.13 + t * 0.05], i * 3); }
  canopy.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return { trunk, canopy };
}

// ------------------------------------------------------------------ helpers
function boxMesh(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
  return m;
}
function boxGeo(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  // planks UV scale: 1 unit = 1 m vertical boards
  const uv = g.attributes.uv as THREE.BufferAttribute, nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i));
    const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h;
    uv.setXY(i, uv.getX(i) * sx * 0.5, uv.getY(i) * sy * 0.25);
  }
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

function postsAlong(x1: number, z1: number, x2: number, z2: number, spacing: number) {
  const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / spacing));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) out.push([x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n]);
  return out;
}

// ------------------------------------------------------------------ build
export function buildWorld(scene: THREE.Scene, q: Quality, env?: THREE.Texture): WorldHandles {
  const root = new THREE.Group();
  scene.add(root);
  const wind = { value: 0 };
  const rnd = mulberry32(4242);
  const blockers: THREE.Object3D[] = [];

  root.add(groundMesh(grassDetail()));

  // ---------------- water: pond + stream
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x55786f, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.8, envMapIntensity: 1.2, normalMap: waterNormal(), normalScale: new THREE.Vector2(0.25, 0.25) });
  (waterMat.normalMap as THREE.Texture).repeat.set(6, 6);
  if (env) waterMat.envMap = env;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48), waterMat);
  pond.rotation.x = -Math.PI / 2; pond.scale.set(POND.rx + 0.3, POND.rz + 0.3, 1); pond.position.set(POND.x, 0.06, POND.z);
  pond.receiveShadow = true;
  root.add(pond);
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, STREAM.maxZ - STREAM.minZ + 0.4), waterMat);
  stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.05, (STREAM.minZ + STREAM.maxZ) / 2);
  root.add(stream);

  // ---------------- rocks (procedural original boulders, Poly Haven maps when present)
  const rm = rockMaps();
  const rockMat = new THREE.MeshStandardMaterial({ map: rm.map, normalMap: rm.normal, roughness: 0.92, color: 0xb9b2a4 });
  const wetMat = new THREE.MeshStandardMaterial({ map: rm.map, normalMap: rm.normal, roughness: 0.42, color: 0x8f8a80, metalness: 0.0 });
  loadPolyHaven("rock_boulder_dry").then((ph) => {
    if (!ph) return;
    for (const m of [rockMat, wetMat]) { m.map = ph.map; m.normalMap = ph.normal; m.roughnessMap = ph.rough; m.needsUpdate = true; }
  });
  for (const r of MAP.rocks) {
    const m = new THREE.Mesh(boulderGeo(Math.floor(r.x * 13 + r.z * 7) & 1023, r.r), r.wet ? wetMat : rockMat);
    m.position.set(r.x, 0, r.z); m.rotation.y = r.rot; m.castShadow = true; m.receiveShadow = true;
    root.add(m); blockers.push(m);
  }
  for (const s of MAP.stones) {
    const m = new THREE.Mesh(boulderGeo(Math.floor(s.z * 100) & 1023, s.r), wetMat);
    m.scale.set(1, 0.35, 1); m.position.set(s.x, 0.02, s.z); m.receiveShadow = true;
    root.add(m);
  }

  // ---------------- grass, tall nest grass, reeds
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  windify(grassMat, wind, 0.22);
  const tuft = bladeTuft(7, 0.42, 0.03, 1);
  const tall = bladeTuft(9, 0.72, 0.03, 2);
  const grassPts: { x: number; z: number; s: number; r: number }[] = [];
  const tallPts: typeof grassPts = [];
  const nGrass = q.level === "high" ? 11000 : 3800;
  const near = 60;
  let tries = 0;
  while (grassPts.length < nGrass && tries++ < nGrass * 4) {
    // bias density toward the playable centre
    const x = (rnd() - 0.5) * (W - 3), z = (rnd() - 0.5) * (D - 3) * (rnd() < 0.3 ? 1 : 0.8) + 2;
    const t = terrainAt(x, z);
    if (t !== "grass" || !isFreeSpot(x, z, 0.3)) continue;
    if (Math.abs(x) > near && rnd() < 0.5) continue;
    grassPts.push({ x, z, s: 0.7 + rnd() * 0.7, r: rnd() * 6.28 });
  }
  for (const n of MAP.nests) {
    const count = q.level === "high" ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.28, d = 0.55 + rnd() * 1.1;
      tallPts.push({ x: n.x + Math.cos(a) * d, z: n.z + Math.sin(a) * d, s: 0.85 + rnd() * 0.3, r: rnd() * 6.28 });
    }
  }
  root.add(scatterInstanced(tuft, grassMat, grassPts));
  root.add(scatterInstanced(tall, grassMat, tallPts));
  const reedMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 });
  windify(reedMat, wind, 0.08);
  const reedPts: typeof grassPts = [];
  for (const r of REED_BEDS) {
    const area = (r.maxX - r.minX) * (r.maxZ - r.minZ);
    const cnt = Math.round(area * (q.level === "high" ? 4.5 : 2.2));
    for (let i = 0; i < cnt; i++) reedPts.push({ x: r.minX + rnd() * (r.maxX - r.minX), z: r.minZ + rnd() * (r.maxZ - r.minZ), s: 0.85 + rnd() * 0.35, r: rnd() * 6.28 });
  }
  // reeds along the pond rim
  for (let i = 0; i < 60; i++) {
    const a = rnd() * 6.28;
    if (Math.sin(a) > 0.5 && Math.abs(Math.cos(a)) < 0.4) continue; // leave the gravel landing open
    reedPts.push({ x: POND.x + Math.cos(a) * (POND.rx - 0.2), z: POND.z + Math.sin(a) * (POND.rz - 0.2), s: 0.6 + rnd() * 0.3, r: rnd() * 6.28 });
  }
  root.add(scatterInstanced(reedTuft(3), reedMat, reedPts));

  // ---------------- forest floor patches (orchard, reed edge)
  const ff = forestFloorMaps();
  const ffMat = new THREE.MeshStandardMaterial({ map: ff.map, normalMap: ff.normal, roughness: 1, transparent: true, alphaMap: radialTex("#ffffff", "#000000"), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  loadPolyHaven("forest_floor").then((ph) => { if (ph) { ffMat.map = ph.map; ffMat.normalMap = ph.normal; ffMat.roughnessMap = ph.rough; ffMat.needsUpdate = true; } });
  const patch = (x: number, z: number, sx: number, sz: number) => {
    const g = new THREE.PlaneGeometry(sx, sz); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const uv2 = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) uv2.set([uv.getX(i), uv.getY(i)], i * 2);
    // map tiles by world scale (2 m per repeat); alpha uses the 0..1 uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * sx) / 2, (uv.getY(i) * sz) / 2);
    g.setAttribute("uv1", new THREE.BufferAttribute(uv2, 2));
    const m = new THREE.Mesh(g, ffMat); m.position.set(x, 0.02, z); m.receiveShadow = true; m.renderOrder = 1;
    root.add(m);
  };
  ffMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_fragment>", "diffuseColor.a *= texture2D(alphaMap, vUv1).g;").replace("void main() {", "varying vec2 vUv1;\nvoid main() {"); sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute vec2 uv1;\nvarying vec2 vUv1;\nvoid main() {\nvUv1 = uv1;"); };
  patch(-33, -15, 30, 28); patch(-8, 18, 9, 13); patch(7.5, 17.5, 7, 9); patch(-12, 7.5, 6, 12);

  // ---------------- trees
  const tg = treeGeos();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: false });
  windify(leafMat, wind, 0.004);
  const trunks = new THREE.InstancedMesh(tg.trunk, trunkMat, MAP.trees.length);
  const canopies = new THREE.InstancedMesh(tg.canopy, leafMat, MAP.trees.length);
  const o = new THREE.Object3D();
  MAP.trees.forEach((t, i) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, rnd() * 6.28, 0); o.scale.setScalar(t.s); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix); canopies.setMatrixAt(i, o.matrix); });
  for (const m of [trunks, canopies]) { m.castShadow = true; m.receiveShadow = true; root.add(m); }
  blockers.push(trunks);
  // distant tree line beyond the fence
  const far: { x: number; z: number; s: number; r: number }[] = [];
  for (let i = 0; i < 140; i++) {
    const side = i % 4, t = rnd();
    const x = side < 2 ? (t - 0.5) * (W + 60) : (side === 2 ? -1 : 1) * (W / 2 + 8 + rnd() * 18);
    const z = side >= 2 ? (t - 0.5) * (D + 60) : (side === 0 ? -1 : 1) * (D / 2 + 8 + rnd() * 18);
    far.push({ x, z, s: 1.4 + rnd() * 1.2, r: rnd() * 6.28 });
  }
  const farMesh = new THREE.InstancedMesh(tg.canopy, leafMat, far.length);
  far.forEach((t, i) => { o.position.set(t.x, -0.5, t.z); o.rotation.set(0, t.r, 0); o.scale.set(t.s, t.s * 1.3, t.s); o.updateMatrix(); farMesh.setMatrixAt(i, o.matrix); });
  root.add(farMesh);

  // ---------------- fences (wire): instanced posts + wire strands
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.3, 6); postGeo.translate(0, 0.65, 0);
  const posts: [number, number][] = [];
  const wire: number[] = [];
  for (const f of MAP.fences) {
    const ps = postsAlong(f.x1, f.z1, f.x2, f.z2, 2.6);
    posts.push(...ps);
    for (const h of [0.45, 0.8, 1.15]) wire.push(f.x1, h, f.z1, f.x2, h, f.z2);
  }
  const postMesh = new THREE.InstancedMesh(postGeo, trunkMat, posts.length);
  posts.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.set(0, 0, (rnd() - 0.5) * 0.06); o.scale.setScalar(1); o.updateMatrix(); postMesh.setMatrixAt(i, o.matrix); });
  postMesh.castShadow = true; root.add(postMesh);
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
  root.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x8b8f92, transparent: true, opacity: 0.8 })));

  // ---------------- feed bins (solid cover in the paddock)
  const binMat = new THREE.MeshStandardMaterial({ color: 0x8c949a, roughness: 0.55, metalness: 0.55 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x6d5b3c, roughness: 0.8 });
  for (const b of MAP.bins) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.9, 1.6, 16), binMat); body.position.y = 0.8;
    const lid = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.45, 16), lidMat); lid.position.y = 1.82;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.03, 4, 24), binMat); ring.rotation.x = Math.PI / 2; ring.position.y = 1.1;
    const trough = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.5), lidMat); trough.position.set(0, 0.15, 1.05);
    for (const m of [body, lid, ring, trough]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    g.position.set(b.x, 0, b.z);
    root.add(g); blockers.push(body);
  }

  // ---------------- footbridge
  const plank = planksTex().clone(); plank.repeat.set(1, 1);
  const woodMat = new THREE.MeshStandardMaterial({ map: planksTex(), color: 0xc8b8a0, roughness: 0.9 });
  const bridgeParts: THREE.BufferGeometry[] = [];
  for (let z = STREAM.minZ - 1.2; z <= STREAM.maxZ + 1.2; z += 0.32) bridgeParts.push(boxGeo(BRIDGE.maxX - BRIDGE.minX + 0.2, 0.08, 0.28, (BRIDGE.minX + BRIDGE.maxX) / 2, 0.18 + Math.sin(((z - STREAM.minZ + 1.2) / 5.4) * Math.PI) * 0.18, z));
  for (const x of [BRIDGE.minX, BRIDGE.maxX]) {
    bridgeParts.push(boxGeo(0.1, 0.1, 5.4, x, 1.0, (STREAM.minZ + STREAM.maxZ) / 2));
    for (const z of [STREAM.minZ - 1.1, STREAM.minZ + 0.2, STREAM.maxZ - 0.2, STREAM.maxZ + 1.1]) bridgeParts.push(boxGeo(0.12, 1.05, 0.12, x, 0.5, z));
  }
  const bridge = new THREE.Mesh(mergeGeometries(bridgeParts)!, woodMat);
  bridge.castShadow = true; bridge.receiveShadow = true; root.add(bridge);
  void FORD;

  // ---------------- nests (recessed twig bowls with contact shadows)
  const shadowMat = new THREE.MeshBasicMaterial({ map: radialTex("rgba(0,0,0,0.55)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false });
  for (const n of MAP.nests) {
    const bowl = makeNestBowl(n.species === "ostrich" ? 1.35 : 1, Math.floor(n.x * 31 + n.z * 17));
    bowl.position.set(n.x, 0, n.z);
    root.add(bowl);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), shadowMat);
    sh.rotation.x = -Math.PI / 2; sh.position.set(n.x, 0.015, n.z); root.add(sh);
  }

  // ---------------- hatchery barn
  const B = BARN;
  const barnPlanks = planksTex().clone(); barnPlanks.needsUpdate = true;
  const wallMat = new THREE.MeshStandardMaterial({ map: barnPlanks, color: 0xb89a80, roughness: 0.92, side: THREE.DoubleSide, emissive: 0x3a2a1c, emissiveIntensity: 0.55 });
  const beamMat = new THREE.MeshStandardMaterial({ map: planksTex(), color: 0x8d7660, roughness: 0.9, emissive: 0x2a1e14, emissiveIntensity: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.88, side: THREE.DoubleSide, emissive: 0x1c140e, emissiveIntensity: 0.6 });
  (roofMat.map as THREE.Texture).repeat.set(10, 3);
  const floorTex = strawTex().clone(); floorTex.needsUpdate = true; floorTex.repeat.set(20, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(B.maxX - B.minX, B.maxZ - B.minZ), new THREE.MeshStandardMaterial({ map: floorTex, color: 0xa89670, roughness: 1, emissive: 0x30261a, emissiveIntensity: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.012, (B.minZ + B.maxZ) / 2); floor.receiveShadow = true; root.add(floor);
  // blue gate line: painted boundary at z = 28
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.6 });
  root.add(boxMesh(B.maxX - B.minX, 0.02, 0.35, blueMat, 0, 0.02, B.minZ, false));
  const wallParts: THREE.BufferGeometry[] = [];
  for (const c of MAP.colliders) if (c.kind === "box" && c.tag === "barnwall") wallParts.push(boxGeo(c.maxX - c.minX, B.eave, c.maxZ - c.minZ, (c.minX + c.maxX) / 2, B.eave / 2, (c.minZ + c.maxZ) / 2));
  // lintels over doors
  wallParts.push(boxGeo(0.35, B.eave - 3.1, 3.2, B.minX - 0.175, 3.1 + (B.eave - 3.1) / 2, 40));
  wallParts.push(boxGeo(0.35, B.eave - 3.1, 3.2, B.maxX + 0.175, 3.1 + (B.eave - 3.1) / 2, 40));
  wallParts.push(boxGeo(3.2, B.eave - 3.1, 0.35, 0, 3.1 + (B.eave - 3.1) / 2, B.maxZ + 0.175));
  const walls = new THREE.Mesh(mergeGeometries(wallParts)!, wallMat);
  walls.castShadow = true; walls.receiveShadow = true; root.add(walls); blockers.push(walls);
  // gable ends
  const gable = new THREE.Shape();
  gable.moveTo(B.minZ - 0.8, B.eave); gable.lineTo((B.minZ + B.maxZ) / 2, B.ridge); gable.lineTo(B.maxZ + 0.8, B.eave); gable.lineTo(B.minZ - 0.8, B.eave);
  for (const x of [B.minX - 0.17, B.maxX + 0.17]) {
    const gg = new THREE.ShapeGeometry(gable);
    const uv = gg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.25);
    const m = new THREE.Mesh(gg, wallMat); m.rotation.y = -Math.PI / 2; m.position.x = x; m.castShadow = true; root.add(m);
  }
  // roof slopes
  const midZ = (B.minZ + B.maxZ) / 2, run = midZ - B.minZ + 0.8, rise = B.ridge - B.eave;
  const slopeLen = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(B.maxX - B.minX + 2, 0.16, slopeLen + 0.7), roofMat);
    roof.position.set(0, B.eave + rise / 2 + 0.1, midZ + (s * run) / 2);
    roof.rotation.x = s * ang;
    roof.castShadow = true; roof.receiveShadow = true; root.add(roof);
  }
  // trusses: tie beams, rafters, king posts (instanced via merge)
  const truss: THREE.BufferGeometry[] = [];
  for (let x = B.minX + 2; x <= B.maxX - 2; x += 4) {
    truss.push(boxGeo(0.2, 0.25, B.maxZ - B.minZ, x, B.eave - 0.15, midZ));
    truss.push(boxGeo(0.18, rise - 0.2, 0.18, x, B.eave + (rise - 0.2) / 2, midZ));
    for (const s of [-1, 1]) truss.push(boxGeo(0.18, 0.22, slopeLen, x, B.eave + rise / 2 - 0.05, midZ + (s * run) / 2, 0, s * ang));
    for (const s of [-1, 1]) truss.push(boxGeo(0.12, 0.12, run * 0.7, x, B.eave + rise * 0.35, midZ + s * run * 0.35, 0, -s * ang * 1.4));
  }
  truss.push(boxGeo(B.maxX - B.minX, 0.3, 0.3, 0, B.eave - 0.15, B.minZ + 0.1)); // north eave beam
  truss.push(boxGeo(B.maxX - B.minX, 0.25, 0.25, 0, B.ridge - 0.1, midZ)); // ridge beam
  for (const c of MAP.colliders) if (c.kind === "circle" && c.tag === "post") truss.push(boxGeo(0.36, B.eave, 0.36, c.x, B.eave / 2, c.z));
  const trussMesh = new THREE.Mesh(mergeGeometries(truss)!, beamMat);
  trussMesh.castShadow = true; trussMesh.receiveShadow = true; root.add(trussMesh);
  // blue gateposts on the north line
  for (const c of MAP.colliders) if (c.kind === "circle" && c.tag === "post") root.add(boxMesh(0.42, 0.5, 0.42, blueMat, c.x, 0.25, c.z));
  // working doors (hinged leaves that swing open when someone approaches)
  const doors: WorldHandles["doors"] = [];
  const doorMat = new THREE.MeshStandardMaterial({ map: planksTex(), color: 0x9b4a35, roughness: 0.9 });
  const addDoor = (hx: number, hz: number, axis: "z" | "x", dir: number, sign: number) => {
    const pivot = new THREE.Object3D(); pivot.position.set(hx, 0, hz);
    const leaf = boxMesh(axis === "z" ? 0.1 : 1.55, 3.05, axis === "z" ? 1.55 : 0.1, doorMat, axis === "z" ? 0 : dir * 0.78, 1.53, axis === "z" ? dir * 0.78 : 0);
    const brace = boxMesh(axis === "z" ? 0.12 : 1.5, 0.14, axis === "z" ? 1.5 : 0.12, beamMat, leaf.position.x, 1.5, leaf.position.z);
    brace.rotation[axis === "z" ? "x" : "z"] = 0.9;
    pivot.add(leaf, brace); root.add(pivot);
    doors.push({ pivot, x: axis === "z" ? hx : hx + dir * 0.8, z: axis === "z" ? hz + dir * 0.8 : hz, sign, open: 0 });
  };
  addDoor(B.minX - 0.15, 40 - 1.6, "z", 1, -1); addDoor(B.minX - 0.15, 40 + 1.6, "z", -1, 1);
  addDoor(B.maxX + 0.15, 40 - 1.6, "z", 1, 1); addDoor(B.maxX + 0.15, 40 + 1.6, "z", -1, -1);
  addDoor(-1.6, B.maxZ + 0.15, "x", 1, 1); addDoor(1.6, B.maxZ + 0.15, "x", -1, -1);

  // straw bales along the back wall + loose straw
  const baleMat = new THREE.MeshStandardMaterial({ map: strawTex(), color: 0xd8c07a, roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5 + (rnd() - 0.5);
    root.add(boxMesh(1.2, 0.6, 0.6, baleMat, x, 0.3, B.maxZ - 0.8));
    if (i % 2) root.add(boxMesh(1.2, 0.6, 0.6, baleMat, x + 0.2, 0.9, B.maxZ - 0.85));
  }

  // ---------------- pens: board walls, blue gates, signs, incubator lamps, treadmills
  const penMat = new THREE.MeshStandardMaterial({ map: planksTex(), color: 0xdcc8aa, roughness: 0.9, emissive: 0x3a2c1e, emissiveIntensity: 0.5 });
  const penParts: THREE.BufferGeometry[] = [];
  for (const c of MAP.colliders) if (c.kind === "box" && c.tag === "penwall") {
    const w = c.maxX - c.minX, d = c.maxZ - c.minZ;
    penParts.push(boxGeo(w, 0.18, d, (c.minX + c.maxX) / 2, 1.1, (c.minZ + c.maxZ) / 2)); // top rail
    penParts.push(boxGeo(Math.max(0.06, w - 0.02), 0.85, Math.max(0.06, d - 0.02), (c.minX + c.maxX) / 2, 0.45, (c.minZ + c.maxZ) / 2)); // boards
  }
  for (const p of MAP.pens) for (const [x, z] of [[p.x - PEN_HALF_W, p.z - PEN_HALF_D], [p.x + PEN_HALF_W, p.z - PEN_HALF_D], [p.x - PEN_HALF_W, p.z + PEN_HALF_D], [p.x + PEN_HALF_W, p.z + PEN_HALF_D]]) penParts.push(boxGeo(0.2, 1.35, 0.2, x, 0.675, z));
  const penMesh = new THREE.Mesh(mergeGeometries(penParts)!, penMat);
  penMesh.castShadow = true; penMesh.receiveShadow = true; root.add(penMesh);
  const penFloorMat = new THREE.MeshStandardMaterial({ map: strawTex(), color: 0xe2cf8d, roughness: 1, emissive: 0x3c3018, emissiveIntensity: 0.6 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x3c3a36, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide });
  const bulbOff = new THREE.MeshStandardMaterial({ color: 0x55504a, roughness: 0.4 });
  const bulbOn = new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xff9a3c, emissiveIntensity: 2.2 });
  const poolMat = new THREE.MeshBasicMaterial({ map: radialTex("rgba(255,170,80,0.55)", "rgba(255,150,60,0)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pens: PenVisual[] = [];
  for (const p of MAP.pens) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(PEN_HALF_W * 2 - 0.3, PEN_HALF_D * 2 - 0.3), penFloorMat);
    fl.rotation.x = -Math.PI / 2; fl.position.set(p.x, 0.02, p.z); fl.receiveShadow = true; root.add(fl);
    // blue gate: posts + swung-open leaf
    const front = p.z - PEN_HALF_D;
    root.add(boxMesh(0.22, 1.6, 0.22, blueMat, p.x - GATE_HALF, 0.8, front));
    root.add(boxMesh(0.22, 1.6, 0.22, blueMat, p.x + GATE_HALF, 0.8, front));
    const leafPivot = new THREE.Object3D(); leafPivot.position.set(p.x + GATE_HALF, 0, front);
    const leaf = new THREE.Group();
    for (const y of [0.3, 0.7, 1.05]) leaf.add(boxMesh(2.3, 0.1, 0.06, blueMat, -1.15, y, 0));
    leaf.add(boxMesh(0.08, 0.9, 0.06, blueMat, -2.25, 0.65, 0));
    leafPivot.add(leaf); leafPivot.rotation.y = -1.35; root.add(leafPivot);
    // sign high enough to read from the field (back row higher)
    const sh = p.z > 40 ? 3.9 : 2.5;
    for (const dx of [-1.1, 1.1]) root.add(boxMesh(0.12, sh + 0.5, 0.12, beamMat, p.x + dx, (sh + 0.5) / 2, front - 0.05));
    const [sc] = canvas(512, 256);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.25), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8, side: THREE.DoubleSide }));
    sign.position.set(p.x, sh, front - 0.12); sign.rotation.y = Math.PI; sign.castShadow = true; root.add(sign);
    const back = boxMesh(2.6, 1.35, 0.06, beamMat, p.x, sh, front - 0.05); root.add(back);
    // incubator lamp bar and slots
    const bar = boxMesh(5.4, 0.1, 0.1, beamMat, p.x - 1.05, 1.95, p.z + 2.0); root.add(bar);
    for (const dx of [-3.6, 1.5]) root.add(boxMesh(0.1, 1.95, 0.1, beamMat, p.x + dx, 0.97, p.z + 2.55));
    const bulbs: THREE.Mesh[] = [], pools: THREE.Mesh[] = [];
    p.slots.forEach((s) => {
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12, 1, true), lampMat); shade.position.set(s.x, 1.72, s.z); root.add(shade);
      const cord = boxMesh(0.015, 0.15, 0.015, lampMat, s.x, 1.86, s.z, false); root.add(cord);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), bulbOff); bulb.position.set(s.x, 1.62, s.z); root.add(bulb); bulbs.push(bulb);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(s.x, 0.04, s.z); pool.visible = false; root.add(pool); pools.push(pool);
      const bowl = makeNestBowl(0.62, Math.floor(s.x * 10)); bowl.position.set(s.x, 0.02, s.z); root.add(bowl);
    });
    // treadmill
    const tm = p.treadmill;
    root.add(boxMesh(1.15, 0.16, 2.6, lampMat, tm.x, 0.08, tm.z));
    const bt = beltTex().clone(); bt.needsUpdate = true; bt.repeat.set(1, 2);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.4), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 }));
    belt.rotation.x = -Math.PI / 2; belt.position.set(tm.x, 0.17, tm.z); belt.receiveShadow = true; root.add(belt);
    for (const dx of [-0.52, 0.52]) {
      root.add(boxMesh(0.05, 1.05, 0.05, lampMat, tm.x + dx, 0.6, tm.z - 1.1));
      root.add(boxMesh(0.05, 0.05, 0.7, lampMat, tm.x + dx, 1.1, tm.z - 0.8));
    }
    root.add(boxMesh(1.1, 0.06, 0.06, lampMat, tm.x, 1.12, tm.z - 1.12));
    root.add(boxMesh(0.5, 0.3, 0.08, new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x113355, emissiveIntensity: 0.6 }), tm.x, 1.25, tm.z - 1.14));
    pens.push({ sign, signTex: st, signCanvas: sc, belt: bt, bulbs, pools, gateLeaf: leafPivot, owner: "?", ownerName: null, capacity: -1 });
  }

  const bulbOnMat = bulbOn, bulbOffMat = bulbOff;
  const handles: WorldHandles = {
    root, pens, doors, windUniform: wind, water: [pond, stream], cameraBlockers: blockers,
    setPen(i, owner, name, color, capacity) {
      const pv = pens[i];
      if (pv.owner !== owner || pv.ownerName !== name) {
        pv.owner = owner; pv.ownerName = name;
        const g = pv.signCanvas.getContext("2d")!;
        g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 512, 256);
        g.strokeStyle = "#2f6fd6"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = owner ? color : "#8a8170";
        g.font = "bold 120px Segoe UI Symbol, Arial Unicode MS, sans-serif";
        g.fillText(PEN_SYMBOLS[i], 110, 128);
        g.fillStyle = "#2a2a22"; g.font = `bold ${name && name.length > 9 ? 44 : 56}px Trebuchet MS, sans-serif`;
        g.fillText(owner ? (name ?? "") : "Free pen", 330, 110);
        g.font = "28px Trebuchet MS, sans-serif"; g.fillStyle = "#5a5446";
        g.fillText(owner ? "hatchery pen" : "join to claim", 330, 175);
        pv.signTex.needsUpdate = true;
      }
      if (pv.capacity !== capacity) {
        pv.capacity = capacity;
        pv.bulbs.forEach((b, k) => { b.material = k < capacity && owner ? bulbOnMat : bulbOffMat; pv.pools[k].visible = k < capacity && !!owner; });
      }
    },
    update(dt, time, people, training) {
      wind.value = time;
      (waterMat.normalMap as THREE.Texture).offset.set(time * 0.01, time * 0.006);
      pens.forEach((pv, i) => { if (training[i]) pv.belt.offset.y -= dt * 2.6; });
      for (const d of doors) {
        let near = false;
        for (const p of people) if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < 20) { near = true; break; }
        d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 4);
        d.pivot.rotation.y = d.sign * d.open * 1.45;
      }
    },
  };
  return handles;
}
