"use client";
/*
 * The railway as you see it: a concrete viaduct on oval piers, ballast, sleepers and steel rails, overhead wires,
 * tunnels with stone portals and lamps, three elevated stations, and two bullet trains running the timetable
 * on the shared clock. You can ride them: window seat, driver's cab or a chase view.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { groundTex } from "@/components/roam/Real";
import { worldNow } from "./net";
import { CARS, CAR_LEN, DECK, PLATFORM, TRACK_OFF, rail, railAt, trackOf, trainAt, type TrainState } from "./rail";
import { S } from "./state";
import { heightAt } from "./world";

type P2 = [number, number];
type Frame = { x: number; y: number; z: number; rx: number; rz: number; s: number };

/** Frames every `every` metres between two distances along the line. */
function frames(from: number, to: number, every = 4): Frame[] {
  const r = rail();
  const out: Frame[] = [];
  const a = Math.max(0, from);
  const b = Math.min(r.len, to);
  const n = Math.max(1, Math.round((b - a) / every));
  const p = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false };
  for (let k = 0; k <= n; k++) {
    const s = a + ((b - a) * k) / n;
    railAt(s, 0, p);
    out.push({ x: p.x, y: p.y, z: p.z, rx: -p.tz, rz: p.tx, s });
  }
  return out;
}

/**
 * Sweep a cross-section along the line. The profile is (offset to the right, height above the rail head), walked
 * clockwise as seen from behind, so faces point outwards. UVs are in metres (u across, v along).
 */
function sweep(fr: Frame[], prof: P2[], closed = false, flat = true): THREE.BufferGeometry {
  const pts = closed ? [...prof, prof[0]] : prof;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let u0 = 0;
  for (let e = 0; e < pts.length - 1; e++) {
    const [ao, ah] = pts[e];
    const [bo, bh] = pts[e + 1];
    const el = Math.hypot(bo - ao, bh - ah);
    const no = -(bh - ah) / (el || 1);
    const nh = (bo - ao) / (el || 1);
    const base = pos.length / 3;
    for (const f of fr) {
      for (const [o, h, u] of [
        [ao, ah, u0],
        [bo, bh, u0 + el],
      ]) {
        pos.push(f.x + f.rx * o, f.y + h, f.z + f.rz * o);
        nor.push(f.rx * no, nh, f.rz * no);
        uv.push(u, f.s);
      }
    }
    for (let i = 0; i < fr.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    u0 += el;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (!flat) g.computeVertexNormals();
  return g;
}
const merge = (gs: THREE.BufferGeometry[]) => {
  let list = gs.filter((g) => g.getAttribute("position").count > 0);
  // all indexed or none, with the same attributes
  if (list.some((g) => !g.index)) list = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of list) for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
  const m = mergeGeometries(list) ?? new THREE.BufferGeometry();
  gs.forEach((g) => g.dispose());
  return m;
};

/* ───────── cross-sections ───────── */
const GIRDER: P2[] = [
  [-5.2, -0.45 - DECK], [-6.4, -1.4], [-6.4, 0.65], [-6.1, 0.65], [-6.1, -0.45], [6.1, -0.45], [6.1, 0.65], [6.4, 0.65], [6.4, -1.4], [5.2, -0.45 - DECK],
];
const ballast = (c: number): P2[] => [[c - 1.95, -0.45], [c - 1.45, -0.21], [c + 1.45, -0.21], [c + 1.95, -0.45]];
const RAIL_P: P2[] = [[-0.075, -0.17], [-0.075, -0.155], [-0.02, -0.135], [-0.02, -0.045], [-0.036, -0.038], [-0.036, 0], [0.036, 0], [0.036, -0.038], [0.02, -0.045], [0.02, -0.135], [0.075, -0.155], [0.075, -0.17]];
const shift = (p: P2[], o: number, h = 0): P2[] => p.map(([a, b]) => [a + o, b + h]);
const wire = (o: number, h: number): P2[] => [[o - 0.02, h - 0.02], [o - 0.02, h + 0.02], [o + 0.02, h + 0.02], [o + 0.02, h - 0.02]];
const PLAT_R: P2[] = [[4.45, -0.45], [4.45, 0.95], [11.2, 0.95], [11.2, -0.45 - DECK], [5.4, -0.45 - DECK]];
const PLAT_L: P2[] = [[-5.4, -0.45 - DECK], [-11.2, -0.45 - DECK], [-11.2, 0.95], [-4.45, 0.95], [-4.45, -0.45]];
const ROOF = (side: 1 | -1): P2[] =>
  side > 0 ? [[3.4, 5.35], [3.4, 5.6], [11.8, 6.0], [11.8, 5.7]] : [[-11.8, 5.7], [-11.8, 6.0], [-3.4, 5.6], [-3.4, 5.35]];
const ARCH = (R: number, base: number): P2[] => {
  const out: P2[] = [];
  for (let k = 0; k <= 18; k++) {
    const a = (k / 18) * Math.PI; // right to left over the top: faces point inwards
    out.push([Math.cos(a) * R, base + Math.sin(a) * R]);
  }
  return out;
};

/** Cast concrete: soft mottling, formwork seams and rain streaks (or square tiles for platforms). */
const texs = new Map<string, THREE.CanvasTexture>();
export function concrete(kind: "cast" | "tiles", repeat: number) {
  const key = kind + repeat;
  const hit = texs.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = kind === "tiles" ? "#c9c5bd" : "#bdb8ae";
  x.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const r = 2 + rnd() * (i < 200 ? 60 : 8);
    const l = Math.round(150 + rnd() * 70);
    x.fillStyle = `rgba(${l},${l - 4},${l - 10},${i < 200 ? 0.08 : 0.18})`;
    x.beginPath();
    x.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2);
    x.fill();
  }
  if (kind === "cast") {
    x.strokeStyle = "rgba(60,58,52,0.25)";
    x.lineWidth = 2;
    for (const p of [0, 256]) {
      x.beginPath();
      x.moveTo(0, p + 1);
      x.lineTo(512, p + 1);
      x.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const sx = rnd() * 512;
      const g = x.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "rgba(70,66,58,0.10)");
      g.addColorStop(1, "rgba(70,66,58,0)");
      x.fillStyle = g;
      x.fillRect(sx, 0, 2 + rnd() * 6, 200 + rnd() * 300);
    }
  } else {
    x.strokeStyle = "rgba(90,86,78,0.5)";
    x.lineWidth = 2;
    for (let p = 0; p <= 512; p += 128) {
      x.beginPath();
      x.moveTo(p, 0);
      x.lineTo(p, 512);
      x.moveTo(0, p);
      x.lineTo(512, p);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(repeat, repeat);
  texs.set(key, t);
  return t;
}

/** Profiled metal roof sheeting: ribs every half metre down the slope, with faint weathering. */
function ribbed() {
  const hit = texs.get("ribbed");
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "#9aa1a8");
  g.addColorStop(0.12, "#f2f4f6");
  g.addColorStop(0.22, "#c9cfd5");
  g.addColorStop(1, "#d9dee3");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 64);
  x.drawImage(c, 0, 0, 128, 64, 0, 64, 128, 64);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) {
    x.fillStyle = `rgba(90,85,75,${0.03 + rnd() * 0.05})`;
    x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 6, 1 + rnd() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.25, 1); // (u across in metres, v along: one 128px tile = 1 m = two ribs)
  t.anisotropy = 8;
  texs.set("ribbed", t);
  return t;
}

