"use client";
/*
 * What you see when you're down on the ground: a living carpet of grass blades and wild tufts around you
 * (scanned grass clumps, Sketchfab CC-BY), all swaying in the real wind, and real tree models placed by hand.
 * The carpet is built cell by cell from the same map that paints the terrain, so it only grows where the
 * ground is grass, and it fades out smoothly at its edge and as you climb.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SF, useRealParts } from "@/components/roam/Real";
import { addWind, timeU, windU } from "@/components/roam/Weather";
import { AIRPORT, TOWN, ZOO, groundAt, nearAirport, railNear, slopeAt, snowLineFor, splatAt, type Grid } from "./world";

function h32(a: number, b: number, c = 0) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2246822519)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/* ───────── the blades ───────── */
let bladeTex: THREE.Texture | null = null;
function bladeTexture() {
  if (bladeTex) return bladeTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // (colours taken from the meadow texture underneath, so the blades grow out of it rather than sit on it)
  const tips = ["#b7ad62", "#a3a65a", "#8f9a49", "#c4b878", "#9aa451"];
  for (let k = 0; k < 70; k++) {
    const x = 4 + r() * 248;
    const h = 50 + r() * 76;
    const lean = (r() - 0.5) * 40;
    const w = 1.6 + r() * 2.6;
    const gr = g.createLinearGradient(0, 128, 0, 128 - h);
    gr.addColorStop(0, "#3d3a18");
    gr.addColorStop(0.5, r() < 0.5 ? "#6d6b2e" : "#66762f");
    gr.addColorStop(1, tips[Math.floor(r() * tips.length)]);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x - w, 128);
    g.quadraticCurveTo(x + lean * 0.3 - w * 0.4, 128 - h * 0.6, x + lean, 128 - h);
    g.quadraticCurveTo(x + lean * 0.3 + w * 0.4, 128 - h * 0.6, x + w, 128);
    g.fill();
  }
  bladeTex = new THREE.CanvasTexture(c);
  bladeTex.colorSpace = THREE.SRGBColorSpace;
  bladeTex.anisotropy = 4;
  return bladeTex;
}

/** Three crossed cards of blades, about knee high. Normals face the sky so the lawn lights like the ground. */
function bladeClump() {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    const cx = Math.cos(a) * 0.55;
    const cz = Math.sin(a) * 0.55;
    const o = pos.length / 3;
    pos.push(-cx, 0, -cz, cx, 0, cz, cx, 0.42, cz, -cx, 0.42, -cz);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [0, 1, 0]).flat(), 3));
  g.setIndex(idx);
  return g;
}

const coverU = { r: { value: 60 }, fade: { value: 1 } };
/** Sways with the wind, bends more at the tip, and shrinks away at the edge of the carpet and as you climb. */
function carpetShader(m: THREE.Material, key: string, bendPow: number) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = timeU;
    sh.uniforms.uWind = windU;
    sh.uniforms.uR = coverU.r;
    sh.uniforms.uFade = coverU.fade;
    sh.vertexShader =
      "uniform float uTime;\nuniform float uWind;\nuniform float uR;\nuniform float uFade;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec4 gp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float fd = distance(gp.xz, cameraPosition.xz);
  float keep = smoothstep(uR, uR * 0.72, fd) * uFade;
  transformed *= keep;
  float bend = pow(max(position.y, 0.0) * ${bendPow.toFixed(2)}, 2.0);
  float gust = sin(uTime * 0.9 + gp.x * 0.045 + gp.z * 0.03) * 0.5 + 0.5;
  transformed.x += (sin(uTime * 2.4 + gp.x * 0.6 + gp.z * 0.35) * 0.35 + gust) * (0.04 + uWind * 0.32) * bend;
  transformed.z += cos(uTime * 1.9 + gp.z * 0.5) * (0.03 + uWind * 0.16) * bend;
#endif`
      );
  };
  m.customProgramCacheKey = () => key;
}

/** Tarmac at the airport: runway, taxiway and its links, apron, terminal and hangars (with a little verge). */
function paved(x: number, z: number) {
  const dx = x - AIRPORT.x;
  const dz = z - AIRPORT.z;
  const L = AIRPORT.len;
  if (Math.abs(dx) < L / 2 + 40 && Math.abs(dz) < AIRPORT.wid / 2 + 12) return true;
  if (Math.abs(dx) < (L - 160) / 2 + 3 && Math.abs(dz - 90) < 13) return true;
  if (Math.abs(Math.abs(dx) - (L / 2 - 90)) < 13 && dz > 0 && dz < 95) return true;
  return dx > -260 && dx < 190 && dz > 95 && dz < 285;
}

type Cell = { blades: Float32Array; nb: number; tufts: Float32Array[]; nt: number[] };
const CELL = 10;
const TUFTS = 9;

