"use client";
/* Original theme parks you can roam and ride:
   • Fantasy Kingdom: a fairy-tale castle with a moat, Ferris wheel, carousel and a roller coaster you ride in first person.
   • Dino Valley: dinosaurs that walk, eat and roar, electric fences, a smoking volcano and a safari jeep ride. */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Hero } from "../three/Hero";
import type { CharId } from "@/lib/game/rules";
import { PoolMat } from "./Festive";
import { Prop } from "./props";
import { PH, RealModel, SF, useRealParts } from "./Real";
import { addWind } from "./Weather";
import { audio, beep } from "./Life";

/** While you're on a ride, the ride drives the camera. */
export const ride = { active: "" as "" | "coaster" | "jeep" | "wheel", pos: new THREE.Vector3(), look: new THREE.Vector3(), started: 0 };
/** Which ride you're standing next to (the HUD shows a Ride button). */
export const parkUI = { near: "" as "" | "coaster" | "jeep" | "wheel", nearAt: 0, roar: 0 };
const setNear = (k: "coaster" | "jeep" | "wheel") => {
  parkUI.near = k;
  parkUI.nearAt = performance.now();
};
export const RIDE_NAME: Record<string, string> = { coaster: "🎢 Ride the Sky Dragon coaster", wheel: "🎡 Ride the Ferris wheel", jeep: "🚙 Take the safari jeep" };
export function startRide(kind: "coaster" | "jeep" | "wheel") {
  ride.active = kind;
  ride.started = performance.now();
  beep(523, 0.15, "triangle", 0.06);
  beep(784, 0.25, "triangle", 0.06, 0.15);
}

type Me = React.RefObject<{ x: number; z: number }>;
const M = ({ c, r = 0.6, m = 0, e, ei = 0.6 }: { c: string; r?: number; m?: number; e?: string; ei?: number }) => <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000"} emissiveIntensity={e ? ei : 0} />;

/* ═══════════════════════════ FANTASY KINGDOM ═══════════════════════════ */
function Tower({ x, z, r, h, roof = "#3d63c9" }: { x: number; z: number; r: number; h: number; roof?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 1.08, h, 20]} />
        <M c="#f6eef3" r={0.7} />
      </mesh>
      {/* windows */}
      {[0.35, 0.6, 0.82].map((k) =>
        [0, 1, 2, 3].map((i) => (
          <mesh key={`${k}${i}`} position={[Math.cos(i * 1.57) * r * 1.01, h * k, Math.sin(i * 1.57) * r * 1.01]} rotation={[0, -i * 1.57 + Math.PI / 2, 0]}>
            <planeGeometry args={[r * 0.35, r * 0.6]} />
            <meshStandardMaterial color="#2b3990" emissive="#ffcf7a" emissiveIntensity={0.4} side={THREE.DoubleSide} />
          </mesh>
        ))
      )}
      <mesh position={[0, h + r * 0.15, 0]}>
        <cylinderGeometry args={[r * 1.18, r * 1.18, r * 0.3, 20]} />
        <M c="#e8dbe4" />
      </mesh>
      <mesh position={[0, h + r * 1.9, 0]} castShadow>
        <coneGeometry args={[r * 1.25, r * 3.4, 20]} />
        <M c={roof} r={0.35} m={0.2} />
      </mesh>
      <mesh position={[0, h + r * 3.9, 0]}>
        <coneGeometry args={[0.12, 1.6, 6]} />
        <M c="#f2c31a" m={0.8} r={0.25} />
      </mesh>
      <mesh position={[0.5, h + r * 4.2, 0]}>
        <planeGeometry args={[1, 0.6]} />
        <meshStandardMaterial color="#e63946" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

const wall = (x: number, z: number, w: number, d: number) => (
    <group position={[x, 0, z]}>
      <mesh position={[0, 5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 10, d]} />
        <M c="#efe3ea" r={0.8} />
      </mesh>
      {Array.from({ length: Math.round(Math.max(w, d) / 2) }).map((_, i, a) => {
        const u = (i / (a.length - 1) - 0.5) * (Math.max(w, d) - 1);
        return (
          <mesh key={i} position={[w > d ? u : 0, 10.6, w > d ? 0 : u]}>
            <boxGeometry args={[w > d ? 1 : d + 0.2, 1.2, w > d ? d + 0.2 : 1]} />
            <M c="#e8dbe4" />
          </mesh>
        );
      })}
    </group>
  );