/** Seat fabric: deep-blue moquette with a small woven diamond pattern. */
function moquette() {
  const hit = texs.get("moquette");
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#243f73";
  x.fillRect(0, 0, 128, 128);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1800; i++) {
    const l = rnd();
    x.fillStyle = l < 0.5 ? "rgba(15,30,60,0.5)" : "rgba(70,100,160,0.35)";
    x.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), 1, 1);
  }
  x.strokeStyle = "rgba(170,150,95,0.16)";
  x.lineWidth = 1;
  for (let i = -128; i < 256; i += 16) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + 128, 128);
    x.moveTo(i + 128, 0);
    x.lineTo(i, 128);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  texs.set("moquette", t);
  return t;
}

/** A station name board: white letters on deep blue, like the real thing. */
function signTex(text: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const x = c.getContext("2d")!;
  x.fillStyle = "#123a7a";
  x.fillRect(0, 0, 512, 96);
  x.fillStyle = "#ffd23f";
  x.fillRect(0, 84, 512, 12);
  x.fillStyle = "#fff";
  x.font = "600 52px system-ui, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, 256, 44);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Window bands for the trains: panes between pillars; lit from inside at night. */
function windowTex() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e9edf1";
  x.fillRect(0, 0, 1024, 64);
  for (let i = 0; i < 10; i++) {
    const g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "#202a33");
    g.addColorStop(1, "#0c1116");
    x.fillStyle = g;
    x.beginPath();
    x.roundRect(i * 102.4 + 7, 5, 88, 54, 10);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function windowGlow() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 1024, 64);
  x.fillStyle = "#ffe2b0";
  for (let i = 0; i < 10; i++) {
    x.beginPath();
    x.roundRect(i * 102.4 + 9, 8, 84, 48, 8);
    x.fill();
  }
  return new THREE.CanvasTexture(c);
}

