"use client";
/*
 * Sky Island Zoo: a round park with a gate, a ring promenade around a big savanna (elephants, giraffes, zebras,
 * antelope, rhinos) and eight enclosures (lions, tigers, gorillas, hippos, dinosaurs, crocodiles, polar bears
 * and penguins). The animals are real animated models (Sketchfab, CC BY). Each one wanders on a schedule worked
 * out from the shared server clock, so you and your partner see the same giraffe walk to the same tree.
 */
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { SF, groundTex } from "@/components/roam/Real";
import { ModelInstances } from "./Flora";
import { concrete } from "./Rail";
import { worldNow } from "./net";
import { S } from "./state";
import { ZOO } from "./world";

const Y = ZOO.h;
const Zm = (n: string) => `/models/zoo/${n}.glb`;
const Sf = (n: string) => `/models/sf/${n}.glb`;

/* ───────── layout ───────── */
type Kind = "lion" | "tiger" | "gorilla" | "hippo" | "dino" | "croc" | "polar" | "penguin";
type Pen = { kind: Kind; name: string; latin: string; x: number; z: number; r: number; deg: number; tall: boolean; ground: "sand" | "grass" | "dirt" | "snow"; pond?: { dx: number; dz: number; r: number; water: string } };
const RING = 225;
const SAVANNA = 185;
const at = (deg: number, rad: number) => ({ x: ZOO.x + Math.sin((deg * Math.PI) / 180) * rad, z: ZOO.z - Math.cos((deg * Math.PI) / 180) * rad });
const PEN_DEFS: [Kind, string, string, number, boolean, Pen["ground"], Pen["pond"]?][] = [
  ["lion", "Lions", "Panthera leo", 60, true, "sand"],
  ["tiger", "Tigers", "Panthera tigris", 60, true, "grass"],
  ["gorilla", "Gorillas", "Gorilla gorilla", 60, true, "grass"],
  ["hippo", "Hippos", "Hippopotamus amphibius", 60, false, "dirt", { dx: 0, dz: 0, r: 27, water: "#3c5a44" }],
  ["dino", "Dino Park", "Late Cretaceous", 78, true, "dirt"],
  ["croc", "Crocodiles", "Crocodylus niloticus", 60, true, "sand", { dx: 8, dz: 0, r: 24, water: "#3f5c45" }],
  ["polar", "Polar Bears", "Ursus maritimus", 60, true, "snow", { dx: -14, dz: 10, r: 21, water: "#2a78a8" }],
  ["penguin", "Penguins", "Spheniscus demersus", 60, false, "snow", { dx: 10, dz: -8, r: 18, water: "#2f86b8" }],
];
export const PENS: Pen[] = PEN_DEFS.map(([kind, name, latin, r, tall, ground, pond], k) => {
  const deg = 35 + k * 41.4;
  const c = at(deg, RING + 20 + r);
  return { kind, name, latin, r, tall, ground, pond, ...c, deg };
});
const GATE = at(0, ZOO.r - 15);
export const ZOO_PARKING = { x: ZOO.x - 70, z: ZOO.z - ZOO.r + 30, yaw: Math.PI };