function Castle3D() {
  return (
    <group>
      {/* moat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
        <ringGeometry args={[25, 31, 64]} />
        <PoolMat color="#3d8fbf" scale={6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <circleGeometry args={[25, 64]} />
        <M c="#cdd9b0" r={1} />
      </mesh>
      {/* drawbridge */}
      <mesh position={[0, 0.4, 28]}>
        <boxGeometry args={[6, 0.4, 8]} />
        <M c="#8a5a3b" />
      </mesh>
      {wall(0, -16, 32, 3)}
      {wall(-16, 0, 3, 32)}
      {wall(16, 0, 3, 32)}
      {wall(-10, 16, 12, 3)}
      {wall(10, 16, 12, 3)}
      {/* gatehouse */}
      <mesh position={[0, 7, 16]} castShadow>
        <boxGeometry args={[8, 14, 4]} />
        <M c="#f3e7ee" />
      </mesh>
      <mesh position={[0, 3, 18.05]}>
        <planeGeometry args={[4, 6]} />
        <M c="#3b2a1e" />
      </mesh>
      <Tower x={-16} z={-16} r={3} h={20} />
      <Tower x={16} z={-16} r={3} h={20} />
      <Tower x={-16} z={16} r={3} h={16} roof="#e2738f" />
      <Tower x={16} z={16} r={3} h={16} roof="#e2738f" />
      {/* the keep and the great tower */}
      <mesh position={[0, 11, -2]} castShadow receiveShadow>
        <boxGeometry args={[18, 22, 16]} />
        <M c="#f6eef3" r={0.75} />
      </mesh>
      <Tower x={-7} z={4} r={2.4} h={28} roof="#e2738f" />
      <Tower x={7} z={4} r={2.4} h={28} roof="#e2738f" />
      <Tower x={0} z={-4} r={4.2} h={36} />
      <Tower x={-6} z={-8} r={2} h={30} />
      <Tower x={6} z={-8} r={2} h={30} />
    </group>
  );
}

function FerrisWheel({ at, me }: { at: [number, number, number]; me: Me }) {
  const wheel = useRef<THREE.Group>(null);
  const cars = useRef<THREE.Group[]>([]);
  const N = 16;
  const R = 17;
  useFrame((_, dt) => {
    if (!wheel.current) return;
    wheel.current.rotation.z += dt * 0.12;
    const a0 = wheel.current.rotation.z;
    cars.current.forEach((c, i) => c && (c.rotation.z = -a0)); // gondolas hang level
    // riding: camera sits in gondola 0
    if (ride.active === "wheel") {
      const a = a0 + 0;
      ride.pos.set(at[0] + Math.cos(a) * R, at[1] + 20 + Math.sin(a) * R - 1, at[2] + 1.2);
      ride.look.set(ride.pos.x + 30, ride.pos.y - 6, ride.pos.z + 60);
      if (performance.now() - ride.started > 50_000) ride.active = "";
    }
    const m = me.current!;
    if (!ride.active && Math.hypot(m.x - at[0], m.z - (at[2] + 6)) < 8) setNear("wheel");
  });
  return (
    <group position={at}>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[0, 0, sd * 2]}>
          {[-1, 1].map((lx) => (
            <mesh key={lx} position={[lx * 5, 10, 0]} rotation={[0, 0, lx * 0.26]} castShadow>
              <boxGeometry args={[0.8, 21, 0.8]} />
              <M c="#e9edf5" m={0.5} r={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={wheel} position={[0, 20, 0]}>
        {[-1.6, 1.6].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <torusGeometry args={[R, 0.28, 8, 64]} />
            <M c="#f7f7fb" m={0.5} r={0.3} e="#ff8fb1" ei={0.25} />
          </mesh>
        ))}
        {Array.from({ length: N }).map((_, i) => {
          const a = (i / N) * Math.PI * 2;
          return (
            <group key={i}>
              <mesh rotation={[0, 0, a]} position={[0, 0, 0]}>
                <mesh position={[R / 2, 0, 0]}>
                  <boxGeometry args={[R, 0.16, 0.16]} />
                  <M c="#dfe3ee" m={0.4} />
                </mesh>
              </mesh>
              <group position={[Math.cos(a) * R, Math.sin(a) * R, 0]} ref={(g) => void (g && (cars.current[i] = g))}>
                <mesh position={[0, -1.4, 0]} castShadow>
                  <boxGeometry args={[2, 1.8, 2.6]} />
                  <M c={["#e63946", "#2b3990", "#f2b544", "#2a9d8f"][i % 4]} r={0.4} />
                </mesh>
                <mesh position={[0, -0.2, 0]}>
                  <boxGeometry args={[2.2, 0.15, 2.8]} />
                  <M c="#ffffff" />
                </mesh>
              </group>
            </group>
          );
        })}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 4.4, 16]} />
          <M c="#f2b544" m={0.7} r={0.3} />
        </mesh>
      </group>
      <mesh position={[0, 0.3, 6]}>
        <boxGeometry args={[10, 0.6, 4]} />
        <M c="#d9d0bf" />
      </mesh>
    </group>
  );
}