/* ───────── the line ───────── */
export function Railway({ lite }: { lite: boolean }) {
  const r = useMemo(() => rail(), []);
  const built = useMemo(() => {
    const all = frames(0, r.len, 4);
    const open: Frame[][] = [];
    // runs of frames outside tunnels (masts and girder parapets look the same everywhere)
    const tun = (s: number) => r.tunnel[Math.min(r.n - 1, Math.round(s / r.step))] === 1;
    let cur: Frame[] = [];
    for (const f of all) {
      if (!tun(f.s)) cur.push(f);
      else if (cur.length) open.push(cur), (cur = []);
    }
    if (cur.length) open.push(cur);

    const girder = sweep(all, GIRDER, true);
    const bal = merge([sweep(all, ballast(TRACK_OFF)), sweep(all, ballast(-TRACK_OFF))]);
    const rails = merge([-1, 1].flatMap((c) => [-1, 1].map((sd) => sweep(all, shift(RAIL_P, c * TRACK_OFF + sd * 0.7175)))));
    const wires = merge([sweep(all, wire(TRACK_OFF, 5.65), true), sweep(all, wire(-TRACK_OFF, 5.65), true), sweep(all, wire(TRACK_OFF, 6.6), true), sweep(all, wire(-TRACK_OFF, 6.6), true)]);
    // tunnel linings
    const linings = merge(r.tunnels.map(([a, b]) => sweep(frames(a * r.step, b * r.step, 3), ARCH(7, -0.45), false, false)));

    // piers, masts and tunnel lamps as instances
    const piers: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const masts: THREE.Matrix4[] = [];
    const arms: THREE.Matrix4[] = [];
    const lamps: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    for (let s = 16; s < r.len - 8; s += 32) {
      const p = railAt(s);
      if (p.tunnel) continue;
      const bottom = p.y - 0.45 - DECK;
      const g = heightAt(p.x, p.z);
      if (bottom - g < 0.6) continue;
      e.set(0, Math.atan2(p.tx, p.tz), 0);
      q.setFromEuler(e);
      piers.push(m.compose(v.set(p.x, g - 2, p.z), q, sc.set(1, bottom - g + 1.4, 1)).clone());
      caps.push(m.compose(v.set(p.x, bottom - 0.55, p.z), q, sc.set(1, 1, 1)).clone());
    }
    for (const run of open)
      for (let k = 0; k < run.length; k += 12) {
        const f = run[k];
        const yaw = Math.atan2(f.rz, -f.rx);
        e.set(0, yaw, 0);
        q.setFromEuler(e);
        for (const side of [-1, 1]) {
          masts.push(m.compose(v.set(f.x + f.rx * 6.25 * side, f.y - 0.45, f.z + f.rz * 6.25 * side), q, sc.set(1, 1, 1)).clone());
          arms.push(m.compose(v.set(f.x + f.rx * 4.2 * side, f.y + 6.75, f.z + f.rz * 4.2 * side), q, sc.set(1, 1, 1)).clone());
        }
      }
    for (const [a, b] of r.tunnels)
      for (let s = a * r.step + 10; s < b * r.step; s += 24) {
        const p = railAt(s);
        e.set(0, Math.atan2(p.tx, p.tz), 0);
        q.setFromEuler(e);
        for (const side of [-1, 1]) lamps.push(m.compose(v.set(p.x - p.tz * 5.4 * side, p.y + 3.7, p.z + p.tx * 5.4 * side), q, sc.set(1, 1, 1)).clone());
      }

    // sleepers: one every 65 cm on both tracks
    const sleepers: THREE.Matrix4[] = [];
    if (!lite)
      for (let s = 0.3; s < r.len; s += 0.65)
        for (const c of [-TRACK_OFF, TRACK_OFF]) {
          const p = railAt(s, c);
          e.set(-Math.atan(p.grade), Math.atan2(p.tx, p.tz), 0, "YXZ");
          q.setFromEuler(e);
          sleepers.push(m.compose(v.set(p.x, p.y - 0.26, p.z), q, sc.set(1, 1, 1)).clone());
        }

    // portals
    const portals: { x: number; y: number; z: number; yaw: number }[] = [];
    for (const [a, b] of r.tunnels)
      for (const [i, out] of [
        [a, -1],
        [b, 1],
      ] as const) {
        const p = railAt(i * r.step);
        portals.push({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(p.tx * out, p.tz * out) });
      }
    return { girder, bal, rails, wires, linings, piers, caps, masts, arms, lamps, sleepers, portals };
  }, [r, lite]);

  const mats = useMemo(() => {
    const conc = concrete("cast", 1 / 6);
    const stone = groundTex("sandstone", "diff", 1 / 4, 1 / 4);
    const stoneN = groundTex("sandstone", "nor", 1 / 4, 1 / 4);
    const grav = groundTex("sand", "diff", 1 / 2, 1 / 2);
    return {
      concrete: new THREE.MeshStandardMaterial({ map: conc, color: "#e4e0d8", roughness: 0.9 }),
      pier: new THREE.MeshStandardMaterial({ map: conc, color: "#d6d2ca", roughness: 0.92 }),
      ballast: new THREE.MeshStandardMaterial({ map: grav, color: "#7d7972", roughness: 1 }),
      steel: new THREE.MeshStandardMaterial({ color: "#8d8f93", metalness: 0.85, roughness: 0.32 }),
      sleeper: new THREE.MeshStandardMaterial({ color: "#9c978d", roughness: 0.95 }),
      wire: new THREE.MeshStandardMaterial({ color: "#3b3a36", metalness: 0.6, roughness: 0.5 }),
      mast: new THREE.MeshStandardMaterial({ color: "#6f757b", metalness: 0.6, roughness: 0.45 }),
      lining: new THREE.MeshStandardMaterial({ map: conc, color: "#a39e95", roughness: 0.95, side: THREE.DoubleSide }),
      lamp: new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: new THREE.Color("#ffd28a"), emissiveIntensity: 3 }),
      stone: new THREE.MeshStandardMaterial({ map: stone, normalMap: stoneN, color: "#cdbfa6", roughness: 0.95 }),
    };
  }, []);
  const geo = useMemo(
    () => ({
      pier: new THREE.CylinderGeometry(1.05, 1.3, 1, 18).translate(0, 0.5, 0).scale(1.35, 1, 1),
      cap: new THREE.BoxGeometry(11.5, 1.1, 2.8),
      mast: new THREE.CylinderGeometry(0.13, 0.18, 7.6, 8).translate(0, 3.8, 0),
      arm: new THREE.BoxGeometry(4.4, 0.16, 0.16),
      lamp: new THREE.BoxGeometry(0.25, 0.35, 1.4),
      sleeper: new THREE.BoxGeometry(2.6, 0.17, 0.26),
    }),
    []
  );
  useEffect(
    () => () => {
      Object.values(built).forEach((x) => (x as THREE.BufferGeometry)?.dispose?.());
      Object.values(geo).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    },
    [built, geo, mats]
  );
  useFrame(() => {
    mats.lamp.emissiveIntensity = 2 + S.night * 2;
  });

  return (
    <group>
      <mesh geometry={built.girder} material={mats.concrete} castShadow receiveShadow />
      <mesh geometry={built.bal} material={mats.ballast} receiveShadow />
      <mesh geometry={built.rails} material={mats.steel} />
      <mesh geometry={built.wires} material={mats.wire} />
      <mesh geometry={built.linings} material={mats.lining} receiveShadow />
      <Inst geo={geo.pier} mat={mats.pier} list={built.piers} shadow />
      <Inst geo={geo.cap} mat={mats.pier} list={built.caps} shadow />
      <Inst geo={geo.mast} mat={mats.mast} list={built.masts} />
      <Inst geo={geo.arm} mat={mats.mast} list={built.arms} />
      <Inst geo={geo.lamp} mat={mats.lamp} list={built.lamps} />
      {built.sleepers.length > 0 && <Inst geo={geo.sleeper} mat={mats.sleeper} list={built.sleepers} />}
      {built.portals.map((p, i) => (
        <Portal key={i} {...p} mat={mats.stone} />
      ))}
      {r.stations.map((st) => (
        <Station key={st.name} name={st.name} s={st.s} />
      ))}
      <Trains lite={lite} />
    </group>
  );
}