/** How much grass grows at a spot in the zoo, 0..1 (none on the paths, plaza, car park, pools or bare enclosures); -1 outside it. */
export function zooLawn(x: number, z: number) {
  const rx = x - ZOO.x;
  const rz = z - ZOO.z;
  const d = Math.hypot(rx, rz);
  if (d > ZOO.r + 12) return -1;
  if (d < SAVANNA) return Math.hypot(x - (ZOO.x + 40), z - (ZOO.z + 30)) < 20 ? 0 : 0.85; // long dry grass, not in the waterhole
  if (d < SAVANNA + 2.5 || Math.abs(d - RING) < 5.5) return 0; // the fence line and the promenade
  if (Math.abs(x - GATE.x) < 6.5 && z < ZOO.z - RING + 4 && z > GATE.z - 40) return 0; // the entrance path
  if (Math.hypot(x - GATE.x, z - (GATE.z - 10)) < 26) return 0; // the plaza
  if (Math.abs(x - ZOO_PARKING.x) < 29 && Math.abs(z - ZOO_PARKING.z) < 19) return 0; // the car park
  for (const p of PENS) {
    const pd = Math.hypot(x - p.x, z - p.z);
    if (pd < p.r + 1.5) {
      if (p.ground !== "grass" || pd > p.r - 1.5) return 0;
      if (p.pond && Math.hypot(x - p.x - p.pond.dx, z - p.z - p.pond.dz) < p.pond.r + 2) return 0;
      return 0.9;
    }
    // the short path out to its viewing point
    const ux = Math.sin((p.deg * Math.PI) / 180);
    const uz = -Math.cos((p.deg * Math.PI) / 180);
    const along = rx * ux + rz * uz;
    if (along > RING && along < RING + 22 && Math.abs(rx * uz - rz * ux) < 4.5) return 0;
  }
  return 0.9;
}

/** Where a car can't go in the zoo: the savanna and the enclosures (the promenade and parking are open). */
export function zooBlocked(x: number, z: number) {
  const d = Math.hypot(x - ZOO.x, z - ZOO.z);
  if (d > ZOO.r + 30) return false;
  if (d < SAVANNA + 1.5) return true;
  for (const p of PENS) if (Math.hypot(x - p.x, z - p.z) < p.r + 1.5) return true;
  return false;
}