function Carousel({ at }: { at: [number, number, number] }) {
  const top = useRef<THREE.Group>(null);
  const horses = useRef<THREE.Group[]>([]);
  useFrame(({ clock }, dt) => {
    if (top.current) top.current.rotation.y += dt * 0.6;
    horses.current.forEach((h, i) => h && (h.position.y = 1.4 + Math.sin(clock.elapsedTime * 2.4 + i) * 0.35));
  });
  return (
    <group position={at}>
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <cylinderGeometry args={[7.5, 7.8, 0.6, 32]} />
        <M c="#f4e2c8" />
      </mesh>
      <group ref={top}>
        <mesh position={[0, 3.3, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 6, 12]} />
          <M c="#f2b544" m={0.7} r={0.3} />
        </mesh>
        <mesh position={[0, 7, 0]} castShadow>
          <coneGeometry args={[8.2, 3, 24]} />
          <M c="#e63946" />
        </mesh>
        <mesh position={[0, 5.6, 0]}>
          <cylinderGeometry args={[8.2, 8.2, 0.6, 24, 1, true]} />
          <meshStandardMaterial color="#fff6e0" emissive="#ffd27a" emissiveIntensity={0.5} side={THREE.DoubleSide} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4]} rotation={[0, -a, 0]}>
              <mesh position={[0, 3, 0]}>
                <cylinderGeometry args={[0.06, 0.06, 5.2, 6]} />
                <M c="#f2b544" m={0.8} r={0.2} />
              </mesh>
              <group ref={(g) => void (g && (horses.current[i] = g))}>
                <mesh>
                  <boxGeometry args={[0.5, 0.6, 1.5]} />
                  <M c={["#ffffff", "#f4c6d6", "#c9e4ff"][i % 3]} r={0.3} />
                </mesh>
                <mesh position={[0, 0.5, -0.75]} rotation={[0.5, 0, 0]}>
                  <boxGeometry args={[0.35, 0.7, 0.4]} />
                  <M c={["#ffffff", "#f4c6d6", "#c9e4ff"][i % 3]} r={0.3} />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** A real roller coaster: a closed spline with hills, rails, supports and a 3-car train with gravity-ish speed. */
function Coaster({ me }: { me: Me }) {
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const N = 22;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = 76 + Math.sin(a * 3) * 8;
      const h = i === 0 || i === 1 || i === N - 1 ? 2.2 : 3 + Math.abs(Math.sin(a * 2.5)) * 22 + (i === 4 ? 10 : 0);
      pts.push(new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
  }, []);
  const len = useMemo(() => curve.getLength(), [curve]);
  const rails = useMemo(() => {
    const off = (s: number) =>
      new THREE.CatmullRomCurve3(
        curve.getSpacedPoints(400).map((p, i, a) => {
          const t = a[(i + 1) % a.length].clone().sub(p).normalize();
          const side = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(s);
          return p.clone().add(side);
        }),
        true
      );
    return [new THREE.TubeGeometry(off(0.7), 600, 0.12, 6, true), new THREE.TubeGeometry(off(-0.7), 600, 0.12, 6, true)];
  }, [curve]);
  const supports = useMemo(() => curve.getSpacedPoints(70).filter((p) => p.y > 3), [curve]);
  const ties = useRef<THREE.InstancedMesh>(null);
  useMemo(() => {
    setTimeout(() => {
      if (!ties.current) return;
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      curve.getSpacedPoints(300).forEach((p, i, a) => {
        const t = a[(i + 1) % a.length].clone().sub(p).normalize();
        q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t);
        m.compose(p.clone().add(new THREE.Vector3(0, -0.1, 0)), q, new THREE.Vector3(1, 1, 1));
        ties.current!.setMatrixAt(i, m);
      });
      ties.current.instanceMatrix.needsUpdate = true;
    }, 0);
  }, [curve]);
  const train = useRef<THREE.Group[]>([]);
  const st = useRef({ u: 0, v: 8 });
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const s = st.current;
    const p = curve.getPointAt(s.u);
    // energy: faster downhill, slower uphill, a chain lift keeps it moving
    s.v = Math.max(6, Math.min(32, Math.sqrt(Math.max(36, 2 * 9.8 * (30 - p.y)))));
    s.u = (s.u + (s.v * dt) / len) % 1;
    train.current.forEach((car, k) => {
      if (!car) return;
      const u = (s.u - k * (3.2 / len) + 1) % 1;
      const cp = curve.getPointAt(u);
      const ct = curve.getTangentAt(u);
      car.position.copy(cp).add(tmp.set(0, 0.6, 0));
      car.lookAt(cp.clone().add(ct));
    });
    if (ride.active === "coaster") {
      const cp = curve.getPointAt(s.u);
      const ct = curve.getTangentAt(s.u);
      ride.pos.copy(cp).add(tmp.set(0, 2, 0));
      ride.look.copy(cp).add(ct.multiplyScalar(12)).add(tmp.set(0, 1, 0));
      if (performance.now() - ride.started > 45_000) ride.active = "";
    }
    const m = me.current!;
    if (!ride.active && Math.hypot(m.x - 79, m.z - 4) < 9) setNear("coaster");
  });
  return (
    <group>
      {rails.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <M c="#e63946" m={0.6} r={0.3} />
        </mesh>
      ))}
      <instancedMesh ref={ties} args={[undefined, undefined, 300]}>
        <boxGeometry args={[1.8, 0.14, 0.3]} />
        <M c="#555b66" m={0.5} />
      </instancedMesh>
      {supports.map((p, i) => (
        <mesh key={i} position={[p.x, p.y / 2, p.z]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, p.y, 6]} />
          <M c="#f2f2f5" m={0.5} r={0.4} />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <group key={k} ref={(g) => void (g && (train.current[k] = g))}>
          <mesh castShadow>
            <boxGeometry args={[1.8, 1, 2.8]} />
            <M c={k === 0 ? "#2b3990" : "#f2b544"} m={0.3} r={0.3} />
          </mesh>
          <mesh position={[0, 0.7, 0.4]}>
            <boxGeometry args={[1.6, 0.6, 0.2]} />
            <M c="#16161d" />
          </mesh>
        </group>
      ))}
      {/* station */}
      <group position={[79, 0, 4]}>
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[8, 1.2, 10]} />
          <M c="#d9d0bf" />
        </mesh>
        <mesh position={[0, 5, 0]}>
          <boxGeometry args={[9, 0.4, 11]} />
          <M c="#2b3990" />
        </mesh>
        {[-3.8, 3.8].map((x) => [-4.8, 4.8].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 2.8, z]}>
            <cylinderGeometry args={[0.15, 0.15, 4.4, 8]} />
            <M c="#f2f2f5" />
          </mesh>
        )))}
      </group>
    </group>
  );
}

