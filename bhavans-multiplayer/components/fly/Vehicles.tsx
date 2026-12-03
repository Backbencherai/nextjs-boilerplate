"use client";
/* The cars you two drive (a real hatchback in your livery colour) and the two of you sitting on the train. */
import { Html, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SF, toFloat } from "@/components/roam/Real";
import { S } from "./state";

export type Pose = { p: THREE.Vector3; q: THREE.Quaternion; on: boolean; label?: string; speed?: number; steer?: number };

/*
 * The car: a modern hatchback (Sketchfab CC-BY) baked into car space (forward +z, left +x, wheels on y = 0),
 * with its body painted in your livery colour, real glass, and wheels that roll with the road and steer.
 */
type Wheel = { pivot: THREE.Group; front: boolean; r: number };
function useHatch(color: string) {
  const { scene } = useGLTF(SF("hatch"), "/draco/");
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2); // (the model points along +x)
    const root = new THREE.Group();
    const wheels: Wheel[] = [];
    const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.04 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#1d2630", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 });
    scene.traverse((o) => {
      const src = o as THREE.Mesh;
      if (!src.isMesh) return;
      const geo = toFloat(src.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(turn, src.matrixWorld));
      const sm = src.material as THREE.MeshStandardMaterial;
      let mat: THREE.Material = sm;
      if (/Bodymat/.test(sm.name)) {
        paint.aoMap = sm.aoMap;
        mat = paint;
      } else if (/Transperent/.test(sm.name) && !/Headlights_Glass/.test(src.name)) mat = glass;
      else if (sm.transparent) {
        const c = sm.clone();
        c.transparent = false;
        c.alphaTest = 0.4;
        mat = c;
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mat !== glass;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const w = /WheelStock_(F|R)(L|R)/.exec(src.name);
      if (w) {
        // spin about the axle: move the wheel's own centre to its pivot
        geo.computeBoundingBox();
        const c = geo.boundingBox!.getCenter(new THREE.Vector3());
        geo.translate(-c.x, -c.y, -c.z);
        const pivot = new THREE.Group();
        pivot.rotation.order = "YXZ";
        pivot.position.copy(c);
        pivot.add(mesh);
        root.add(pivot);
        wheels.push({ pivot, front: w[1] === "F", r: Math.max(0.2, c.y) });
      } else root.add(mesh);
    });
    return { root, wheels };
  }, [scene, color]);
}