function Inst({ geo, mat, list, shadow }: { geo: THREE.BufferGeometry; mat: THREE.Material; list: THREE.Matrix4[]; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    list.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} castShadow={shadow} receiveShadow />;
}

/** A tunnel mouth: stone headwall with an arch-shaped opening and wing walls into the hillside. */
function Portal({ x, y, z, yaw, mat }: { x: number; y: number; z: number; yaw: number; mat: THREE.Material }) {
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      <mesh material={mat} position={[-8.6, 4, 0]} castShadow>
        <boxGeometry args={[3.2, 13, 3]} />
      </mesh>
      <mesh material={mat} position={[8.6, 4, 0]} castShadow>
        <boxGeometry args={[3.2, 13, 3]} />
      </mesh>
      <mesh material={mat} position={[0, 10.2, 0]} castShadow>
        <boxGeometry args={[20.4, 7, 3]} />
      </mesh>
      <mesh material={mat} position={[0, 14.5, -2]}>
        <boxGeometry args={[26, 6, 2]} />
      </mesh>
      <mesh material={mat} position={[-13, 3, -3]} rotation={[0, 0.5, 0]}>
        <boxGeometry args={[9, 11, 1.6]} />
      </mesh>
      <mesh material={mat} position={[13, 3, -3]} rotation={[0, -0.5, 0]}>
        <boxGeometry args={[9, 11, 1.6]} />
      </mesh>
    </group>
  );
}