function Stall({ at, color }: { at: [number, number, number]; color: string }) {
  return (
    <group position={at}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[3, 2.4, 2]} />
        <M c="#fff6e8" />
      </mesh>
      <mesh position={[0, 2.7, 0.4]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[3.4, 0.12, 2.4]} />
        <M c={color} />
      </mesh>
    </group>
  );
}

const GUESTS: CharId[] = ["scholar", "explorer", "rogue", "mage", "barbarian", "hooded", "knight"];
/** Visitors strolling between the attractions. */
function Visitors({ n, radius }: { n: number; radius: number }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const st = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: Math.cos(i) * radius * 0.6, z: 40 + Math.sin(i * 1.7) * 30, tx: 0, tz: 0, wait: 0 })), [n, radius]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    st.forEach((p, i) => {
      const g = refs.current[i];
      if (!g) return;
      if (p.wait > 0) p.wait -= dt;
      const dx = p.tx - p.x;
      const dz = p.tz - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 1 || (!p.tx && !p.tz)) {
        const a = Math.random() * Math.PI * 2;
        const r = 36 + Math.random() * (radius - 40);
        p.tx = Math.cos(a) * r;
        p.tz = Math.sin(a) * r;
        p.wait = Math.random() * 3;
      } else if (p.wait <= 0) {
        p.x += (dx / d) * 1.3 * dt;
        p.z += (dz / d) * 1.3 * dt;
        g.rotation.y = Math.atan2(dx, dz);
      }
      g.position.set(p.x, 0.12, p.z);
    });
  });
  return (
    <>
      {st.map((_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Hero character={GUESTS[i % GUESTS.length]} anim="walk" height={1.55 + (i % 4) * 0.08} pace={0.7} />
        </group>
      ))}
    </>
  );
}

export function FantasyKingdom({ me, night }: { me: Me; night: boolean }) {
  return (
    <group>
      <Castle3D />
      <FerrisWheel at={[-58, 0, -48]} me={me} />
      <Carousel at={[52, 0, -52]} />
      <Coaster me={me} />
      <Stall at={[-30, 0, 55]} color="#e63946" />
      <Stall at={[-20, 0, 60]} color="#2a9d8f" />
      <Stall at={[22, 0, 58]} color="#f2b544" />
      <Stall at={[32, 0, 52]} color="#7a4fd8" />
      {/* balloons */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[-26 + (i % 7) * 0.5, 3.2 + Math.floor(i / 7) * 0.6, 57 + (i % 3) * 0.4]}>
          <sphereGeometry args={[0.35, 12, 10]} />
          <meshStandardMaterial color={["#e63946", "#f2b544", "#2a9d8f", "#7a4fd8", "#ff8fb1"][i % 5]} roughness={0.25} />
        </mesh>
      ))}
      <Visitors n={10} radius={86} />
      {night && <pointLight position={[0, 40, 20]} intensity={2500} distance={140} decay={1.4} color="#ffd6f0" />}
    </group>
  );
}