/** The carpet of grass that follows you on the ground. */
export function GroundCover({ g, mobile, lawn }: { g: Grid; mobile: boolean; lawn?: (x: number, z: number) => number }) {
  const R = mobile ? 34 : 62;
  const RT = mobile ? 55 : 95; // wild tufts reach further than the blades
  const DENS = mobile ? 0.9 : 1.7; // blade clumps per m² on full grass
  const TDENS = mobile ? 0.03 : 0.055;
  const capB = Math.ceil(Math.PI * (R + CELL) ** 2 * DENS);
  const capT = Math.ceil((Math.PI * (RT + CELL) ** 2 * TDENS) / TUFTS) * 3 + 40;
  const { camera } = useThree();
  const tuftParts = useRealParts(SF("tufts"), { height: 1.0 });
  // each tuft of the scan stands on its own, centred, so they can be scattered one by one
  const tufts = useMemo(
    () =>
      tuftParts.slice(0, TUFTS).map((p) => {
        const geo = p.geo.clone();
        geo.computeBoundingBox();
        const b = geo.boundingBox!;
        geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y - 0.03, -(b.min.z + b.max.z) / 2);
        const m = (p.mat as THREE.MeshStandardMaterial).clone();
        m.alphaTest = 0.5;
        m.transparent = false;
        m.side = THREE.DoubleSide;
        m.color.multiplyScalar(0.9);
        carpetShader(m, "sky2-tuft", 1.4);
        return { geo, mat: m };
      }),
    [tuftParts]
  );
  const blade = useMemo(() => {
    const geo = bladeClump();
    const mat = new THREE.MeshStandardMaterial({ map: bladeTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 });
    carpetShader(mat, "sky2-blade", 2.4);
    return { geo, mat };
  }, []);
  useEffect(() => () => (blade.geo.dispose(), blade.mat.dispose()), [blade]);
  useEffect(() => () => tufts.forEach((t) => (t.geo.dispose(), t.mat.dispose())), [tufts]);
  const bRef = useRef<THREE.InstancedMesh>(null);
  const tRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const cells = useMemo(() => new Map<number, Cell>(), []);
  const last = useRef(new THREE.Vector3(1e9, 0, 1e9));
  const line = useMemo(() => snowLineFor(), []);

  const zooGrass = (x: number, z: number) => {
    const w = lawn!(x, z);
    return w < 0 ? 0.9 : w; // (just outside the fence: ordinary meadow)
  };
  const cellAt = (ci: number, cj: number): Cell => {
    const key = (ci + 2000) * 4096 + (cj + 2000);
    let c = cells.get(key);
    if (c) return c;
    if (cells.size > 6000) cells.clear();
    const x0 = ci * CELL;
    const z0 = cj * CELL;
    const cx = x0 + CELL / 2;
    const cz = z0 + CELL / 2;
    // what this patch of ground is (the same weights the terrain is painted with)
    const hc = groundAt(g, cx, cz);
    const zd = Math.hypot(cx - ZOO.x, cz - ZOO.z);
    let grass = 0;
    let wild = 0;
    const inZoo = !!lawn && zd < ZOO.r + 20;
    const inSavanna = zd < 175;
    if (inZoo) {
      // (the zoo decides spot by spot: lawns and the savanna, not its paths and enclosures)
      grass = 0.9;
      wild = inSavanna ? 0.9 : 0.25;
    } else if (hc > 3.5 && Math.hypot(cx - TOWN.x, cz - TOWN.z) > TOWN.r * 0.97 && railNear(cx, cz, 24).d > 5) {
      const [, gw, fw, rw] = splatAt(cx, cz, hc, slopeAt(g, cx, cz), line);
      grass = Math.min(1, gw + fw * 0.35);
      wild = Math.min(1, gw * 0.8 + fw * 0.9 + rw * 0.25);
    }
    const nearField = nearAirport(cx, cz, 20);
    const nb = Math.round(CELL * CELL * DENS * grass);
    const blades = new Float32Array(nb * 16);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let kb = 0;
    for (let k = 0; k < nb; k++) {
      const x = x0 + h32(ci, cj, k * 4) * CELL;
      const z = z0 + h32(ci, cj, k * 4 + 1) * CELL;
      const y = groundAt(g, x, z);
      if (y < 3.2 || (nearField && paved(x, z))) continue;
      if (inZoo && h32(ci, cj, k * 4 + 7) > zooGrass(x, z) / 0.9) continue;
      const sc = 0.65 + h32(ci, cj, k * 4 + 2) * 0.8;
      m.compose(v.set(x, y - 0.02, z), q.setFromAxisAngle(up, h32(ci, cj, k * 4 + 3) * 6.283), s.set(sc, sc * (0.7 + grass * 0.5), sc));
      m.toArray(blades, kb * 16);
      kb++;
    }
    const nt = new Array(TUFTS).fill(0);
    const tl: number[][] = Array.from({ length: TUFTS }, () => []);
    const ntot = Math.round(CELL * CELL * TDENS * wild + (h32(ci, cj, 999) < (CELL * CELL * TDENS * wild) % 1 ? 1 : 0));
    for (let k = 0; k < ntot; k++) {
      const x = x0 + h32(ci, cj, 5000 + k * 5) * CELL;
      const z = z0 + h32(ci, cj, 5001 + k * 5) * CELL;
      const y = groundAt(g, x, z);
      if (y < 3.2 || (nearField && paved(x, z))) continue;
      if (inZoo && zooGrass(x, z) <= 0) continue;
      const t = Math.floor(h32(ci, cj, 5002 + k * 5) * TUFTS);
      const sc = (inSavanna ? 0.9 : 0.6) + h32(ci, cj, 5003 + k * 5) * 0.7;
      m.compose(v.set(x, y, z), q.setFromAxisAngle(up, h32(ci, cj, 5004 + k * 5) * 6.283), s.set(sc, sc, sc));
      tl[t].push(...m.toArray());
      nt[t]++;
    }
    c = { blades: blades.subarray(0, kb * 16), nb: kb, tufts: tl.map((a) => Float32Array.from(a)), nt };
    cells.set(key, c);
    return c;
  };

  useFrame(() => {
    const cp = camera.position;
    const above = cp.y - groundAt(g, cp.x, cp.z);
    coverU.fade.value = THREE.MathUtils.smoothstep(70, 30, above);
    coverU.r.value = R;
    const bm = bRef.current;
    if (!bm) return;
    const on = coverU.fade.value > 0.001;
    bm.visible = on;
    for (const t of tRefs.current) if (t) t.visible = on;
    if (!on || Math.hypot(cp.x - last.current.x, cp.z - last.current.z) < 5) return;
    last.current.copy(cp);
    const reach = Math.max(R, RT);
    const i0 = Math.floor((cp.x - reach) / CELL);
    const i1 = Math.floor((cp.x + reach) / CELL);
    const j0 = Math.floor((cp.z - reach) / CELL);
    const j1 = Math.floor((cp.z + reach) / CELL);
    const bArr = bm.instanceMatrix.array as Float32Array;
    let nb = 0;
    const nt = new Array(TUFTS).fill(0);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = Math.max(0, Math.abs((i + 0.5) * CELL - cp.x) - CELL * 0.71);
        const dz = Math.max(0, Math.abs((j + 0.5) * CELL - cp.z) - CELL * 0.71);
        const d = Math.hypot(dx, dz);
        if (d > reach) continue;
        const c = cellAt(i, j);
        if (d <= R && c.nb && nb + c.nb <= capB) {
          bArr.set(c.blades, nb * 16);
          nb += c.nb;
        }
        if (d <= RT)
          for (let t = 0; t < TUFTS; t++) {
            const tm = tRefs.current[t];
            if (!tm || !c.nt[t] || nt[t] + c.nt[t] > capT) continue;
            (tm.instanceMatrix.array as Float32Array).set(c.tufts[t], nt[t] * 16);
            nt[t] += c.nt[t];
          }
      }
    bm.count = nb;
    bm.instanceMatrix.needsUpdate = true;
    for (let t = 0; t < TUFTS; t++) {
      const tm = tRefs.current[t];
      if (!tm) continue;
      tm.count = nt[t];
      tm.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <instancedMesh ref={bRef} args={[blade.geo, blade.mat, capB]} frustumCulled={false} receiveShadow={!mobile} />
      {tufts.map((t, i) => (
        <instancedMesh key={i} ref={(el) => void (tRefs.current[i] = el)} args={[t.geo, t.mat, capT]} frustumCulled={false} castShadow={!mobile} receiveShadow={!mobile} />
      ))}
    </>
  );
}

/** A real tree (or any model) placed at a list of spots, swaying in the wind. */
export function ModelInstances({ url, height, spots, wind = 0.25, shadow = true }: { url: string; height: number; spots: THREE.Matrix4[]; wind?: number; shadow?: boolean }) {
  const parts = useRealParts(url, { height });
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useEffect(() => {
    for (const p of parts) {
      const m = p.mat as THREE.MeshStandardMaterial;
      if (m.emissiveMap) (m.emissiveMap = null), m.emissive.set(0);
      if (p.leaves) addWind(m, wind);
    }
  }, [parts, wind]);
  useLayoutEffect(() => {
    for (const im of refs.current) {
      if (!im) continue;
      spots.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
  }, [spots, parts]);
  return (
    <>
      {parts.map((p, i) => (
        <instancedMesh key={p.name} ref={(el) => void (refs.current[i] = el)} args={[p.geo, p.mat, spots.length]} castShadow={shadow} receiveShadow />
      ))}
    </>
  );
}
