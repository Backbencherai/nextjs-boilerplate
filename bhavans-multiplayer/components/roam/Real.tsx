"use client";
/* Real assets: CC0 skies, textures and furniture from Poly Haven, and CC-BY animated dinosaurs, trees and vehicles
   from Sketchfab (credits in /credits). Helpers to load, size, animate and instance them. */
import { useAnimations, useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { leafAlpha } from "./shaderChain";

export const SF = (n: string) => `/models/sf/${n}.glb`;
export const PH = (n: string) => `/models/ph/${n}.glb`;
const useModel = (url: string) => useGLTF(url, "/draco/");

/**
 * Plain float copies of a geometry's attributes. Compressed models store positions as normalised 16-bit
 * integers (scaled by the node), so baking a transform straight into them would clamp everything to ±1.
 */
export function toFloat(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    if (!("isInterleavedBufferAttribute" in a && a.isInterleavedBufferAttribute) && a.array instanceof Float32Array && !a.normalized) continue;
    const n = a.count;
    const sz = a.itemSize;
    const out = new Float32Array(n * sz);
    for (let i = 0; i < n; i++) {
      out[i * sz] = a.getX(i);
      if (sz > 1) out[i * sz + 1] = a.getY(i);
      if (sz > 2) out[i * sz + 2] = a.getZ(i);
      if (sz > 3) out[i * sz + 3] = a.getW(i);
    }
    g.setAttribute(name, new THREE.BufferAttribute(out, sz));
  }
  return g;
}

/** Size a scene: fit its height (or its length) to a target and stand it on the ground, centred. */
function fitScene(obj: THREE.Object3D, opts: { height?: number; length?: number }) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  let s = 1;
  if (opts.height) s = opts.height / Math.max(1e-6, size.y);
  else if (opts.length) s = opts.length / Math.max(1e-6, Math.max(size.x, size.z));
  return { s, offset: new THREE.Vector3(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s) };
}

function prep(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false; // skinned bounds are unreliable once animated
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mt of mats as THREE.MeshStandardMaterial[]) {
      if (mt.transparent || mt.alphaTest > 0 || /leaf|leaves|foliage|atlas|branch/i.test(mt.name)) {
        mt.alphaTest = Math.max(0.45, mt.alphaTest);
        mt.transparent = false;
        mt.depthWrite = true;
        mt.side = THREE.DoubleSide;
      }
    }
  });
}

/**
 * A real model: auto-sized (unless `fit` is false, for assets already in metres), optional clip that plays in a loop.
 * `clip` is matched loosely against the model's animation names (e.g. "run", "walk", "fly").
 */
export function RealModel({ url, height, length, clip, speed = 1, yaw = 0, fit = true, paint, ...rest }: { url: string; height?: number; length?: number; clip?: string; speed?: number; yaw?: number; fit?: boolean; paint?: (mesh: THREE.Mesh) => void } & React.ComponentProps<"group">) {
  const { scene, animations } = useModel(url);
  const holder = useRef<THREE.Group>(null);
  const { model, s, offset } = useMemo(() => {
    const m = animations.length ? skClone(scene) : scene.clone(true);
    prep(m);
    // repaint a copy of the materials (the cached originals stay untouched)
    if (paint)
      m.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map((x) => x.clone()) : mesh.material.clone();
        paint(mesh);
      });
    // measure in the pose it will actually move in, not the T-pose
    let mixer: THREE.AnimationMixer | null = null;
    if (fit && animations.length) {
      const want = (clip ?? "").toLowerCase();
      const a = animations.find((x) => x.name.toLowerCase() === want) ?? animations.find((x) => want && x.name.toLowerCase().includes(want)) ?? animations[0];
      mixer = new THREE.AnimationMixer(m);
      mixer.clipAction(a).play();
      mixer.update(0.05);
      m.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && ((o as unknown as { boundingBox: THREE.Box3 | null }).boundingBox = null)));
    }
    const f = fit ? fitScene(m, { height, length }) : { s: 1, offset: new THREE.Vector3() };
    if (mixer) {
      mixer.stopAllAction();
      mixer.uncacheRoot(m);
    }
    return { model: m, ...f };
  }, [scene, animations, height, length, fit]); // eslint-disable-line react-hooks/exhaustive-deps
  const { actions, names } = useAnimations(animations, holder);
  const cur = useRef("");
  useEffect(() => {
    if (!clip || !names.length) return;
    const want = clip.toLowerCase();
    const name = names.find((n) => n.toLowerCase() === want) ?? names.find((n) => n.toLowerCase().includes(want)) ?? names[0];
    if (cur.current === name) return;
    const prev = cur.current ? actions[cur.current] : null;
    const next = actions[name];
    next?.reset().fadeIn(0.3).play();
    if (next) next.timeScale = speed;
    prev?.fadeOut(0.3);
    cur.current = name;
  }, [clip, names, actions, speed]);
  return (
    <group {...rest}>
      <group rotation={[0, yaw, 0]}>
        <group ref={holder} scale={s} position={offset}>
          <primitive object={model} />
        </group>
      </group>
    </group>
  );
}