/* ═══════════════════════════ DINO VALLEY ═══════════════════════════ */
type DinoKind = "rex" | "brachio" | "trike" | "raptor";
/** Real animated dinosaurs (Sketchfab, CC BY): file, size, which way the model faces and its clips. */
const REAL: Record<DinoKind, { url: string; length?: number; height?: number; yaw: number; walk: string; idle: string; roar?: string; pace: number }> = {
  rex: { url: SF("trex"), length: 12, yaw: Math.PI, walk: "run", idle: "idle", roar: "roar", pace: 0.75 },
  brachio: { url: SF("brachio"), height: 13, yaw: Math.PI, walk: "Animation", idle: "Animation", pace: 0.8 },
  trike: { url: SF("trike"), length: 8, yaw: Math.PI / 2, walk: "Walk", idle: "Idle", pace: 1 },
  raptor: { url: SF("raptor"), length: 4, yaw: Math.PI, walk: "Jog", idle: "Idle_01", roar: "Roar_01", pace: 1 },
};
const DINO: Record<DinoKind, { s: number; speed: number; color: string; belly: string }> = {
  rex: { s: 1.6, speed: 2.4, color: "#5e6b3a", belly: "#a59a6a" },
  brachio: { s: 2.3, speed: 1.2, color: "#7b8a6a", belly: "#b8b394" },
  trike: { s: 1.3, speed: 1.6, color: "#8a6a4a", belly: "#c9ae86" },
  raptor: { s: 0.65, speed: 4.5, color: "#7a5b3a", belly: "#c9a77a" },
};

function DinoModel({ kind, phase }: { kind: DinoKind; phase: React.RefObject<number> }) {
  const legs = useRef<THREE.Group[]>([]);
  const tail = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const k = DINO[kind];
  useFrame(() => {
    const t = phase.current ?? 0;
    legs.current.forEach((l, i) => l && (l.rotation.x = Math.sin(t + (i % 2 ? Math.PI : 0)) * 0.55));
    if (tail.current) tail.current.rotation.y = Math.sin(t * 0.5) * 0.25;
    if (neck.current) neck.current.rotation.x = (kind === "brachio" ? -0.9 : 0) + Math.sin(t * 0.5) * 0.08;
  });
  const skin = <meshStandardMaterial color={k.color} roughness={0.85} />;
  const belly = <meshStandardMaterial color={k.belly} roughness={0.9} />;
  const biped = kind === "rex" || kind === "raptor";
  return (
    <group scale={k.s}>
      {/* body */}
      <mesh position={[0, biped ? 2.4 : 2.2, 0]} scale={biped ? [1, 1.05, 1.9] : kind === "brachio" ? [1.4, 1.3, 2.4] : [1.3, 1.1, 2]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        {skin}
      </mesh>
      <mesh position={[0, biped ? 1.9 : 1.6, 0]} scale={biped ? [0.8, 0.6, 1.5] : [1.1, 0.7, 1.7]}>
        <sphereGeometry args={[1, 16, 10]} />
        {belly}
      </mesh>
      {/* neck + head */}
      <group ref={neck} position={[0, biped ? 3.0 : 2.6, kind === "brachio" ? -2 : -1.6]}>
        {kind === "brachio" ? (
          <>
            <mesh position={[0, 0, -3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.7, 6.5, 10]} />
              {skin}
            </mesh>
            <mesh position={[0, 0.2, -6.4]} scale={[0.6, 0.5, 0.9]}>
              <sphereGeometry args={[1, 12, 10]} />
              {skin}
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, 0.6, -0.9]} rotation={[0.5, 0, 0]}>
              <cylinderGeometry args={[0.45, 0.6, 1.4, 10]} />
              {skin}
            </mesh>
            <mesh position={[0, 1.1, -1.9]} scale={kind === "trike" ? [0.9, 0.8, 1.1] : [0.65, 0.7, 1.3]} castShadow>
              <sphereGeometry args={[1, 14, 10]} />
              {skin}
            </mesh>
            {kind !== "trike" && (
              <mesh position={[0, 0.7, -2.4]} scale={[0.55, 0.25, 0.9]}>
                <sphereGeometry args={[1, 12, 8]} />
                {belly}
              </mesh>
            )}
            {kind === "trike" && (
              <>
                <mesh position={[0, 1.6, -1.4]} rotation={[-0.4, 0, 0]}>
                  <cylinderGeometry args={[1.5, 1.5, 0.15, 20, 1, false, 0, Math.PI]} />
                  <meshStandardMaterial color="#c9763a" roughness={0.7} />
                </mesh>
                {[-0.45, 0.45, 0].map((x, i) => (
                  <mesh key={i} position={[x, i === 2 ? 1.0 : 1.7, i === 2 ? -2.9 : -2.4]} rotation={[-1.2, 0, 0]}>
                    <coneGeometry args={[0.1, i === 2 ? 0.6 : 1.1, 8]} />
                    <meshStandardMaterial color="#efe6d0" />
                  </mesh>
                ))}
              </>
            )}
            {[-0.35, 0.35].map((x) => (
              <mesh key={x} position={[x, 1.4, -2.5]}>
                <sphereGeometry args={[0.09, 8, 6]} />
                <meshStandardMaterial color="#e8c32a" emissive="#e8c32a" emissiveIntensity={0.3} />
              </mesh>
            ))}
          </>
        )}
      </group>
      {/* tail */}
      <group ref={tail} position={[0, biped ? 2.5 : 2.2, 1.6]}>
        <mesh position={[0, -0.2, 2]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow>
          <coneGeometry args={[0.7, kind === "brachio" ? 6 : 4.4, 10]} />
          {skin}
        </mesh>
      </group>
      {/* legs */}
      {(biped
        ? [
            [-0.55, 0.3],
            [0.55, 0.3],
          ]
        : [
            [-0.7, -0.9],
            [0.7, -0.9],
            [-0.7, 0.9],
            [0.7, 0.9],
          ]
      ).map(([x, z], i) => (
        <group key={i} ref={(g) => void (g && (legs.current[i] = g))} position={[x, biped ? 2.1 : 1.8, z]}>
          <mesh position={[0, -1, 0]} castShadow>
            <cylinderGeometry args={[biped ? 0.35 : 0.4, biped ? 0.25 : 0.35, 2.1, 8]} />
            {skin}
          </mesh>
        </group>
      ))}
      {biped &&
        [-0.5, 0.5].map((x) => (
          <mesh key={x} position={[x, 2.4, -1.4]} rotation={[0.9, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.06, 0.6, 6]} />
            {skin}
          </mesh>
        ))}
    </group>
  );
}