/* ───────── deterministic wandering on the shared clock ───────── */
function h32(a: number, b: number) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
type Home = { x: number; z: number; R: number };
function spot(seed: number, k: number, h: Home) {
  const a = h32(seed, k * 2) * Math.PI * 2;
  const r = Math.sqrt(h32(seed, k * 2 + 1)) * h.R;
  return [h.x + Math.cos(a) * r, h.z + Math.sin(a) * r] as const;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where animal `seed` is at time t (s): idles, turns, then walks to its next spot, once per slot of L seconds. */
function wander(seed: number, h: Home, t: number, speed: number, L: number, out: { x: number; z: number; yaw: number; moving: boolean; idle: number }) {
  const tt = t + h32(seed, 999) * L;
  const k = Math.floor(tt / L);
  const tau = tt - k * L;
  const [ax, az] = spot(seed, k, h);
  const [bx, bz] = spot(seed, k + 1, h);
  const [px, pz] = spot(seed, k - 1, h);
  const D = Math.hypot(bx - ax, bz - az);
  const walk = Math.min(L - 4, D / speed);
  const turn = 1.6;
  const idleT = L - walk - turn;
  const prevYaw = Math.atan2(ax - px, az - pz);
  const nextYaw = Math.atan2(bx - ax, bz - az);
  out.idle = Math.floor(h32(seed, k * 7 + 3) * 3);
  if (tau < idleT) {
    out.x = ax;
    out.z = az;
    out.yaw = prevYaw;
    out.moving = false;
  } else if (tau < idleT + turn) {
    const u = (tau - idleT) / turn;
    out.x = ax;
    out.z = az;
    out.yaw = prevYaw + wrap(nextYaw - prevYaw) * u * u * (3 - 2 * u);
    out.moving = u > 0.35;
  } else {
    const u = Math.min(1, (tau - idleT - turn) / walk);
    out.x = ax + (bx - ax) * u;
    out.z = az + (bz - az) * u;
    out.yaw = nextYaw;
    out.moving = u < 1;
  }
  return out;
}

/* ───────── the species ───────── */
type Spec = { url: string; height?: number; length?: number; yaw: number; idle: string[]; walk: string; walkTs?: number; speed: number; slot: number; sink?: number };
const SPECIES: Record<string, Spec> = {
  elephant: { url: Zm("elephant"), height: 3.3, yaw: 0, idle: ["Stand_00", "Stand_01", "Stand_02"], walk: "Loco_WalkSlow", speed: 1.25, slot: 55 },
  giraffe: { url: Zm("giraffe"), height: 5.2, yaw: Math.PI, idle: ["idle_02"], walk: "walk", speed: 1.9, slot: 45 },
  zebra: { url: Zm("zebra"), height: 1.95, yaw: 0, idle: ["Take 001_2", "Take 001", "Take 001_2"], walk: "Take 001_3", speed: 1.5, slot: 40 },
  antelope: { url: Zm("antelope"), height: 1.55, yaw: 0, idle: ["Take 001", "Take 001_3", "Take 001_3"], walk: "Take 001_1", speed: 1.45, slot: 36 },
  rhino: { url: Zm("rhino"), height: 1.85, yaw: 0, idle: ["Idle", "Eating", "Idle"], walk: "Walk", speed: 1.2, slot: 50 },
  lion: { url: Zm("lion"), length: 2.9, yaw: Math.PI, idle: ["Idle", "Eating", "Idle"], walk: "Walk", speed: 1.35, slot: 42 },
  tiger: { url: Zm("tiger"), length: 3.0, yaw: 0, idle: ["Idle", "Eating", "Idle"], walk: "Walk", speed: 1.35, slot: 40 },
  gorilla: { url: Zm("gorilla"), height: 1.55, yaw: 0.74, idle: ["gorillaidle"], walk: "gorillarun", walkTs: 0.5, speed: 1.0, slot: 45 },
  hippo: { url: Zm("hippo"), length: 4.0, yaw: -Math.PI / 2, idle: ["|Idle|", "|Idle2|", "|Yawn|"], walk: "|Walk|", speed: 0.7, slot: 60, sink: 1.0 },
  croc: { url: Zm("croc"), length: 4.2, yaw: 2.55, idle: ["crocodileidle"], walk: "crocodilerun", walkTs: 0.35, speed: 0.55, slot: 70, sink: 0.35 },
  polar: { url: Zm("polarbear"), length: 2.5, yaw: -1.0, idle: ["idleSmell"], walk: "polarbearrun", walkTs: 0.45, speed: 1.1, slot: 45, sink: 0.8 },
  penguin: { url: Zm("penguin"), height: 0.7, yaw: 0, idle: ["Idle", "Preen", "Bray"], walk: "Walk", speed: 0.32, slot: 30, sink: 0.25 },
  rex: { url: Sf("trex"), length: 12, yaw: Math.PI, idle: ["idle"], walk: "run", walkTs: 0.55, speed: 2.4, slot: 50 },
  brachio: { url: Sf("brachio"), height: 13, yaw: Math.PI, idle: ["Animation"], walk: "Animation", walkTs: 0.8, speed: 1.1, slot: 70 },
  trike: { url: Sf("trike"), length: 8, yaw: Math.PI / 2, idle: ["Idle"], walk: "Walk", speed: 1.5, slot: 50 },
  raptor: { url: Sf("raptor"), length: 4, yaw: Math.PI, idle: ["Idle_01"], walk: "Jog", walkTs: 0.7, speed: 2.6, slot: 35 },
};
type Beast = { seed: number; home: Home; pond?: { x: number; z: number; r: number } };

function herds(mobile: boolean): Record<string, Beast[]> {
  const out: Record<string, Beast[]> = {};
  let seed = 1;
  const add = (sp: string, n: number, home: Home, pond?: Beast["pond"]) => {
    const list = (out[sp] ??= []);
    for (let i = 0; i < (mobile ? Math.ceil(n / 2) : n); i++) list.push({ seed: seed++ * 7919, home, pond });
  };
  const sv = (dx: number, dz: number, R: number): Home => ({ x: ZOO.x + dx, z: ZOO.z + dz, R });
  add("elephant", 3, sv(-60, 25, 45));
  add("giraffe", 4, sv(65, -45, 45));
  add("zebra", 6, sv(50, 65, 42));
  add("antelope", 6, sv(-45, -75, 40));
  add("rhino", 2, sv(-95, 90, 30));
  for (const p of PENS) {
    const pond = p.pond ? { x: p.x + p.pond.dx, z: p.z + p.pond.dz, r: p.pond.r } : undefined;
    const home = (R: number): Home => ({ x: p.x, z: p.z, R });
    if (p.kind === "lion") add("lion", 3, home(38));
    if (p.kind === "tiger") add("tiger", 2, home(38));
    if (p.kind === "gorilla") add("gorilla", 3, home(36));
    if (p.kind === "hippo") add("hippo", 2, { x: pond!.x, z: pond!.z, R: 14 }, pond);
    if (p.kind === "croc") add("croc", 3, home(34), pond);
    if (p.kind === "polar") add("polar", 2, home(36), pond);
    if (p.kind === "penguin") add("penguin", 8, home(30), pond);
    if (p.kind === "dino") {
      add("rex", 1, home(42));
      add("brachio", 1, home(40));
      add("trike", 1, home(44));
      add("raptor", 2, home(46));
    }
  }
  return out;
}

const findClip = (clips: THREE.AnimationClip[], want: string) => clips.find((c) => c.name === want) ?? clips.find((c) => c.name.toLowerCase().includes(want.toLowerCase())) ?? clips[0];

function Herd({ sp, list }: { sp: Spec; list: Beast[] }) {
  const { scene, animations } = useGLTF(sp.url, "/draco/");
  const { camera } = useThree();
  const inst = useMemo(() => {
    let fit: { s: number; off: THREE.Vector3 } | null = null;
    return list.map((b) => {
      const model = skClone(scene);
      model.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
      });
      const mixer = new THREE.AnimationMixer(model);
      const walk = mixer.clipAction(findClip(animations, sp.walk));
      walk.timeScale = sp.walkTs ?? 1;
      const idles = sp.idle.map((n) => mixer.clipAction(findClip(animations, n)));
      if (!fit) {
        // size it in its walking pose, not the T-pose
        walk.play();
        mixer.update(0.05);
        model.updateMatrixWorld(true);
        model.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && ((o as unknown as { boundingBox: THREE.Box3 | null }).boundingBox = null)));
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const s = sp.height ? sp.height / Math.max(1e-6, size.y) : (sp.length ?? 2) / Math.max(1e-6, Math.max(size.x, size.z));
        fit = { s, off: new THREE.Vector3(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s) };
        walk.stop();
      }
      const root = new THREE.Group();
      const turn = new THREE.Group();
      turn.rotation.y = sp.yaw;
      const sized = new THREE.Group();
      sized.scale.setScalar(fit.s);
      sized.position.copy(fit.off);
      sized.add(model);
      turn.add(sized);
      root.add(turn);
      const cur = idles[0];
      cur.play();
      mixer.update(h32(b.seed, 5) * 3);
      return { b, root, mixer, walk, idles, cur, st: { x: 0, z: 0, yaw: 0, moving: false, idle: 0 }, yaw: 0, init: false };
    });
  }, [scene, animations, list, sp]);
  useEffect(() => () => inst.forEach((i) => i.mixer.stopAllAction()), [inst]);

  useFrame((_, dt) => {
    const t = worldNow() / 1000;
    for (const a of inst) {
      const st = wander(a.b.seed, a.b.home, t, sp.speed, sp.slot, a.st);
      const d2 = camera.position.distanceToSquared(a.root.position);
      a.root.visible = d2 < 1600 * 1600;
      let y = Y;
      if (a.b.pond && sp.sink && Math.hypot(st.x - a.b.pond.x, st.z - a.b.pond.z) < a.b.pond.r - 1.5) y -= sp.sink;
      a.root.position.set(st.x, y, st.z);
      a.yaw = a.init ? a.yaw + wrap(st.yaw - a.yaw) * Math.min(1, dt * 6) : st.yaw;
      a.init = true;
      a.root.rotation.y = a.yaw;
      if (!a.root.visible) continue;
      const want = st.moving ? a.walk : a.idles[st.idle % a.idles.length];
      if (want !== a.cur) {
        want.reset().fadeIn(0.45).play();
        a.cur.fadeOut(0.45);
        a.cur = want;
      }
      // near ones animate every frame, far ones every few
      if (d2 < 500 * 500 || Math.random() < 0.2) a.mixer.update(d2 < 500 * 500 ? dt : dt * 5);
    }
  });
  return (
    <>
      {inst.map((a, i) => (
        <primitive key={i} object={a.root} />
      ))}
    </>
  );
}

