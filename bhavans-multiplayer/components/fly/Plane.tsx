"use client";
/*
 * A plane as you see it: the real model (Sketchfab, CC-BY) painted in your colour, a spinning propeller
 * that blurs into a disc as the engine winds up, navigation lights (red left, green right, white tail),
 * double-flash wingtip strobes, a red beacon, a landing light at night, the wing-wiggle wave and a name tag.
 */
import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FLAG, type PlaneKind } from "@/lib/couple/types";
import { PLANES } from "./flight";
import { S } from "./state";

export interface PlaneView {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  th: number;
  f: number;
  visible: boolean;
  waveAt: number;
}
export const newView = (): PlaneView => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), th: 0, f: 0, visible: false, waveAt: -99 });

export type Fitted = { obj: THREE.Group; gearH: number; height: number; nose: number; tail: number; half: number };

let glowTex: THREE.Texture | null = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.15, "rgba(255,255,255,0.85)");
  gr.addColorStop(0.4, "rgba(255,255,255,0.2)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
let propTex: THREE.Texture | null = null;
function propBlur() {
  if (propTex) return propTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  // two faint blurred blades and a bright tip ring, like a real prop on camera
  for (let k = 0; k < 2; k++) {
    g.save();
    g.translate(64, 64);
    g.rotate(k * Math.PI);
    const gr = g.createLinearGradient(0, -10, 0, 10);
    gr.addColorStop(0, "rgba(30,30,30,0)");
    gr.addColorStop(0.5, "rgba(30,30,30,0.55)");
    gr.addColorStop(1, "rgba(30,30,30,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(4, -6);
    g.quadraticCurveTo(40, -14, 62, -4);
    g.lineTo(62, 6);
    g.quadraticCurveTo(40, 12, 4, 6);
    g.fill();
    g.restore();
  }
  g.strokeStyle = "rgba(255,230,120,0.35)";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(64, 64, 60, 0, Math.PI * 2);
  g.stroke();
  const hub = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  hub.addColorStop(0, "rgba(40,40,40,0.25)");
  hub.addColorStop(1, "rgba(40,40,40,0.08)");
  g.fillStyle = hub;
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  propTex = new THREE.CanvasTexture(c);
  propTex.colorSpace = THREE.SRGBColorSpace;
  return propTex;
}

/** Load a plane, turn it nose-forward (+z), size it to its real wingspan and centre it. */
export function useFittedPlane(kind: PlaneKind, livery: string): Fitted {
  const spec = PLANES[kind];
  const { scene } = useGLTF(spec.url, "/draco/");
  const fitted = useMemo(() => {
    const root = scene.clone(true);
    const inner = new THREE.Group();
    inner.rotation.y = spec.yaw;
    inner.add(root);
    const outer = new THREE.Group();
    outer.add(inner);
    outer.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(outer);
    let size = box.getSize(new THREE.Vector3());
    const s = spec.span / Math.max(size.x, size.z);
    inner.scale.setScalar(s);
    outer.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(outer);
    size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    inner.position.sub(c);
    const tint = new THREE.Color(livery);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
        const mt = (x as THREE.MeshStandardMaterial).clone();
        if ("metalness" in mt) {
          mt.metalness = Math.min(mt.metalness, spec.metal);
          mt.roughness = Math.max(mt.roughness, 0.32);
          mt.color = mt.color.clone().lerp(tint, kind === "cessna" ? 0.5 : 0.3);
          mt.envMapIntensity = 1.2;
        }
        return mt;
      });
      m.material = Array.isArray(m.material) ? mats : mats[0];
    });
    return { obj: outer, gearH: size.y / 2 + 0.02, height: size.y, nose: size.z / 2, tail: -size.z / 2, half: spec.span / 2 };
  }, [scene, spec, livery, kind]);
  return fitted;
}