/* ───────── stations ───────── */
function Station({ name, s }: { name: string; s: number }) {
  const parts = useMemo(() => {
    const fr = frames(s - PLATFORM / 2, s + PLATFORM / 2, 3);
    const plat = merge([sweep(fr, PLAT_R, true), sweep(fr, PLAT_L, true)]);
    const edge = merge([
      sweep(fr, [
        [4.5, 0.952],
        [5.0, 0.952],
      ]),
      sweep(fr, [
        [-5.0, 0.952],
        [-4.5, 0.952],
      ]),
    ]);
    const roof = merge([sweep(fr, ROOF(1), true), sweep(fr, ROOF(-1), true)]);
    const glow = merge([
      sweep(fr, [
        [8.8, 5.4],
        [6.0, 5.3],
      ]),
      sweep(fr, [
        [-6.0, 5.3],
        [-8.8, 5.4],
      ]),
    ]);
    const cols: { p: [number, number, number]; yaw: number }[] = [];
    const signs: { p: [number, number, number]; yaw: number }[] = [];
    for (let k = -PLATFORM / 2 + 6; k <= PLATFORM / 2 - 6; k += 14) {
      const p = railAt(s + k);
      const yaw = Math.atan2(p.tx, p.tz);
      for (const sd of [-1, 1]) cols.push({ p: [p.x - p.tz * 10.3 * sd, p.y + 3.4, p.z + p.tx * 10.3 * sd], yaw });
    }
    for (const k of [-45, 0, 45]) {
      const p = railAt(s + k);
      const yaw = Math.atan2(p.tx, p.tz);
      for (const sd of [-1, 1]) signs.push({ p: [p.x - p.tz * 7.6 * sd, p.y + 4.3, p.z + p.tx * 7.6 * sd], yaw: yaw + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) });
    }
    const c0 = railAt(s);
    const c = { ...c0, x: c0.x - c0.tz * 30, z: c0.z + c0.tx * 30 }; // the ticket hall stands beside the viaduct
    const g = heightAt(c.x, c.z);
    const tower = railAt(s + PLATFORM / 2 - 8);
    return { plat, edge, roof, glow, cols, signs, hall: { x: c.x, z: c.z, g, y: c.y, yaw: Math.atan2(c.tx, c.tz) }, tower: { x: tower.x - tower.tz * 14.5, z: tower.z + tower.tx * 14.5, y: tower.y, yaw: Math.atan2(tower.tx, tower.tz), g: heightAt(tower.x - tower.tz * 14.5, tower.z + tower.tx * 14.5) } };
  }, [s]);
  const mats = useMemo(() => {
    return {
      plat: new THREE.MeshStandardMaterial({ map: concrete("tiles", 1 / 2.4), color: "#f0ece4", roughness: 0.8 }),
      edge: new THREE.MeshStandardMaterial({ color: "#f2c318", roughness: 0.7 }),
      roof: new THREE.MeshStandardMaterial({ map: ribbed(), color: "#eef1f4", metalness: 0.55, roughness: 0.38, side: THREE.DoubleSide }),
      glow: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff3dc"), emissiveIntensity: 1.5, side: THREE.DoubleSide }),
      col: new THREE.MeshStandardMaterial({ color: "#eef1f4", metalness: 0.4, roughness: 0.4 }),
      glass: new THREE.MeshStandardMaterial({ color: "#5c7790", metalness: 0.8, roughness: 0.08, emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0 }),
      sign: new THREE.MeshStandardMaterial({ map: signTex(name), emissive: new THREE.Color("#ffffff"), emissiveMap: null, emissiveIntensity: 0, roughness: 0.5, side: THREE.DoubleSide }),
    };
  }, [name]);
  useFrame(() => {
    mats.glow.emissiveIntensity = 0.6 + S.night * 2.4;
    mats.glass.emissiveIntensity = S.night * 0.9;
    mats.sign.emissiveIntensity = S.night * 0.35;
    mats.sign.emissiveMap = mats.sign.map;
  });
  useEffect(() => () => void ([parts.plat, parts.edge, parts.roof, parts.glow].forEach((g) => g.dispose()), Object.values(mats).forEach((m) => m.dispose())), [parts, mats]);
  const hallH = 8;
  const towerH = parts.tower.y + 6 - parts.tower.g;
  return (
    <group>
      <mesh geometry={parts.plat} material={mats.plat} castShadow receiveShadow />
      <mesh geometry={parts.edge} material={mats.edge} />
      <mesh geometry={parts.roof} material={mats.roof} castShadow />
      <mesh geometry={parts.glow} material={mats.glow} />
      {parts.cols.map((c, i) => (
        <mesh key={i} position={c.p} material={mats.col}>
          <cylinderGeometry args={[0.16, 0.2, 4.9, 10]} />
        </mesh>
      ))}
      {parts.signs.map((c, i) => (
        <mesh key={i} position={c.p} rotation={[0, c.yaw, 0]} material={mats.sign}>
          <planeGeometry args={[5.2, 0.98]} />
        </mesh>
      ))}
      {/* the ticket hall at street level and the lift and stairs tower */}
      <group position={[parts.hall.x, parts.hall.g, parts.hall.z]} rotation={[0, parts.hall.yaw, 0]}>
        <mesh position={[0, hallH / 2 - 1, 0]} material={mats.glass} castShadow receiveShadow>
          <boxGeometry args={[19, hallH + 2, 56]} />
        </mesh>
        <mesh position={[0, hallH + 1.25, 0]} material={mats.roof}>
          <boxGeometry args={[21, 0.5, 58]} />
        </mesh>
        <mesh position={[10.6, hallH - 1.6, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.sign}>
          <planeGeometry args={[14, 2.6]} />
        </mesh>
        <mesh position={[-10.6, hallH - 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.sign}>
          <planeGeometry args={[14, 2.6]} />
        </mesh>
      </group>
      <group position={[parts.tower.x, parts.tower.g, parts.tower.z]} rotation={[0, parts.tower.yaw, 0]}>
        <mesh position={[0, towerH / 2 - 1, 0]} material={mats.glass} castShadow>
          <boxGeometry args={[6, towerH + 2, 8]} />
        </mesh>
        <mesh position={[-2.2, parts.tower.y - parts.tower.g + 0.4, 0]} material={mats.plat}>
          <boxGeometry args={[4, 0.4, 4]} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────── the trains ───────── */
const BODY_L = 21.4;
const PITCH_L = CAR_LEN + 0.9; // car + gangway
type CarGeo = { paint: THREE.BufferGeometry; dark: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; band: THREE.BufferGeometry; stripe: THREE.BufferGeometry; inside: THREE.BufferGeometry; floor: THREE.BufferGeometry; seats: THREE.BufferGeometry; cover: THREE.BufferGeometry; frame: THREE.BufferGeometry; trim: THREE.BufferGeometry; lamp: THREE.BufferGeometry; head: THREE.BufferGeometry | null; red: THREE.BufferGeometry | null };

function bodyShape() {
  const s = new THREE.Shape();
  const w = 1.55;
  const b = 0.95;
  const t = 4.25;
  s.moveTo(-w + 0.25, b);
  s.lineTo(w - 0.25, b);
  s.quadraticCurveTo(w, b, w, b + 0.25);
  s.lineTo(w, t - 0.6);
  s.quadraticCurveTo(w, t, w - 0.6, t);
  s.lineTo(-w + 0.6, t);
  s.quadraticCurveTo(-w, t, -w, t - 0.6);
  s.lineTo(-w, b + 0.25);
  s.quadraticCurveTo(-w, b, -w + 0.25, b);
  return s;
}

function carGeo(cab: boolean): CarGeo {
  const L = BODY_L;
  const paint: THREE.BufferGeometry[] = [new THREE.ExtrudeGeometry(bodyShape(), { depth: L, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -L / 2)];
  const dark: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const band: THREE.BufferGeometry[] = [];
  const stripe: THREE.BufferGeometry[] = [];
  const lamp: THREE.BufferGeometry[] = [];
  const head: THREE.BufferGeometry[] = [];
  const red: THREE.BufferGeometry[] = [];
  const nf = cab ? 8.6 : L / 2 - 0.9; // windows stop before the nose
  // side window bands (front faces outward only: from inside you look straight through)
  for (const sd of [-1, 1]) {
    const g = new THREE.PlaneGeometry(nf + L / 2 - 0.9, 0.95).rotateY((sd * Math.PI) / 2).translate(sd * 1.556, 2.55, (nf - (L / 2 - 0.9)) / 2);
    band.push(g);
    stripe.push(new THREE.PlaneGeometry(L - 0.1, 0.2).rotateY((sd * Math.PI) / 2).translate(sd * 1.557, 1.72, 0));
    stripe.push(new THREE.PlaneGeometry(L - 0.1, 0.06).rotateY((sd * Math.PI) / 2).translate(sd * 1.557, 1.95, 0));
    // doors: darker panels with a seam
    for (const dz of [-L / 2 + 2.2, L / 2 - 3.2]) dark.push(new THREE.PlaneGeometry(1.3, 2.1).rotateY((sd * Math.PI) / 2).translate(sd * 1.558, 2.0, dz));
  }
  // underframe, skirts, bogies and wheels
  dark.push(new THREE.BoxGeometry(2.95, 0.5, L - 2).translate(0, 0.72, 0));
  for (const bz of [-7.5, 7.5]) {
    dark.push(new THREE.BoxGeometry(2.3, 0.42, 3.1).translate(0, 0.55, bz));
    for (const wz of [-1.2, 1.2]) for (const wx of [-0.72, 0.72]) dark.push(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 14).rotateZ(Math.PI / 2).translate(wx, 0.43, bz + wz));
  }
  // roof gear: air-con pods, and a pantograph on the middle cars
  for (const rz of [-5.5, 5.5]) dark.push(new THREE.BoxGeometry(1.5, 0.32, 2.6).translate(0, 4.38, rz));
  if (!cab) {
    dark.push(new THREE.BoxGeometry(1.8, 0.12, 0.12).translate(0, 5.6, 2));
    dark.push(new THREE.BoxGeometry(0.08, 1.4, 0.08).rotateX(0.55).translate(0, 4.95, 1.6));
    dark.push(new THREE.BoxGeometry(0.08, 1.4, 0.08).rotateX(-0.55).translate(0, 4.95, 2.4));
  }
  // gangway bellows at the coupled ends
  if (!cab) dark.push(new THREE.BoxGeometry(2.4, 2.9, 0.9).translate(0, 2.55, L / 2 + 0.45));
  dark.push(new THREE.BoxGeometry(2.4, 2.9, 0.9).translate(0, 2.55, -L / 2 - 0.45));
  if (cab) {
    // the long bullet nose, its windscreen and lights
    paint.push(new THREE.SphereGeometry(1, 36, 22, 0, Math.PI, 0, Math.PI).scale(1.55, 1.65, 5.2).translate(0, 2.6, L / 2));
    glass.push(new THREE.SphereGeometry(1.006, 28, 10, Math.PI / 2 - 0.72, 1.44, 0.4, 0.52).scale(1.55, 1.65, 5.2).translate(0, 2.6, L / 2));
    for (const x of [-0.82, 0.82]) {
      head.push(new THREE.SphereGeometry(0.16, 12, 8).scale(1.4, 0.7, 0.6).translate(x, 1.72, L / 2 + 3.5));
      red.push(new THREE.SphereGeometry(0.1, 10, 6).scale(1.4, 0.7, 0.6).translate(x * 1.18, 1.55, L / 2 + 2.38));
    }
    stripe.push(new THREE.SphereGeometry(1.004, 30, 4, 0, Math.PI, 2.1, 0.08).scale(1.55, 1.65, 5.2).translate(0, 2.6, L / 2));
  }
  // the inside: floor, ceiling, walls below and above the windows, ends; rows of two-and-two seats
  const inside: THREE.BufferGeometry[] = [];
  const iL = L - 0.4;
  const floor = new THREE.PlaneGeometry(2.96, iL).rotateX(-Math.PI / 2).translate(0, 1.08, 0);
  inside.push(new THREE.PlaneGeometry(2.7, iL).rotateX(Math.PI / 2).translate(0, 3.95, 0));
  for (const sd of [-1, 1]) {
    inside.push(new THREE.PlaneGeometry(iL, 1.0).rotateY((-sd * Math.PI) / 2).translate(sd * 1.48, 1.58, 0));
    inside.push(new THREE.PlaneGeometry(iL, 0.92).rotateY((-sd * Math.PI) / 2).translate(sd * 1.48, 3.49, 0));
    inside.push(new THREE.PlaneGeometry(2.96, 2.9).rotateY(sd > 0 ? Math.PI : 0).translate(0, 2.5, (sd * iL) / 2));
  }
  // window frames seen from inside: pillars, a sill you could rest an elbow on, and a header (the glass outside is one sheet)
  const trim: THREE.BufferGeometry[] = [];
  const wz0 = -(L / 2 - 0.9);
  const wL = nf + L / 2 - 0.9;
  for (let z = wz0; z <= nf + 0.01; z += wL / 12)
    for (const sd of [-1, 1]) trim.push(new RoundedBoxGeometry(0.08, 1.0, 0.16, 1, 0.03).translate(sd * 1.49, 2.56, z));
  for (const sd of [-1, 1]) {
    trim.push(new RoundedBoxGeometry(0.16, 0.05, wL, 1, 0.02).translate(sd * 1.42, 2.07, wz0 + wL / 2));
    trim.push(new THREE.BoxGeometry(0.07, 0.06, wL).translate(sd * 1.47, 3.05, wz0 + wL / 2));
  }
  // upholstered two-and-two seats on steel pedestals, white headrest covers, aisle armrests and grab handles
  const seats: THREE.BufferGeometry[] = [];
  const cover: THREE.BufferGeometry[] = [];
  const frame: THREE.BufferGeometry[] = [];
  for (let z = -iL / 2 + 1.6; z < (cab ? nf : iL / 2) - 1.2; z += 1.02)
    for (const x of [-1.15, -0.67, 0.67, 1.15]) {
      seats.push(new RoundedBoxGeometry(0.46, 0.15, 0.5, 2, 0.05).translate(x, 1.52, z));
      seats.push(new RoundedBoxGeometry(0.46, 0.76, 0.13, 2, 0.055).translate(0, 0.38, 0).rotateX(-0.14).translate(x, 1.55, z - 0.25));
      cover.push(new RoundedBoxGeometry(0.4, 0.2, 0.02, 1, 0.008).translate(0, 0.62, 0.075).rotateX(-0.14).translate(x, 1.55, z - 0.25));
      frame.push(new THREE.BoxGeometry(0.42, 0.06, 0.42).translate(x, 1.42, z));
      const aisle = Math.abs(x) < 1;
      if (aisle) {
        const ax = x + Math.sign(x) * -0.25;
        frame.push(new RoundedBoxGeometry(0.06, 0.06, 0.42, 1, 0.025).translate(ax, 1.78, z - 0.02));
        frame.push(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6).rotateZ(Math.PI / 2).translate(x - Math.sign(x) * 0.1, 2.35, z - 0.3));
      }
    }
  // a pedestal under each pair, and the luggage racks over the windows
  for (let z = -iL / 2 + 1.6; z < (cab ? nf : iL / 2) - 1.2; z += 1.02)
    for (const x of [-0.91, 0.91]) frame.push(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 8).translate(x, 1.24, z));
  for (const sd of [-1, 1]) {
    frame.push(new THREE.BoxGeometry(0.42, 0.025, iL - 1).translate(sd * 1.26, 3.28, 0));
    frame.push(new THREE.CylinderGeometry(0.018, 0.018, iL - 1, 6).rotateX(Math.PI / 2).translate(sd * 1.06, 3.3, 0));
  }
  lamp.push(new THREE.PlaneGeometry(0.5, iL - 1).rotateX(Math.PI / 2).translate(0, 3.93, 0));
  return { paint: merge(paint), dark: merge(dark), glass: cab ? merge(glass) : null, band: merge(band), stripe: merge(stripe), inside: metreUVs(merge(inside)), floor, seats: merge(seats), cover: merge(cover), frame: merge(frame), trim: merge(trim), lamp: merge(lamp), head: cab ? merge(head) : null, red: cab ? merge(red) : null };
}

/** Box-projected UVs in metres, so the wall panels keep their size on every surface. */
function metreUVs(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.set([p.getX(i), p.getZ(i)], i * 2);
    else if (ax >= az) uv.set([p.getZ(i), p.getY(i)], i * 2);
    else uv.set([p.getX(i), p.getY(i)], i * 2);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Where a car of train k sits right now (also used to put riders in their seats). */
export function carPose(st: TrainState, k: number, car: number, out: THREE.Object3D) {
  const off = trackOf(k);
  const sc = st.s + (1.5 - car) * PITCH_L * st.dir;
  const a = railAt(sc + 7.5 * st.dir, off, _ra);
  const ax = a.x, ay = a.y, az = a.z;
  const b = railAt(sc - 7.5 * st.dir, off, _rb);
  const dx = ax - b.x;
  const dy = ay - b.y;
  const dz = az - b.z;
  out.position.set((ax + b.x) / 2, (ay + b.y) / 2, (az + b.z) / 2);
  out.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, "YXZ");
  return out;
}
const _ra = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false };
const _rb = { x: 0, y: 0, z: 0, tx: 0, tz: 1, grade: 0, tunnel: false };

