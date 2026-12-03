"use client";
/*
 * Forests: tens of thousands of trees, swaying in the real wind.
 * Near you they're real scanned-style models (pine and palm, Sketchfab CC-BY); further out, light stand-ins
 * of the same size and colour take over, and the hand-over happens in the shader so nothing is uploaded per frame.
 * Far trees are split into chunks so the ones behind you are skipped.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SF, useRealParts } from "@/components/roam/Real";
import { addWind, timeU, windU } from "@/components/roam/Weather";
import { HALF, trees, type Grid, type Tree } from "./world";

const H = { 0: 19, 1: 12, 2: 11 } as const; // base heights (m) for conifer, broadleaf, palm
// where the real models are standing (per kind), so the stand-ins step aside exactly there
const nearU = [0, 1, 2].map(() => ({ c: { value: new THREE.Vector3(1e9, 0, 1e9) }, r: { value: 0 } }));
const MODEL = { 0: "pine", 1: "oak", 2: "palm" } as const;

function proxyGeo(kind: 0 | 1 | 2) {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, c: string) => {
    const col = new THREE.Color(c);
    const n = g.getAttribute("position").count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [col.r, col.g, col.b]).flat(), 3));
    return g.index ? g.toNonIndexed() : g;
  };
  if (kind === 0) {
    parts.push(paint(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 5, 1, true).translate(0, 0.15, 0), "#4a3526"));
    parts.push(paint(new THREE.ConeGeometry(0.24, 0.62, 7, 1, true).translate(0, 0.5, 0), "#ffffff"));
    parts.push(paint(new THREE.ConeGeometry(0.17, 0.45, 7, 1, true).translate(0, 0.78, 0), "#f2f2f2"));
  } else if (kind === 1) {
    parts.push(paint(new THREE.CylinderGeometry(0.035, 0.05, 0.45, 5, 1, true).translate(0, 0.22, 0), "#56402c"));
    // a spreading crown of uneven lumps, lighter on top, darker underneath
    const lumps: [number, number, number, number][] = [[0, 0.68, 0, 0.3], [0.2, 0.6, 0.08, 0.22], [-0.18, 0.62, -0.06, 0.23], [0.04, 0.58, -0.2, 0.2], [-0.05, 0.6, 0.2, 0.21], [0.02, 0.84, 0.02, 0.2]];
    lumps.forEach(([x, y, z, r], k) => {
      const b = new THREE.IcosahedronGeometry(r, 1).scale(1, 0.82, 1);
      const pa = b.getAttribute("position");
      for (let i = 0; i < pa.count; i++) {
        const w = 1 + Math.sin(pa.getX(i) * 31 + k) * Math.cos(pa.getZ(i) * 27 - k) * 0.14;
        pa.setXYZ(i, pa.getX(i) * w, pa.getY(i) * w, pa.getZ(i) * w);
      }
      parts.push(paint(b.translate(x, y, z), k === 5 ? "#ffffff" : "#e2e2e2"));
    });
  } else {
    parts.push(paint(new THREE.CylinderGeometry(0.018, 0.03, 0.85, 5, 1, true).translate(0, 0.42, 0), "#7a6146"));
    parts.push(paint(new THREE.ConeGeometry(0.34, 0.22, 6, 1, true).rotateX(Math.PI).translate(0, 0.9, 0), "#ffffff"));
  }
  const pos: number[] = [];
  const col: number[] = [];
  for (const p of parts) {
    pos.push(...(p.getAttribute("position").array as Float32Array));
    col.push(...(p.getAttribute("color").array as Float32Array));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function proxyMat(kind: 0 | 1 | 2) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNearC = nearU[kind].c;
    sh.uniforms.uNearR = nearU[kind].r;
    sh.uniforms.uTime = timeU;
    sh.uniforms.uWind = windU;
    sh.vertexShader =
      "uniform vec3 uNearC;\nuniform float uNearR;\nuniform float uTime;\nuniform float uWind;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 ipT = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        if (distance(ipT.xz, uNearC.xz) < uNearR) transformed *= 0.0;
        float hT = max(position.y, 0.0);
        transformed.x += sin(uTime * 1.6 + ipT.x * 0.05 + ipT.z * 0.03) * (0.01 + uWind * 0.05) * hT;
        transformed.z += cos(uTime * 1.3 + ipT.z * 0.04) * (0.006 + uWind * 0.03) * hT;`
      );
    // foliage that faces the sky catches more light, the underside stays darker
    sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= 0.75 + 0.25 * vColor.g;");
  };
  m.customProgramCacheKey = () => "sky2-tree-h";
  return m;
}

const CH = 4;
function FarTrees({ list, kind }: { list: Tree[]; kind: 0 | 1 | 2 }) {
  const geo = useMemo(() => proxyGeo(kind), [kind]);
  const mat = useMemo(() => proxyMat(kind), [kind]);
  const chunks = useMemo(() => {
    const out: Tree[][] = Array.from({ length: CH * CH }, () => []);
    const size = (HALF * 2) / CH;
    for (const t of list) {
      if (t.kind !== kind) continue;
      const i = Math.min(CH - 1, Math.max(0, Math.floor((t.x + HALF) / size)));
      const j = Math.min(CH - 1, Math.max(0, Math.floor((t.z + HALF) / size)));
      out[j * CH + i].push(t);
    }
    return out.filter((c) => c.length);
  }, [list, kind]);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  return (
    <>
      {chunks.map((c, i) => (
        <FarChunk key={i} trees={c} geo={geo} mat={mat} kind={kind} />
      ))}
    </>
  );
}

const PALETTE: Record<0 | 1 | 2, string[]> = {
  0: ["#22402a", "#2b4a2c", "#1f3a2a", "#34512f", "#2a4636"],
  1: ["#3f5a2a", "#4a6630", "#55702f", "#5f7434", "#6a7032", "#4d5f2c"],
  2: ["#6f8f3a", "#7f9a40", "#5f8436"],
};
function FarChunk({ trees, geo, mat, kind }: { trees: Tree[]; geo: THREE.BufferGeometry; mat: THREE.Material; kind: 0 | 1 | 2 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const pal = PALETTE[kind];
    trees.forEach((t, i) => {
      const h = H[t.kind] * t.s;
      m.compose(new THREE.Vector3(t.x, t.y - 0.4, t.z), q.setFromAxisAngle(_Y, t.r), new THREE.Vector3(h * (kind === 0 ? 0.9 : kind === 1 ? 1.35 : 1), h, h * (kind === 0 ? 0.9 : kind === 1 ? 1.35 : 1)));
      im.setMatrixAt(i, m);
      im.setColorAt(i, c.set(pal[Math.floor((t.r / 6.29) * pal.length) % pal.length]).multiplyScalar(0.85 + (t.s % 0.3)));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [trees, kind]);
  return <instancedMesh ref={ref} args={[geo, mat, trees.length]} />;
}
const _Y = new THREE.Vector3(0, 1, 0);

/** Real models near the camera, refilled whenever you've moved a little. */
function NearTrees({ list, kind, cap, radius }: { list: Tree[]; kind: 0 | 1 | 2; cap: number; radius: number }) {
  const parts = useRealParts(SF(MODEL[kind]), { height: 1 });
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mine = useMemo(() => list.filter((t) => t.kind === kind), [list, kind]);
  const last = useRef(new THREE.Vector3(1e9, 0, 1e9));
  const { camera } = useThree();
  useEffect(() => {
    for (const p of parts) {
      const m = p.mat as THREE.MeshStandardMaterial;
      if (m.emissiveMap) (m.emissiveMap = null), m.emissive.set(0); // (the oak's leaves carry a baked glow we don't want)
      addWind(p.mat, 0.35);
    }
  }, [parts]);
  useEffect(
    () => () => {
      // let the far stand-ins show everywhere again if the real ones go away
      nearU[kind].r.value = 0;
    },
    [kind]
  );
  useFrame(() => {
    const cp = camera.position;
    if (Math.hypot(cp.x - last.current.x, cp.z - last.current.z) < 40) return;
    last.current.copy(cp);
    const near: [Tree, number][] = [];
    const r2 = radius * radius;
    for (const t of mine) {
      const d = (t.x - cp.x) ** 2 + (t.z - cp.z) ** 2;
      if (d < r2) near.push([t, d]);
    }
    let R = radius;
    if (near.length > cap) {
      near.sort((a, b) => a[1] - b[1]);
      R = Math.sqrt(near[cap][1]) - 0.01;
      near.length = cap;
    }
    // the stand-ins step aside exactly where the real trees appear
    nearU[kind].c.value.set(cp.x, 0, cp.z);
    nearU[kind].r.value = R;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    near.forEach(([t], i) => {
      const h = H[t.kind] * t.s;
      m.compose(new THREE.Vector3(t.x, t.y - 0.3, t.z), q.setFromAxisAngle(_Y, t.r), new THREE.Vector3(h, h, h));
      for (const im of refs.current) im?.setMatrixAt(i, m);
    });
    for (const im of refs.current) {
      if (!im) continue;
      im.count = near.length;
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      {parts.map((p, i) => (
        <instancedMesh key={p.name} ref={(el) => void (refs.current[i] = el)} args={[p.geo, p.mat, cap]} castShadow frustumCulled={false} />
      ))}
    </>
  );
}

export function Forest({ g, mobile }: { g: Grid; mobile: boolean }) {
  const list = useMemo(() => trees(g, mobile ? 31 : 24), [g, mobile]);
  const radius = mobile ? 280 : 520;
  return (
    <>
      <FarTrees list={list} kind={0} />
      <FarTrees list={list} kind={1} />
      <FarTrees list={list} kind={2} />
      <Suspense fallback={null}>
        <NearTrees list={list} kind={0} cap={mobile ? 260 : 900} radius={radius} />
        <NearTrees list={list} kind={1} cap={mobile ? 70 : 280} radius={radius} />
        <NearTrees list={list} kind={2} cap={mobile ? 60 : 160} radius={radius} />
      </Suspense>
    </>
  );
}