function roar(big: boolean) {
  const a = audio();
  if (!a || a.state !== "running") return;
  const o = a.createOscillator();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(big ? 140 : 320, a.currentTime);
  o.frequency.exponentialRampToValueAtTime(big ? 45 : 120, a.currentTime + 1.4);
  f.type = "lowpass";
  f.frequency.value = big ? 600 : 1500;
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(big ? 0.35 : 0.15, a.currentTime + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 1.6);
  o.connect(f).connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + 1.7);
}

function Dino({ kind, start, me }: { kind: DinoKind; start: [number, number]; me: Me }) {
  const g = useRef<THREE.Group>(null);
  const phase = useRef(0);
  const st = useRef({ x: start[0], z: start[1], tx: start[0], tz: start[1], wait: 0, lastRoar: 0, face: 0, roarUntil: 0 });
  const real = REAL[kind];
  const [clip, setClip] = useState(real.walk);
  const { camera } = useThree();
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const s = st.current;
    const k = DINO[kind];
    const dx = s.tx - s.x;
    const dz = s.tz - s.z;
    const d = Math.hypot(dx, dz);
    const now = performance.now();
    if (d < 1.5) {
      s.wait = kind === "brachio" ? 0 : 1 + Math.random() * 4; // the long-neck never stops browsing
      const a = Math.random() * Math.PI * 2;
      const r = 20 + Math.random() * 58;
      s.tx = Math.cos(a) * r;
      s.tz = Math.sin(a) * r;
      if (Math.hypot(s.tx + 55, s.tz + 55) < 30) s.tx = -s.tx; // keep off the volcano
    }
    const roaring = now < s.roarUntil;
    if (s.wait > 0 || roaring) s.wait -= dt;
    else {
      s.x += (dx / d) * k.speed * dt;
      s.z += (dz / d) * k.speed * dt;
      phase.current += dt * k.speed * (kind === "raptor" ? 2.2 : 1.6);
      const want = Math.atan2(-dx, -dz);
      const df = Math.atan2(Math.sin(want - s.face), Math.cos(want - s.face));
      s.face += df * Math.min(1, dt * 2);
    }
    const wantClip = roaring && real.roar ? real.roar : s.wait > 0 ? real.idle : real.walk;
    if (wantClip !== clip) setClip(wantClip);
    if (g.current) {
      g.current.position.set(s.x, 0, s.z);
      g.current.rotation.y = s.face;
    }
    // roar when you get close (big ones shake the ground)
    const m = me.current!;
    const dist = Math.hypot(m.x - s.x, m.z - s.z);
    if (dist < (kind === "rex" ? 28 : 16) && now - s.lastRoar > 12_000 && (kind === "rex" || kind === "raptor")) {
      s.lastRoar = now;
      s.roarUntil = now + 2200;
      // turn to face you
      s.face = Math.atan2(-(m.x - s.x), -(m.z - s.z));
      roar(kind === "rex");
      parkUI.roar = now;
    }
    if (kind === "rex" && now - parkUI.roar < 1200 && dist < 40) camera.position.y += Math.sin(now * 0.08) * 0.06;
  });
  return (
    <group ref={g}>
      <Suspense fallback={<DinoModel kind={kind} phase={phase} />}>
        <RealModel url={real.url} length={real.length} height={real.height} yaw={real.yaw} clip={clip} speed={clip === real.walk ? real.pace : 1} />
      </Suspense>
    </group>
  );
}