/* ───────── the park itself ───────── */
function boardTex(title: string, sub: string, icon: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#24452c";
  x.fillRect(0, 0, 512, 256);
  x.strokeStyle = "#e9d9a6";
  x.lineWidth = 10;
  x.strokeRect(10, 10, 492, 236);
  x.fillStyle = "#fff8e6";
  x.textAlign = "center";
  x.font = "84px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji'";
  x.fillText(icon, 256, 100);
  x.font = "700 52px system-ui, sans-serif";
  x.fillText(title, 256, 168);
  x.font = "italic 30px Georgia, serif";
  x.fillStyle = "#e9d9a6";
  x.fillText(sub, 256, 214);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function archTex() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, "#2f5b36");
  g.addColorStop(1, "#1c3a22");
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 160);
  x.fillStyle = "#ffe9a8";
  x.font = "800 88px Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("SKY ISLAND ZOO", 512, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ICON: Record<Kind, string> = { lion: "🦁", tiger: "🐯", gorilla: "🦍", hippo: "🦛", dino: "🦖", croc: "🐊", polar: "🐻‍❄️", penguin: "🐧" };

function Grounds() {
  const built = useMemo(() => {
    const posts: THREE.Matrix4[] = [];
    const tallPosts: THREE.Matrix4[] = [];
    const rails: THREE.Matrix4[] = [];
    const meshes: THREE.Matrix4[] = [];
    const rocks: THREE.Matrix4[] = [];
    const trunks: THREE.Matrix4[] = [];
    const crowns: THREE.Matrix4[] = [];
    const lamps: THREE.Matrix4[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const fence = (cx: number, cz: number, r: number, tall: boolean, gap = 0) => {
      const n = Math.round((2 * Math.PI * r) / 3.2);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        const x0 = cx + Math.sin(a0) * r, z0 = cz - Math.cos(a0) * r;
        const x1 = cx + Math.sin(a1) * r, z1 = cz - Math.cos(a1) * r;
        if (gap && Math.abs(wrap(a0 - gap)) < 0.04) continue;
        (tall ? tallPosts : posts).push(m.compose(v.set(x0, Y, z0), q.identity(), s.set(1, 1, 1)).clone());
        const len = Math.hypot(x1 - x0, z1 - z0);
        e.set(0, Math.atan2(x1 - x0, z1 - z0), 0);
        q.setFromEuler(e);
        for (const h of tall ? [0.4, 1.6, 2.9] : [0.45, 1.05]) rails.push(m.compose(v.set((x0 + x1) / 2, Y + h, (z0 + z1) / 2), q, s.set(1, 1, len)).clone());
        if (tall) meshes.push(m.compose(v.set((x0 + x1) / 2, Y + 1.6, (z0 + z1) / 2), q, s.set(1, 1, len)).clone());
      }
    };
    fence(ZOO.x, ZOO.z, SAVANNA, false);
    for (const p of PENS) fence(p.x, p.z, p.r, p.tall);
    const rnd = (k: number) => h32(4242, k);
    let rk = 0;
    const rock = (x: number, z: number, sc: number, white = false) => {
      e.set(rnd(rk++) * 3, rnd(rk++) * 6, rnd(rk++) * 3);
      q.setFromEuler(e);
      rocks.push(m.compose(v.set(x, Y + sc * 0.2, z), q, s.set(sc * (0.8 + rnd(rk++) * 0.6), sc * (0.5 + rnd(rk++) * 0.4), sc * (0.8 + rnd(rk++) * 0.6))).clone());
      void white;
    };
    const tree = (x: number, z: number, sc: number, flat: boolean) => {
      // (real models: a flat-topped acacia, or a broad oak for the gorillas' woodland)
      (flat ? trunks : crowns).push(m.compose(v.set(x, Y - 0.1, z), q.setFromEuler(e.set(0, rnd(rk++) * 6.28, 0)), s.set(sc, sc * (0.9 + rnd(rk++) * 0.2), sc)).clone());
    };
    // savanna: flat-topped acacias, a waterhole and boulders
    for (let i = 0; i < 11; i++) {
      const a = rnd(500 + i) * Math.PI * 2;
      const r = 40 + rnd(600 + i) * 120;
      tree(ZOO.x + Math.cos(a) * r, ZOO.z + Math.sin(a) * r, 0.9 + rnd(700 + i) * 0.5, true);
    }
    for (let i = 0; i < 18; i++) {
      const a = rnd(800 + i) * Math.PI * 2;
      const r = 30 + rnd(900 + i) * 140;
      rock(ZOO.x + Math.cos(a) * r, ZOO.z + Math.sin(a) * r, 1 + rnd(1000 + i) * 2.5);
    }
    for (const p of PENS) {
      const nT = p.kind === "gorilla" ? 7 : p.kind === "tiger" || p.kind === "lion" || p.kind === "dino" ? 4 : 0;
      for (let i = 0; i < nT; i++) {
        const a = rnd(1100 + i + p.deg) * Math.PI * 2;
        const r = 12 + rnd(1200 + i + p.deg) * (p.r - 20);
        tree(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.kind === "dino" ? 1.8 : 1 + rnd(i) * 0.4, p.kind !== "gorilla");
      }
      const nR = p.ground === "snow" ? 14 : 7;
      for (let i = 0; i < nR; i++) {
        const a = rnd(1300 + i + p.deg) * Math.PI * 2;
        const r = 8 + rnd(1400 + i + p.deg) * (p.r - 12);
        rock(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.8 + rnd(1500 + i) * 2.2, p.ground === "snow");
      }
    }
    // promenade lamps
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      lamps.push(m.compose(v.set(ZOO.x + Math.sin(a) * (RING + 5.5), Y, ZOO.z - Math.cos(a) * (RING + 5.5)), q.identity(), s.set(1, 1, 1)).clone());
    }
    return { posts, tallPosts, rails, meshes, rocks, trunks, crowns, lamps };
  }, []);

  const mats = useMemo(() => {
    const pav = concrete("tiles", 1);
    const sand = groundTex("sand", "diff", 1, 1);
    const dirt = groundTex("dirt", "diff", 1, 1);
    const grass = groundTex("grass", "diff", 1, 1);
    const stone = groundTex("sandstone", "diff", 1, 1);
    const tex = (t: THREE.Texture, rep: number) => {
      const c = t.clone();
      c.repeat.set(rep, rep);
      c.needsUpdate = true;
      return c;
    };
    return {
      path: new THREE.MeshStandardMaterial({ map: tex(pav, 1), color: "#d9d2c4", roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4 }),
      savanna: new THREE.MeshStandardMaterial({ map: tex(grass, 40), color: "#cdbb86", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
      sand: new THREE.MeshStandardMaterial({ map: tex(sand, 12), color: "#e2c48e", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
      dirt: new THREE.MeshStandardMaterial({ map: tex(dirt, 12), color: "#b49a7a", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
      grass: new THREE.MeshStandardMaterial({ map: tex(grass, 14), color: "#9fc07a", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
      snow: new THREE.MeshStandardMaterial({ color: "#f3f7fb", roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }),
      wood: new THREE.MeshStandardMaterial({ color: "#6b4a2c", roughness: 0.9 }),
      metal: new THREE.MeshStandardMaterial({ color: "#2f3a33", metalness: 0.6, roughness: 0.5 }),
      mesh: new THREE.MeshStandardMaterial({ color: "#26302a", metalness: 0.5, roughness: 0.6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
      rock: new THREE.MeshStandardMaterial({ map: tex(stone, 1), color: "#a89c8a", roughness: 0.95, flatShading: true }),
      lampPole: new THREE.MeshStandardMaterial({ color: "#1f2a24", metalness: 0.5, roughness: 0.5 }),
      bulb: new THREE.MeshStandardMaterial({ color: "#fff", emissive: new THREE.Color("#ffd99a"), emissiveIntensity: 0.4 }),
      stone: new THREE.MeshStandardMaterial({ map: tex(stone, 2), color: "#d4c3a3", roughness: 0.9 }),
      arch: new THREE.MeshStandardMaterial({ map: archTex(), roughness: 0.6, side: THREE.DoubleSide }),
      asphalt: new THREE.MeshStandardMaterial({ map: tex(groundTex("asphalt", "diff", 1, 1), 6), color: "#9a9a9a", roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3 }),
    };
  }, []);
  const water = useMemo(() => new Map<string, THREE.MeshPhysicalMaterial>(), []);
  const waterMat = (c: string) => {
    let w = water.get(c);
    if (!w) water.set(c, (w = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, polygonOffset: true, polygonOffsetFactor: -6 })));
    return w;
  };
  const boards = useMemo(() => PENS.map((p) => new THREE.MeshStandardMaterial({ map: boardTex(p.name, p.latin, ICON[p.kind]), roughness: 0.7, side: THREE.DoubleSide })), []);
  useFrame(() => {
    mats.bulb.emissiveIntensity = 0.3 + S.night * 3.2;
  });
  const geo = useMemo(
    () => ({
      post: new THREE.CylinderGeometry(0.07, 0.08, 1.4, 6).translate(0, 0.7, 0),
      tall: new THREE.CylinderGeometry(0.09, 0.1, 3.4, 6).translate(0, 1.7, 0),
      rail: new THREE.BoxGeometry(0.06, 0.06, 1),
      mesh: new THREE.PlaneGeometry(1, 2.9).rotateY(Math.PI / 2),
      rock: new THREE.IcosahedronGeometry(1, 1),
      lamp: new THREE.CylinderGeometry(0.06, 0.09, 4.2, 6).translate(0, 2.1, 0),
      bulb: new THREE.SphereGeometry(0.28, 10, 8).translate(0, 4.35, 0),
    }),
    []
  );
  const ring = useMemo(() => new THREE.RingGeometry(RING - 4, RING + 4, 160, 1).rotateX(-Math.PI / 2), []);
  return (
    <group>
      {/* paths, plaza and parking */}
      <mesh geometry={ring} position={[ZOO.x, Y + 0.05, ZOO.z]} material={mats.path} receiveShadow />
      <mesh position={[GATE.x, Y + 0.05, (GATE.z + ZOO.z - RING) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.path} receiveShadow>
        <planeGeometry args={[10, Math.abs(ZOO.z - RING - GATE.z) + 8]} />
      </mesh>
      <mesh position={[GATE.x, Y + 0.06, GATE.z - 10]} rotation={[-Math.PI / 2, 0, 0]} material={mats.path} receiveShadow>
        <circleGeometry args={[24, 48]} />
      </mesh>
      <mesh position={[ZOO_PARKING.x, Y + 0.05, ZOO_PARKING.z]} rotation={[-Math.PI / 2, 0, 0]} material={mats.asphalt} receiveShadow>
        <planeGeometry args={[54, 34]} />
      </mesh>
      {PENS.map((p, i) => {
        const v = at(p.deg, RING + 10);
        const yaw = Math.atan2(p.x - ZOO.x, p.z - ZOO.z);
        return (
          <group key={i}>
            <mesh position={[v.x, Y + 0.05, v.z]} rotation={[-Math.PI / 2, 0, yaw]} material={mats.path} receiveShadow>
              <planeGeometry args={[7, 18]} />
            </mesh>
            {/* the enclosure's floor and pool */}
            <mesh position={[p.x, Y + 0.03, p.z]} rotation={[-Math.PI / 2, 0, 0]} material={mats[p.ground]} receiveShadow>
              <circleGeometry args={[p.r, 64]} />
            </mesh>
            {p.pond && (
              <>
                <mesh position={[p.x + p.pond.dx, Y + 0.08, p.z + p.pond.dz]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat(p.pond.water)}>
                  <circleGeometry args={[p.pond.r, 48]} />
                </mesh>
                <mesh position={[p.x + p.pond.dx, Y + 0.09, p.z + p.pond.dz]} rotation={[-Math.PI / 2, 0, 0]} material={mats.rock}>
                  <ringGeometry args={[p.pond.r, p.pond.r + 1.4, 48]} />
                </mesh>
              </>
            )}
            {/* the information board at the viewing point */}
            <group position={[at(p.deg, RING + 16).x, Y, at(p.deg, RING + 16).z]} rotation={[0, yaw + Math.PI, 0]}>
              <mesh position={[0, 1.9, 0]} material={boards[i]}>
                <planeGeometry args={[3.2, 1.6]} />
              </mesh>
              {[-1.45, 1.45].map((x) => (
                <mesh key={x} position={[x, 1.1, -0.02]} material={mats.wood}>
                  <boxGeometry args={[0.14, 2.2, 0.14]} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
      <mesh position={[ZOO.x, Y + 0.02, ZOO.z]} rotation={[-Math.PI / 2, 0, 0]} material={mats.savanna} receiveShadow>
        <circleGeometry args={[SAVANNA, 96]} />
      </mesh>
      <mesh position={[ZOO.x + 40, Y + 0.08, ZOO.z + 30]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat("#47714f")}>
        <circleGeometry args={[18, 40]} />
      </mesh>
      {/* the gate */}
      <group position={[GATE.x, Y, GATE.z]}>
        {[-9, 9].map((x) => (
          <mesh key={x} position={[x, 5, 0]} material={mats.stone} castShadow>
            <boxGeometry args={[3, 10, 3]} />
          </mesh>
        ))}
        <mesh position={[0, 10.6, 0]} material={mats.stone} castShadow>
          <boxGeometry args={[22, 2.4, 2.4]} />
        </mesh>
        <mesh position={[0, 8.4, -1.25]} material={mats.arch}>
          <planeGeometry args={[15, 2.3]} />
        </mesh>
        <mesh position={[0, 8.4, 1.25]} rotation={[0, Math.PI, 0]} material={mats.arch}>
          <planeGeometry args={[15, 2.3]} />
        </mesh>
        {[-16, 16].map((x) => (
          <mesh key={x} position={[x, 1.6, 4]} material={mats.wood} castShadow>
            <boxGeometry args={[5, 3.2, 4]} />
          </mesh>
        ))}
      </group>
      <Inst geo={geo.post} mat={mats.wood} list={built.posts} />
      <Inst geo={geo.tall} mat={mats.metal} list={built.tallPosts} />
      <Inst geo={geo.rail} mat={mats.metal} list={built.rails} />
      <Inst geo={geo.mesh} mat={mats.mesh} list={built.meshes} />
      <Inst geo={geo.rock} mat={mats.rock} list={built.rocks} shadow />
      <Suspense fallback={null}>
        <ModelInstances url={SF("acacia")} height={7.4} spots={built.trunks} wind={0.2} />
        <ModelInstances url={SF("oak")} height={10} spots={built.crowns} wind={0.25} />
      </Suspense>
      <Inst geo={geo.lamp} mat={mats.lampPole} list={built.lamps} />
      <Inst geo={geo.bulb} mat={mats.bulb} list={built.lamps} />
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

/** The whole zoo. The animals only load once you're within a few kilometres. */
export function Zoo({ mobile }: { mobile: boolean }) {
  const { camera } = useThree();
  const [near, setNear] = useState(false);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    if (t.current < 1) return;
    t.current = 0;
    const d = Math.hypot(camera.position.x - ZOO.x, camera.position.z - ZOO.z);
    if (!near && d < 2600) setNear(true);
  });
  const all = useMemo(() => herds(mobile), [mobile]);
  return (
    <group>
      <Grounds />
      {near &&
        Object.entries(all).map(([k, list]) => (
          <Suspense key={k} fallback={null}>
            <Herd sp={SPECIES[k]} list={list} />
          </Suspense>
        ))}
    </group>
  );
}