export type RealPart = { name: string; geo: THREE.BufferGeometry; mat: THREE.Material; leaves: boolean };
/** Every mesh of a static model baked into one space and sized, ready for InstancedMesh. */
export function useRealParts(url: string, size: { height?: number; length?: number }, yaw = 0, squash = 1): RealPart[] {
  const { scene } = useModel(url);
  return useMemo(() => {
    const root = scene.clone(true);
    const { s, offset } = fitScene(root, size);
    const base = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeScale(1, squash, 1)).multiply(new THREE.Matrix4().makeTranslation(offset.x, offset.y, offset.z)).multiply(new THREE.Matrix4().makeScale(s, s, s));
    root.updateMatrixWorld(true);
    const out: RealPart[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const geo = toFloat(m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(base, m.matrixWorld));
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const src of mats as THREE.MeshStandardMaterial[]) {
        const mt = src.clone();
        const leaves = mt.transparent || mt.alphaTest > 0 || /leaf|leaves|foliage|atlas|tree_2|frond/i.test(mt.name);
        if (leaves) {
          mt.alphaTest = 0.45;
          mt.transparent = false;
          mt.side = THREE.DoubleSide;
          leafAlpha(mt);
        }
        out.push({ name: m.name + out.length, geo, mat: mt, leaves });
        break; // glTF primitives arrive as one mesh per material
      }
    });
    return out;
  }, [scene, size.height, size.length, yaw, squash]); // eslint-disable-line react-hooks/exhaustive-deps
}

/* ───────── skies: real HDR photographs light and surround the world ───────── */
export type SkyKind = "day" | "cloudy" | "sunset" | "night";
type Hdr = { tex: THREE.DataTexture; env: THREE.Texture | null; horizon: THREE.Color; sun: number | null };
const hdrs = new Map<string, Promise<Hdr>>();
const MOBILE_HDR = typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || innerWidth < 760);
function loadHdr(kind: SkyKind): Promise<Hdr> {
  const file = kind === "day" && MOBILE_HDR ? "day_1k" : kind;
  let p = hdrs.get(file);
  if (!p) {
    p = new RGBELoader().loadAsync(`/hdri/${file}.hdr`).then((tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const { width: W, height: H, data } = tex.image as { width: number; height: number; data: Uint16Array | Float32Array };
      const st = data.length / (W * H);
      const f = (i: number) => (data instanceof Float32Array ? data[i] : THREE.DataUtils.fromHalfFloat(data[i]));
      // the colour just above the horizon: distant fog fades into it so the city meets the photo seamlessly
      const horizon = new THREE.Color(0, 0, 0);
      let n = 0;
      for (let r = Math.floor(H * 0.44); r < Math.floor(H * 0.485); r++)
        for (let c = 0; c < W; c += 4) {
          const i = (r * W + c) * st;
          horizon.r += f(i);
          horizon.g += f(i + 1);
          horizon.b += f(i + 2);
          n++;
        }
      horizon.multiplyScalar(1 / Math.max(1, n));
      // where the sun is in the photo (brightest pixel above the horizon)
      let best = 0;
      let sun: number | null = null;
      for (let r = 0; r < H / 2; r += 2)
        for (let c = 0; c < W; c += 2) {
          const i = (r * W + c) * st;
          const l = f(i) + f(i + 1) + f(i + 2);
          if (l > best) {
            best = l;
            const phi = ((c + 0.5) / W - 0.5) * Math.PI * 2;
            sun = Math.atan2(Math.cos(phi), Math.sin(phi)); // azimuth measured from +z towards +x
          }
        }
      if (best < 30) sun = null; // overcast or night: no sun disc to line up
      return { tex, env: null, horizon, sun };
    });
    hdrs.set(file, p);
  }
  return p;
}