function Pterosaurs() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((p, i) => {
      const t = clock.elapsedTime * 0.25 + i * 1.6;
      p.position.set(Math.cos(t) * (40 + i * 8), 34 + Math.sin(t * 2) * 4 + i * 3, Math.sin(t) * (40 + i * 8));
      p.rotation.y = -t;
      p.rotation.z = -0.25; // banking into the turn
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i}>
          <Suspense fallback={null}>
            <RealModel url={SF("ptero")} length={7 + i * 0.6} clip="loopFlying" speed={0.9 + i * 0.07} />
          </Suspense>
        </group>
      ))}
    </group>
  );
}

function Volcano({ at }: { at: [number, number, number] }) {
  const smoke = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(200 * 3);
    for (let i = 0; i < 200; i++) p.set([(Math.random() - 0.5) * 6, 34 + Math.random() * 40, (Math.random() - 0.5) * 6], i * 3);
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    const a = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) + dt * 3;
      let x = a.getX(i) + dt * (0.5 + Math.sin(i) * 0.4);
      if (y > 80) {
        y = 34;
        x = (Math.random() - 0.5) * 6;
      }
      a.setXYZ(i, x, y, a.getZ(i));
    }
    a.needsUpdate = true;
  });
  return (
    <group position={at}>
      <mesh position={[0, 17, 0]} castShadow receiveShadow>
        <coneGeometry args={[30, 36, 28, 1, true]} />
        <meshStandardMaterial color="#5a4636" roughness={1} flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 34.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4, 20]} />
        <meshBasicMaterial color="#ff5a1a" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 38, 0]} color="#ff6a1a" intensity={600} distance={60} decay={1.5} />
      <points ref={smoke} geometry={geo}>
        <pointsMaterial color="#6b6b6b" size={5} transparent opacity={0.35} depthWrite={false} />
      </points>
    </group>
  );
}