export const TRAINS = 2;
export const trainState: TrainState[] = [0, 1].map(() => ({ s: 0, v: 0, dir: 1, station: -1, next: 0, eta: 0 }));
export const trainCars: THREE.Group[][] = [[], []];

function Trains({ lite }: { lite: boolean }) {
  const { camera } = useThree();
  const geo = useMemo(() => ({ cab: carGeo(true), mid: carGeo(false) }), []);
  const mats = useMemo(() => {
    const wt = windowTex();
    const wg = windowGlow();
    return {
      paint: new THREE.MeshPhysicalMaterial({ color: "#f3f5f7", metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2a2e33", metalness: 0.5, roughness: 0.55 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#0e141a", metalness: 0.2, roughness: 0.04, clearcoat: 1 }),
      band: new THREE.MeshStandardMaterial({ map: wt, emissiveMap: wg, emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0, metalness: 0.4, roughness: 0.12 }),
      stripe: new THREE.MeshStandardMaterial({ color: "#e0306a", roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }),
      inside: new THREE.MeshStandardMaterial({ map: concrete("tiles", 0.2), color: "#f4f1ea", roughness: 0.55, side: THREE.FrontSide }),
      trim: new THREE.MeshStandardMaterial({ color: "#3b3f45", roughness: 0.6, metalness: 0.2 }),
      seats: new THREE.MeshStandardMaterial({ map: moquette(), roughness: 0.95 }),
      cover: new THREE.MeshStandardMaterial({ color: "#f1eee6", roughness: 0.9 }),
      frame: new THREE.MeshStandardMaterial({ color: "#8d9298", metalness: 0.8, roughness: 0.35 }),
      floor: new THREE.MeshStandardMaterial({ map: concrete("cast", 0.5), color: "#6d6a66", roughness: 0.7 }),
      lamp: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff6e6"), emissiveIntensity: 2.5 }),
      red: new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: new THREE.Color("#ff1a1a"), emissiveIntensity: 2 }),
    };
  }, []);
  useEffect(
    () => () => {
      Object.values(geo).forEach((c) => Object.values(c).forEach((g) => g?.dispose()));
      Object.values(mats).forEach((m) => m.dispose());
    },
    [geo, mats]
  );
  const groups = useRef<(THREE.Group | null)[][]>([[], []]);
  const insides = useRef<(THREE.Group | null)[][]>([[], []]);
  useFrame(() => {
    const now = worldNow();
    mats.band.emissiveIntensity = 0.25 + S.night * 1.1;
    mats.lamp.emissiveIntensity = 2 + S.night * 3;
    for (let k = 0; k < TRAINS; k++) {
      const st = trainAt(k, now, trainState[k]);
      for (let c = 0; c < CARS; c++) {
        const g = groups.current[k][c];
        if (!g) continue;
        carPose(st, k, c, g); // (car 0 always leads; the last car's nose faces back)
        trainCars[k][c] = g;
        const near = camera.position.distanceToSquared(g.position) < 60 * 60;
        const ins = insides.current[k][c];
        if (ins) ins.visible = near;
        g.visible = camera.position.distanceToSquared(g.position) < (lite ? 3500 : 7000) ** 2;
      }
    }
  });
  return (
    <>
      {[0, 1].map((k) =>
        Array.from({ length: CARS }, (_, c) => {
          const cab = c === 0 || c === CARS - 1;
          const G = cab ? geo.cab : geo.mid;
          return (
            <group key={`${k}-${c}`} ref={(el) => void (groups.current[k][c] = el)}>
              <group rotation={[0, c === CARS - 1 ? Math.PI : 0, 0]}>
                <mesh geometry={G.paint} material={mats.paint} castShadow />
                <mesh geometry={G.dark} material={mats.dark} />
                {G.glass && <mesh geometry={G.glass} material={mats.glass} />}
                <mesh geometry={G.band} material={mats.band} />
                <mesh geometry={G.stripe} material={mats.stripe} />
                <mesh geometry={G.lamp} material={mats.lamp} />
                {c === 0 && G.head && <mesh geometry={G.head} material={mats.lamp} />}
                {c === CARS - 1 && G.red && <mesh geometry={G.red} material={mats.red} />}
                <group ref={(el) => void (insides.current[k][c] = el)}>
                  <mesh geometry={G.inside} material={mats.inside} />
                  <mesh geometry={G.floor} material={mats.floor} />
                  <mesh geometry={G.seats} material={mats.seats} />
                  <mesh geometry={G.cover} material={mats.cover} />
                  <mesh geometry={G.frame} material={mats.frame} />
                  <mesh geometry={G.trim} material={mats.trim} />
                </group>
              </group>
            </group>
          );
        })
      )}
    </>
  );
}