/** Three.js ACES filmic tone mapping, so we can predict how a sky colour ends up on screen. */
function aces(c: THREE.Color, exposure = 1) {
  const v = [c.r, c.g, c.b].map((x) => (x * exposure) / 0.6);
  const i = [0.59719 * v[0] + 0.35458 * v[1] + 0.04823 * v[2], 0.076 * v[0] + 0.90834 * v[1] + 0.01566 * v[2], 0.0284 * v[0] + 0.13383 * v[1] + 0.83777 * v[2]];
  const t = i.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
  const o = [1.60475 * t[0] - 0.53108 * t[1] - 0.07367 * t[2], -0.10208 * t[0] + 1.10813 * t[1] - 0.00605 * t[2], -0.00327 * t[0] - 0.07276 * t[1] + 1.07602 * t[2]];
  return new THREE.Color(...(o.map((x) => Math.min(1, Math.max(0, x))) as [number, number, number]));
}

/**
 * A real sky photograph (Poly Haven HDRI) as the background and the light that reflects off everything.
 * Turned so its sun sits where the game's sun is, and it reports the horizon colour for the fog.
 */
export function SkyHDR({ kind, intensity = 1, sunAt, fallback, post = false, onReady }: { kind: SkyKind; intensity?: number; sunAt: [number, number, number]; fallback: string; post?: boolean; onReady?: (fog: THREE.Color | null) => void }) {
  const { gl, scene } = useThree();
  const [hdr, setHdr] = useState<Hdr | null>(null);
  const mine = useRef<{ bg: unknown; env: unknown }>({ bg: null, env: null });
  useEffect(() => {
    let live = true;
    loadHdr(kind)
      .then((h) => live && setHdr(h))
      .catch(() => live && onReady?.(null));
    return () => {
      live = false;
    };
  }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sc = scene as THREE.Scene & { backgroundIntensity: number; environmentIntensity: number; backgroundRotation: THREE.Euler; environmentRotation: THREE.Euler };
    if (!hdr) {
      // until the photo arrives: a plain sky colour and soft studio reflections
      if (!roomEnv) {
        const pm = new THREE.PMREMGenerator(gl);
        roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        pm.dispose();
      }
      scene.background = new THREE.Color(fallback);
      scene.environment = roomEnv;
      mine.current = { bg: scene.background, env: roomEnv };
      sc.environmentIntensity = kind === "night" ? 0.15 : 0.45;
      sc.environmentRotation.set(0, 0, 0);
      return;
    }
    if (!hdr.env) {
      const pm = new THREE.PMREMGenerator(gl);
      hdr.env = pm.fromEquirectangular(hdr.tex).texture;
      pm.dispose();
    }
    scene.background = hdr.tex;
    scene.environment = hdr.env;
    mine.current = { bg: hdr.tex, env: hdr.env };
    sc.backgroundIntensity = intensity;
    sc.environmentIntensity = (kind === "night" ? 0.5 : 0.55) * Math.max(0.35, intensity);
    const turn = hdr.sun == null ? 0 : Math.atan2(sunAt[0], sunAt[2]) - hdr.sun;
    sc.backgroundRotation.set(0, turn, 0);
    sc.environmentRotation.set(0, turn, 0);
    const horizon = hdr.horizon.clone().multiplyScalar(intensity);
    // With the post-processing lens the fog is tone mapped together with the sky, so it takes the raw horizon colour;
    // without it, fog is added after the renderer's tone mapping, so it takes the colour the sky ends up as on screen.
    if (post) onReady?.(horizon);
    else {
      const a = aces(horizon, gl.toneMappingExposure);
      onReady?.(new THREE.Color().setRGB(a.r, a.g, a.b, THREE.SRGBColorSpace));
    }
  }, [hdr, gl, scene, intensity, kind, fallback, post, sunAt[0], sunAt[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      // only clear what this sky put there (the apartment sets its own background as it mounts)
      if (scene.background === mine.current.bg) scene.background = null;
      if (scene.environment === mine.current.env) scene.environment = null;
    },
    [scene]
  );
  return null;
}
let roomEnv: THREE.Texture | null = null;

/* ───────── ground textures (Poly Haven, CC0) ───────── */
const texCache = new Map<string, THREE.Texture>();
export function groundTex(name: "asphalt" | "grass" | "sand" | "paving" | "dirt" | "sandstone" | "marble", kind: "diff" | "nor", repeat: number, repeatY = repeat) {
  const key = `${name}_${kind}_${repeat}_${repeatY}`;
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.TextureLoader().load(`/tex/${name}_${kind}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeatY);
    t.anisotropy = 8;
    if (kind === "diff") t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
}

useGLTF.preload(SF("pine"), "/draco/");
useGLTF.preload(SF("palm"), "/draco/");
useGLTF.preload(SF("sedan"), "/draco/");