export function PlaneModel({ kind, livery, view, label, me, onFit }: { kind: PlaneKind; livery: string; view: React.RefObject<PlaneView>; label?: string; me?: boolean; onFit?: (f: Fitted) => void }) {
  const spec = PLANES[kind];
  const fit = useFittedPlane(kind, livery);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Mesh>(null);
  const blades = useRef<THREE.Group>(null);
  const strobes = useRef<THREE.Sprite[]>([]);
  const beacon = useRef<THREE.Sprite>(null);
  const navs = useRef<THREE.Sprite[]>([]);
  const land = useRef<THREE.Sprite>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const tag = useRef<HTMLDivElement>(null);
  const rpm = useRef(0);
  const spin = useRef(0);
  useEffect(() => onFit?.(fit), [fit, onFit]);
  const mats = useMemo(() => {
    const mk = (c: string) => new THREE.SpriteMaterial({ map: glow(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    return {
      red: mk("#ff2a1a"),
      green: mk("#22ff6a"),
      white: mk("#ffffff"),
      strobe: mk("#ffffff"),
      beacon: mk("#ff3020"),
      land: mk("#fff3d6"),
      prop: new THREE.MeshBasicMaterial({ map: propBlur(), transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const propY = spec.propY * fit.height;
  const wingY = spec.wingY * fit.height;
  useEffect(() => {
    if (spot.current) {
      spot.current.target.position.set(0, -12, 80);
      spot.current.add(spot.current.target);
    }
  }, []);

  useFrame(({ camera }, dt) => {
    const v = view.current;
    const g = group.current;
    if (!g || !v) return;
    g.visible = v.visible;
    if (!v.visible) return;
    g.position.copy(v.p);
    g.quaternion.copy(v.q);
    const t = S.time;
    // the wave: a happy wing wiggle
    if (body.current) {
      const w = t - v.waveAt;
      body.current.rotation.z = w >= 0 && w < 2.2 ? Math.sin(w * 9) * 0.38 * Math.sin((w / 2.2) * Math.PI) : 0;
    }
    // engine: the prop winds up with the throttle
    const target = v.f & FLAG.crashed ? 0 : 0.18 + v.th * 0.82;
    rpm.current += (target - rpm.current) * Math.min(1, dt * 2);
    spin.current += rpm.current * dt * 60;
    if (disc.current) {
      disc.current.rotation.z = spin.current * 0.37;
      mats.prop.opacity = Math.min(1, rpm.current * 1.6);
    }
    if (blades.current) {
      blades.current.rotation.z = spin.current;
      blades.current.visible = rpm.current < 0.32;
    }
    // lights: nav lights steady, strobes double-flash, beacon pulses; brighter as it gets dark
    const n = S.pal?.night ?? 0;
    const dim = 0.35 + n * 0.65;
    const ph = (t * 0.9) % 1;
    const strobe = ph < 0.04 || (ph > 0.12 && ph < 0.16) ? 1 : 0;
    const dist = camera.position.distanceTo(g.position);
    const grow = Math.max(1, dist / 90); // stay visible as a point of light from far away
    for (const s of navs.current) if (s) s.scale.setScalar(0.9 * grow * dim);
    for (const s of strobes.current) if (s) s.scale.setScalar(strobe * (1.5 + n * 0.5) * Math.max(1, dist / 80));
    if (beacon.current) beacon.current.scale.setScalar((0.6 + 0.4 * Math.sin(t * 6.3)) * 1.6 * grow * (Math.sin(t * 6.3) > 0.2 ? 1 : 0.05));
    const lights = !!(v.f & FLAG.lights) || n > 0.4;
    if (land.current) land.current.scale.setScalar(lights ? 2.6 * grow : 0.001);
    if (spot.current) spot.current.intensity = me && lights ? 900 * (0.3 + n) : 0;
    if (tag.current && label) {
      tag.current.textContent = `${label} · ${dist < 1000 ? Math.round(dist) + " m" : (dist / 1000).toFixed(1) + " km"}`;
    }
  });

  return (
    <group ref={group} visible={false}>
      <group ref={body}>
        <primitive object={fit.obj} />
        <mesh ref={disc} position={[0, propY, fit.nose + 0.12]} material={mats.prop}>
          <circleGeometry args={[spec.propR, 32]} />
        </mesh>
        <group ref={blades} position={[0, propY, fit.nose + 0.1]}>
          <mesh>
            <boxGeometry args={[spec.propR * 2, 0.14, 0.04]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.6} />
          </mesh>
        </group>
        {/* red = left wing (+x), green = right wing (-x), white = tail */}
        <sprite ref={(el) => void (el && (navs.current[0] = el))} material={mats.red} position={[fit.half - 0.1, wingY, 0.1]} />
        <sprite ref={(el) => void (el && (navs.current[1] = el))} material={mats.green} position={[-fit.half + 0.1, wingY, 0.1]} />
        <sprite ref={(el) => void (el && (navs.current[2] = el))} material={mats.white} position={[0, 0.15 * fit.height, fit.tail + 0.05]} />
        <sprite ref={(el) => void (el && (strobes.current[0] = el))} material={mats.strobe} position={[fit.half - 0.05, wingY, -0.15]} />
        <sprite ref={(el) => void (el && (strobes.current[1] = el))} material={mats.strobe} position={[-fit.half + 0.05, wingY, -0.15]} />
        <sprite ref={beacon} material={mats.beacon} position={[0, fit.height / 2 + 0.05, fit.tail * 0.35]} />
        <sprite ref={land} material={mats.land} position={[fit.half * 0.35, wingY - 0.15, 0.6]} />
        {me && <spotLight ref={spot} position={[0, 0, fit.nose]} angle={0.38} penumbra={0.6} distance={520} decay={1.4} color="#fff1d6" />}
      </group>
      {label && (
        <Html position={[0, fit.height + 2.2, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div ref={tag} className="sk-tag">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
