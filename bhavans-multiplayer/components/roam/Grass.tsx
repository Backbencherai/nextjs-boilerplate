"use client";

/**
 * Real 3D grass on the plaza lawns: thousands of instanced clumps of blades that sway in the wind,
 * picked up by the same breeze as the trees. Lit as if every blade faced the sky, so the lawn
 * shades like the ground beneath it instead of flickering card by card.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rng } from "@/lib/game/world";
import { timeU, windU } from "./Weather";

let bladeTex: THREE.Texture | null = null;
function bladeTexture() {
  if (bladeTex) return bladeTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = rng("blades");
  for (let k = 0; k < 30; k++) {
    const x = 6 + r() * 116;
    const h = 56 + r() * 70;
    const lean = (r() - 0.5) * 34;
    const w = 2.5 + r() * 3;
    const gr = g.createLinearGradient(0, 128, 0, 128 - h);
    gr.addColorStop(0, "#3a5a22");
    gr.addColorStop(0.55, "#7da544");
    gr.addColorStop(1, r() < 0.2 ? "#d8d08a" : "#b7d26d");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x - w, 128);
    g.quadraticCurveTo(x + lean * 0.25 - w * 0.4, 128 - h * 0.6, x + lean, 128 - h);
    g.quadraticCurveTo(x + lean * 0.25 + w * 0.4, 128 - h * 0.6, x + w, 128);
    g.fill();
  }
  bladeTex = new THREE.CanvasTexture(c);
  bladeTex.colorSpace = THREE.SRGBColorSpace;
  bladeTex.anisotropy = 4;
  return bladeTex;
}

let clumpGeo: THREE.BufferGeometry | null = null;
function clump() {
  if (clumpGeo) return clumpGeo;
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const p = new THREE.PlaneGeometry(0.6, 0.22);
    p.translate(0, 0.11, 0);
    p.rotateY((k * Math.PI) / 3);
    parts.push(p);
  }
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let off = 0;
  for (const p of parts) {
    pos.push(...(p.getAttribute("position").array as Float32Array));
    uv.push(...(p.getAttribute("uv").array as Float32Array));
    idx.push(...Array.from(p.getIndex()!.array, (i) => i + off));
    off += p.getAttribute("position").count;
    p.dispose();
  }
  clumpGeo = new THREE.BufferGeometry();
  clumpGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  clumpGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  // every blade "faces the sky" so the lawn lights evenly
  clumpGeo.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: off }, () => [0, 1, 0]).flat(), 3));
  clumpGeo.setIndex(idx);
  return clumpGeo;
}

export function Grass({ areas, tint, density, avoid = [] }: { areas: [number, number, number][]; tint: string; density: number; avoid?: [number, number, number][] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const r = rng("lawn-grass");
    const out: [number, number, number, number][] = [];
    for (const [cx, cz, size] of areas) {
      const n = Math.round(size * size * density);
      for (let k = 0; k < n; k++) {
        const x = cx + (r() - 0.5) * (size - 0.6);
        const z = cz + (r() - 0.5) * (size - 0.6);
        if (avoid.some(([ax, az, ar]) => (x - ax) ** 2 + (z - az) ** 2 < ar * ar)) continue;
        out.push([x, z, r() * Math.PI * 2, 0.7 + r() * 0.7]);
      }
    }
    return out;
  }, [areas, density, avoid]);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: bladeTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, color: tint });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = timeU;
      sh.uniforms.uWind = windU;
      sh.vertexShader =
        "uniform float uTime;\nuniform float uWind;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec4 gp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float bend = position.y * position.y * 14.0;
  float gust = sin(uTime * 1.3 + gp.x * 0.08 + gp.z * 0.05) * 0.5 + 0.5;
  transformed.x += sin(uTime * 2.6 + gp.x * 0.7 + gp.z * 0.4) * (0.03 + uWind * 0.2) * bend * (0.6 + gust);
  transformed.z += cos(uTime * 2.1 + gp.z * 0.6) * (0.02 + uWind * 0.12) * bend;
#endif`
        );
    };
    m.customProgramCacheKey = () => "bhv-grass";
    return m;
  }, [tint]);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    const r = rng("lawn-grass-tint");
    spots.forEach(([x, z, rot, s], i) => {
      m.compose(new THREE.Vector3(x, 0.22, z), q.setFromAxisAngle(up, rot), new THREE.Vector3(s, 0.75 + r() * 0.55, s));
      im.setMatrixAt(i, m);
      // some clumps a touch drier or lusher, like a real lawn
      im.setColorAt(i, c.setHSL(0.22 + (r() - 0.5) * 0.06, 0.25 + r() * 0.2, 0.82 + r() * 0.18));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [spots]);
  useLayoutEffect(() => () => mat.dispose(), [mat]);
  if (!spots.length) return null;
  return <instancedMesh ref={ref} args={[clump(), mat, spots.length]} receiveShadow frustumCulled={false} />;
}

/** Flower beds: soil with leafy stems and blooms in the bed's colour (a few strays of the others mixed in). */
export function Flowers({ beds, colors, density = 9 }: { beds: [number, number, number, string][]; colors: string[]; density?: number }) {
  const heads = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const r = rng("flowerbeds");
    const out: [number, number, number, string][] = [];
    for (const [cx, cz, rad, col] of beds) {
      const n = Math.round(Math.PI * rad * rad * density);
      for (let k = 0; k < n; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * (rad - 0.25);
        out.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, 0.25 + r() * 0.3, r() < 0.12 ? colors[Math.floor(r() * colors.length)] : col]);
      }
    }
    return out;
  }, [beds, colors, density]);
  const geos = useMemo(() => {
    const head = new THREE.IcosahedronGeometry(0.09, 0);
    head.scale(1, 0.6, 1);
    const leaf = new THREE.ConeGeometry(0.16, 1, 5, 1, true);
    leaf.translate(0, 0.5, 0);
    return { head, leaf };
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const r = rng("flowerbeds-pose");
    spots.forEach(([x, z, h, col], i) => {
      m.makeTranslation(x, 0.6 + h, z);
      heads.current?.setMatrixAt(i, m);
      heads.current?.setColorAt(i, c.set(col).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.12));
      m.makeRotationY(r() * 6.28).scale(new THREE.Vector3(1, h + 0.05, 1)).setPosition(x, 0.6, z);
      leaves.current?.setMatrixAt(i, m);
    });
    for (const im of [heads.current, leaves.current]) {
      if (!im) continue;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }, [spots]);
  useLayoutEffect(() => () => (geos.head.dispose(), geos.leaf.dispose()), [geos]);
  return (
    <>
      <instancedMesh ref={heads} args={[geos.head, undefined, spots.length]} frustumCulled={false} castShadow>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[geos.leaf, undefined, spots.length]} frustumCulled={false}>
        <meshStandardMaterial color="#3f7a32" roughness={0.85} side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}