function Fence() {
  const posts: [number, number][] = [];
  for (let k = -88; k <= 88; k += 8) posts.push([k, -88], [k, 88], [-88, k], [88, k]);
  return (
    <group>
      {posts.map(([x, z], i) =>
        Math.abs(x) < 8 && z > 80 ? null : (
          <mesh key={i} position={[x, 3, z]} castShadow>
            <boxGeometry args={[0.4, 6, 0.4]} />
            <M c="#3b4150" m={0.6} />
          </mesh>
        )
      )}
      {[1.5, 3, 4.5, 5.8].map((y) =>
        (
          [
            [0, -88, 176, 0.06],
            [-88, 0, 0.06, 176],
            [88, 0, 0.06, 176],
            [-48, 88, 80, 0.06],
            [48, 88, 80, 0.06],
          ] as [number, number, number, number][]
        ).map(([x, z, w, d], i) => (
          <mesh key={`${y}${i}`} position={[x, y, z]}>
            <boxGeometry args={[w, 0.06, d]} />
            <meshStandardMaterial color="#c9ccd2" emissive="#7fd3ff" emissiveIntensity={0.25} metalness={0.8} />
          </mesh>
        ))
      )}
      {/* the gate */}
      <group position={[0, 0, 88]}>
        {[-7, 7].map((x) => (
          <mesh key={x} position={[x, 7, 0]} castShadow>
            <boxGeometry args={[2.4, 14, 2.4]} />
            <M c="#6b4a2b" r={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 14.5, 0]} castShadow>
          <boxGeometry args={[18, 3, 2.6]} />
          <M c="#6b4a2b" r={0.9} />
        </mesh>
        <mesh position={[0, 14.5, 1.35]}>
          <planeGeometry args={[14, 2.2]} />
          <meshStandardMaterial map={signTex()} />
        </mesh>
        {[-7, 7].map((x) => (
          <mesh key={"t" + x} position={[x, 15, 0]}>
            <coneGeometry args={[0.6, 2, 8]} />
            <meshBasicMaterial color="#ff8a3d" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
let sign: THREE.Texture | null = null;
function signTex() {
  if (sign) return sign;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#3b2a1e";
  g.fillRect(0, 0, 1024, 160);
  g.fillStyle = "#f2c31a";
  g.font = "bold 110px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("DINO VALLEY", 512, 84);
  sign = new THREE.CanvasTexture(c);
  sign.colorSpace = THREE.SRGBColorSpace;
  return sign;
}

/** Safari jeep that loops through the valley; hop in at the gate. */
function Jeep({ me }: { me: Me }) {
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.PI / 2;
      const r = 62 + Math.sin(i * 1.3) * 10;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);
  const len = useMemo(() => curve.getLength(), [curve]);
  const road = useMemo(() => new THREE.TubeGeometry(curve, 200, 2.6, 4, true), [curve]);
  const car = useRef<THREE.Group>(null);
  const u = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    u.current = (u.current + (7 * dt) / len) % 1;
    const p = curve.getPointAt(u.current);
    const t = curve.getTangentAt(u.current);
    if (car.current) {
      car.current.position.copy(p);
      car.current.lookAt(p.clone().sub(t));
    }
    if (ride.active === "jeep") {
      ride.pos.copy(p).add(tmp.set(0, 2.1, 0));
      ride.look.copy(p).add(t.clone().multiplyScalar(-1).multiplyScalar(-10)).add(tmp.set(0, 1.2, 0));
      if (performance.now() - ride.started > 60_000) ride.active = "";
    }
    const m = me.current!;
    if (!ride.active && Math.hypot(m.x, m.z - 74) < 8) setNear("jeep");
  });
  return (
    <group>
      <mesh geometry={road} scale={[1, 0.02, 1]} position={[0, 0.06, 0]} receiveShadow>
        <meshStandardMaterial color="#b89a6a" roughness={1} />
      </mesh>
      <group ref={car}>
        <Prop root="Car" paint="#4f6b2a">
          <mesh position={[0, 1.9, 0]}>
            <torusGeometry args={[0.95, 0.06, 6, 16, Math.PI]} />
            <meshStandardMaterial color="#2a2d33" />
          </mesh>
        </Prop>
      </group>
      <mesh position={[0, 0.3, 74]}>
        <boxGeometry args={[8, 0.6, 4]} />
        <M c="#d9c6a5" />
      </mesh>
    </group>
  );
}

const FEW = typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || innerWidth < 760);
/** Giant prehistoric ferns (Poly Haven, CC0) carpeting the paddock, swaying in the wind. */
function Ferns({ n }: { n: number }) {
  const parts = useRealParts(PH("fern_02"), { height: 1.25 });
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useMemo(() => parts.forEach((p) => !p.mat.userData.wind && (addWind(p.mat, 0.6), (p.mat.userData.wind = true))), [parts]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    for (let i = 0; k < n && i < n * 3; i++) {
      const r = 14 + ((i * 53) % 66);
      const x = Math.cos(i * 1.9) * r;
      const z = Math.sin(i * 1.9) * r;
      if (Math.hypot(x + 55, z + 55) < 30) continue; // not on the volcano
      const sc = 1.1 + (i % 5) * 0.35;
      q.setFromAxisAngle(up, i * 2.3);
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(sc, sc, sc));
      refs.current.forEach((im) => im?.setMatrixAt(k, m));
      k++;
    }
    refs.current.forEach((im) => {
      if (!im) return;
      im.count = k;
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    });
  }, [n, parts]);
  return (
    <>
      {parts.map((p, k) => (
        <instancedMesh key={p.name} ref={(el) => void (refs.current[k] = el)} args={[p.geo, p.mat, n]} receiveShadow />
      ))}
    </>
  );
}

export function DinoValley({ me }: { me: Me }) {
  const herd = useMemo(
    () =>
      [
        ["rex", [-30, -20]],
        ["rex", [40, -50]],
        ["brachio", [-50, 30]],
        ["brachio", [30, 20]],
        ["trike", [10, -10]],
        ["trike", [-15, 45]],
        ["trike", [55, 40]],
        ["raptor", [20, 50]],
        ["raptor", [24, 52]],
        ["raptor", [18, 55]],
      ] as [DinoKind, [number, number]][],
    []
  );
  return (
    <group>
      <Fence />
      <Volcano at={[-55, 0, -55]} />
      <Jeep me={me} />
      {herd.map(([k, p], i) => (
        <Dino key={i} kind={k} start={p} me={me} />
      ))}
      <Pterosaurs />
      {/* jungle inside the paddock */}
      {Array.from({ length: 26 }).map((_, i) => {
        const a = i * 2.4;
        const r = 25 + ((i * 37) % 55);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.hypot(x + 55, z + 55) < 32) return null;
        return i % 3 ? (
          <Prop key={i} root="TreeBroad" leaf="#3f7d2e" position={[x, 0, z]} rotation={[0, a, 0]} scale={1.1 + (i % 4) * 0.2} />
        ) : (
          <Suspense key={i} fallback={null}>
            <RealModel url={SF("palm")} height={8 + (i % 4) * 1.5} position={[x, 0, z]} rotation={[0, a, 0]} />
          </Suspense>
        );
      })}
      <Suspense fallback={null}>
        <Ferns n={FEW ? 24 : 44} />
      </Suspense>
    </group>
  );
}