const _f = new THREE.Vector3();
/** A car that follows a pose every frame. */
export function CarModel({ pose, color, label }: { pose: () => Pose; color: string; label?: string }) {
  const g = useRef<THREE.Group>(null);
  const tag = useRef<HTMLDivElement>(null);
  const lamps = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff6dc" }), []);
  const tail = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff2b2b" }), []);
  const car = useRef<ReturnType<typeof useHatch> | null>(null);
  const prev = useRef({ p: new THREE.Vector3(), yaw: 0, spin: 0, steer: 0, init: false });
  useFrame((_, dt) => {
    const o = g.current;
    if (!o) return;
    const p = pose();
    o.visible = p.on;
    if (tag.current) tag.current.style.display = p.on ? "" : "none"; // (labels live in the DOM and ignore 3D visibility)
    if (!p.on) return;
    o.position.copy(p.p);
    o.quaternion.copy(p.q);
    // wheels: roll with the distance travelled, front ones turn with the steering
    const pr = prev.current;
    _f.set(0, 0, 1).applyQuaternion(p.q);
    const yaw = Math.atan2(_f.x, _f.z);
    if (pr.init && dt > 0) {
      const moved = (p.p.x - pr.p.x) * _f.x + (p.p.z - pr.p.z) * _f.z;
      const speed = p.speed ?? moved / dt;
      let dy = yaw - pr.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const want = p.steer ?? (Math.abs(speed) > 0.5 ? Math.max(-0.5, Math.min(0.5, Math.atan((-dy / dt) * 2.6 / speed))) : pr.steer);
      pr.steer += (want - pr.steer) * Math.min(1, dt * 8);
      pr.spin += (Math.abs(moved) < 20 ? moved : 0) / 0.33;
      for (const w of car.current?.wheels ?? []) {
        w.pivot.rotation.x = pr.spin * (0.33 / w.r);
        w.pivot.rotation.y = w.front ? -pr.steer : 0;
      }
    }
    pr.p.copy(p.p);
    pr.yaw = yaw;
    pr.init = true;
    if (lamps.current) lamps.current.visible = S.night > 0.35 || S.murk > 0.5;
    if (tag.current && label) {
      const d = camera.position.distanceTo(o.position);
      tag.current.textContent = `${label} · ${d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(1) + " km"}`;
    }
  });
  return (
    <group ref={g} visible={false}>
      <Suspense fallback={null}>
        <Hatch color={color} onReady={(c) => (car.current = c)} />
      </Suspense>
      <group ref={lamps}>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.68, 1.74]} scale={[1.6, 0.7, 0.5]} material={glow}>
            <sphereGeometry args={[0.07, 10, 8]} />
          </mesh>
        ))}
        {[-0.63, 0.63].map((x) => (
          <mesh key={x} position={[x, 0.86, -1.78]} scale={[1.2, 1.4, 0.5]} material={tail}>
            <sphereGeometry args={[0.06, 10, 8]} />
          </mesh>
        ))}
      </group>
      {label && (
        <Html position={[0, 2.2, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div ref={tag} className="sk-tag" style={{ display: "none" }}>
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
function Hatch({ color, onReady }: { color: string; onReady: (c: ReturnType<typeof useHatch>) => void }) {
  const c = useHatch(color);
  useEffect(() => void onReady(c), [c, onReady]);
  return <primitive object={c.root} />;
}

/** One of you, sitting in a train seat (a simple figure in your colour). */
export function Rider({ pose, color, label }: { pose: () => Pose; color: string; label?: string }) {
  const g = useRef<THREE.Group>(null);
  const tag = useRef<HTMLDivElement>(null);
  const mats = useMemo(
    () => ({
      cloth: new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
      skin: new THREE.MeshStandardMaterial({ color: "#c58c64", roughness: 0.7 }),
      hair: new THREE.MeshStandardMaterial({ color: "#1d1512", roughness: 0.9 }),
      jeans: new THREE.MeshStandardMaterial({ color: "#2b3c5c", roughness: 0.85 }),
    }),
    [color]
  );
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const p = pose();
    o.visible = p.on;
    if (tag.current) tag.current.style.display = p.on ? "" : "none";
    if (!p.on) return;
    o.position.copy(p.p);
    o.quaternion.copy(p.q);
  });
  return (
    <group ref={g} visible={false}>
      {/* (origin = seat cushion) */}
      <mesh position={[0, 0.36, -0.08]} material={mats.cloth}>
        <capsuleGeometry args={[0.17, 0.36, 4, 10]} />
      </mesh>
      <mesh position={[0, 0.84, -0.06]} material={mats.skin}>
        <sphereGeometry args={[0.11, 16, 12]} />
      </mesh>
      <mesh position={[0, 0.88, -0.08]} material={mats.hair} scale={[1.05, 0.9, 1.08]}>
        <sphereGeometry args={[0.112, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>
      {[-0.09, 0.09].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.08, 0.16]} rotation={[Math.PI / 2, 0, 0]} material={mats.jeans}>
            <capsuleGeometry args={[0.065, 0.3, 4, 8]} />
          </mesh>
          <mesh position={[x, -0.18, 0.36]} material={mats.jeans}>
            <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
          </mesh>
          <mesh position={[x * 2.1, 0.42, 0.04]} rotation={[0.9, 0, 0]} material={mats.cloth}>
            <capsuleGeometry args={[0.045, 0.3, 4, 8]} />
          </mesh>
        </group>
      ))}
      {label && (
        <Html position={[0, 1.25, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div ref={tag} className="sk-tag" style={{ display: "none" }}>
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
