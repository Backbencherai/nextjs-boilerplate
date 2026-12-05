"use client";
/*
 * The town up close: buildings modelled in Blender (apartment blocks with balconies, chajja sunshades, window grilles,
 * AC boxes, shopfronts with shutters and painted signs, stair towers with black water tanks on the roof; flat- and
 * tile-roofed houses; glass towers), drawn as one instanced mesh per model. Each block gets its own paint colour over
 * real plaster, with concrete slabs, metal shutters and clay tiles (Poly Haven, CC0), ambient occlusion baked in
 * Blender's Cycles, monsoon streaks and grime near the ground, curtains in some windows, and lights that come on one
 * window at a time as the evening falls. Beyond a few hundred metres the plain blocks in Places take over.
 */
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { toFloat } from "@/components/roam/Real";
import { VARIANTS, groundAt, type Building, type Grid } from "./world";
import { S } from "./state";

const TOWN_URL = "/models/town/town.glb";
/** Material slots, in the generator's order (the shader picks colour, texture and finish by this index). */
const SLOTS = ["paint", "accent", "trim", "glass", "frame", "metal", "tank", "shutter", "sign", "dark", "tile", "cwall"];
/** House paints you see on Indian streets: whites and creams, sunny yellows, peach, salmon, sky blue, mint. */
// house paints: plenty of whites and creams, plus the ochres, salmons, mints and sky blues of a real town
const PAINT = ["#f3ede2", "#efe2c4", "#f2d38f", "#e9b48f", "#de9a83", "#b9d3db", "#b8d4ad", "#f4f1ea", "#e3c3b5", "#d8cdb5", "#e2b56e", "#a9c3dd", "#efd77e", "#cfc9bf", "#e7a3a8", "#9fcbbf"];

/** Where the detailed models stand: the plain far blocks hide inside this circle. */
export const townNear = { c: { value: new THREE.Vector2(1e9, 1e9) }, r: { value: 0 } };

const texCache = new Map<string, THREE.Texture>();
function tex(url: string, srgb: boolean) {
  let t = texCache.get(url);
  if (!t) {
    t = new THREE.TextureLoader().load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(url, t);
  }
  return t;
}

const HEAD = /* glsl */ `
varying float vMat;
varying vec3 vTint;
varying vec3 vTint2;
varying float vSeed;
varying float vLy;
varying vec2 vUv0;
`;
const FS_HEAD = /* glsl */ `
uniform sampler2D tConc;
uniform sampler2D tShut;
uniform sampler2D tTile;
uniform sampler2D tTileN;
uniform float uNight;
float twH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float twN(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(twH(i), twH(i + vec2(1.0, 0.0)), f.x), mix(twH(i + vec2(0.0, 1.0)), twH(i + vec2(1.0, 1.0)), f.x), f.y);
}
// paint, accent, trim, glass, frame, metal, tank, shutter, sign, dark, tile, curtain wall
const vec3 BCOL[12] = vec3[12](vec3(1.0), vec3(1.0), vec3(0.8, 0.79, 0.76), vec3(0.045, 0.05, 0.06), vec3(0.86, 0.86, 0.84), vec3(0.52, 0.54, 0.57),
  vec3(0.035, 0.035, 0.04), vec3(1.0), vec3(1.0), vec3(0.03, 0.03, 0.035), vec3(1.0), vec3(0.15, 0.2, 0.26));
const float RGH[12] = float[12](0.9, 0.86, 0.92, 0.05, 0.45, 0.4, 0.55, 0.55, 0.5, 0.9, 0.78, 0.06);
const float MTL[12] = float[12](0.0, 0.0, 0.0, 0.3, 0.0, 0.7, 0.0, 0.45, 0.0, 0.0, 0.0, 0.65);
`;

function townMaterial() {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex("/tex/town/plaster_diff.webp", true),
    normalMap: tex("/tex/town/plaster_nor.webp", false),
    roughness: 1,
    metalness: 0,
  });
  const ao = new THREE.TextureLoader().load("/models/town/town_ao.webp");
  ao.flipY = false; // (glTF texture coordinates)
  ao.channel = 1;
  m.aoMap = ao;
  m.aoMapIntensity = 1;
  const night = { value: 0 };
  m.userData.night = night;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tConc = { value: tex("/tex/town/concrete_diff.webp", true) };
    sh.uniforms.tShut = { value: tex("/tex/town/shutter_diff.webp", true) };
    sh.uniforms.tTile = { value: tex("/tex/town/tiles_diff.webp", true) };
    sh.uniforms.tTileN = { value: tex("/tex/town/tiles_nor.webp", false) };
    sh.uniforms.uNight = night;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aMat;\n" + HEAD).replace(
      "#include <color_vertex>",
      /* glsl */ `
      vMat = aMat;
      vUv0 = uv;
      vLy = position.y;
      vColor = vec3(1.0);
      #ifdef USE_COLOR
        vColor *= color.rgb;
      #endif
      vTint = vec3(1.0);
      vSeed = 0.37;
      #ifdef USE_INSTANCING
        vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      #endif
      #ifdef USE_INSTANCING_COLOR
        vTint = instanceColor.rgb;
      #endif
      // balcony parapets and bands: maroon, ochre, teal, grey, white, brick or olive
      int ai = int(vSeed * 7.0);
      vTint2 = ai == 0 ? vec3(0.5, 0.15, 0.12) : ai == 1 ? vec3(0.78, 0.52, 0.24) : ai == 2 ? vec3(0.22, 0.43, 0.45) : ai == 3 ? vec3(0.6, 0.6, 0.58)
        : ai == 4 ? vec3(0.94, 0.92, 0.87) : ai == 5 ? vec3(0.68, 0.3, 0.22) : vec3(0.45, 0.52, 0.33);`
    );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + HEAD + FS_HEAD)
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
      int bm = int(vMat + 0.5);
      float cellH = twH(floor(vUv0 / vec2(1.7, 3.1)) + vSeed * 37.0);
      vec3 bc = BCOL[bm];
      if (bm <= 1) {
        // the building's paint over real plaster, streaked by the monsoons and grubby near the street
        float l = dot(texture2D(map, vUv0 * 0.5).rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.645;
        bc = (bm == 0 ? vTint : vTint2) * mix(1.0, l, 0.8);
        float st = twN(vec2(vUv0.x * 1.6, vLy * 0.05 + vSeed * 9.0)) * twN(vec2(vUv0.x * 7.0, vLy * 0.35));
        bc *= 1.0 - smoothstep(0.22, 0.68, st) * (0.16 + vSeed * 0.22);
        bc *= mix(0.7, 1.0, smoothstep(-0.5, 2.4, vLy));
      } else if (bm == 2) {
        bc *= mix(vec3(1.0), texture2D(tConc, vUv0 * 0.3333).rgb / 0.515, 0.8);
      } else if (bm == 7) {
        bc = texture2D(tShut, vUv0 * 0.5).rgb * mix(vec3(1.0), vTint2 * 1.4, 0.35);
      } else if (bm == 10) {
        bc = texture2D(tTile, vUv0 * 0.25).rgb * 1.3;
      } else if (bm == 3) {
        bc = mix(bc, vec3(0.45, 0.38, 0.3), step(0.74, cellH) * 0.65); // some curtains drawn
      }
      diffuseColor.rgb *= bc;`
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = RGH[bm];")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = MTL[bm];")
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 mapN = vec3(0.0, 0.0, 1.0);
        if (bm <= 2) {
          mapN = texture2D(normalMap, vNormalMapUv * (bm == 2 ? 0.3333 : 0.5)).xyz * 2.0 - 1.0;
          mapN.xy *= bm == 2 ? 0.45 : 0.6;
        } else if (bm == 10) {
          mapN = texture2D(tTileN, vNormalMapUv * 0.25).xyz * 2.0 - 1.0;
        }
        normal = normalize(tbn * mapN);
      #endif`
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
      if (bm == 3 || bm == 11) {
        // lights come on window by window (offices floor by floor) as the evening deepens
        float h = bm == 3 ? cellH : twH(floor(vUv0 / vec2(3.0, 3.8)) + vSeed * 53.0);
        float on = step(0.4 + 0.35 * (1.0 - uNight), h);
        vec3 lamp = h > 0.82 ? vec3(0.8, 0.88, 1.0) : vec3(1.0, 0.7, 0.4);
        totalEmissiveRadiance += lamp * on * uNight * (bm == 3 ? 1.6 : 1.1);
      } else if (bm == 8) {
        totalEmissiveRadiance += vColor * uNight * 0.9; // shop signs
      }`
      )
      .replace(
        "#include <aomap_fragment>",
        /* glsl */ `#include <aomap_fragment>
      #ifdef USE_AOMAP
        reflectedLight.directDiffuse *= mix(1.0, ambientOcclusion, 0.55);
      #endif`
      );
  };
  m.customProgramCacheKey = () => "sky2-town-real";
  return m;
}

/** One geometry per model, with the material slot of every vertex in `aMat`. */
function useTownGeos() {
  const { scene } = useGLTF(TOWN_URL, "/draco/");
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const parts: THREE.BufferGeometry[][] = VARIANTS.map(() => []);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      let v = -1;
      for (let p: THREE.Object3D | null = mesh; p && v < 0; p = p.parent) v = VARIANTS.findIndex((x) => x.n === p!.name);
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material;
      const slot = SLOTS.indexOf(mat.name.replace(/[._]\d+$/, ""));
      if (v < 0 || slot < 0) return;
      const src = toFloat(mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld);
      const geo = new THREE.BufferGeometry();
      for (const name of ["position", "normal", "uv", "uv1"]) {
        const a = src.getAttribute(name);
        if (a) geo.setAttribute(name, a);
      }
      const n = src.getAttribute("position").count;
      const col = src.getAttribute("color");
      const c3 = new Float32Array(n * 3).fill(1);
      if (col) for (let i = 0; i < n; i++) (c3[i * 3] = col.getX(i)), (c3[i * 3 + 1] = col.getY(i)), (c3[i * 3 + 2] = col.getZ(i));
      geo.setAttribute("color", new THREE.BufferAttribute(c3, 3));
      geo.setAttribute("aMat", new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
      if (src.index) geo.setIndex(src.index);
      parts[v].push(geo);
    });
    return parts.map((list) => (list.length ? mergeGeometries(list) : null));
  }, [scene]);
}

/** The nearest few hundred buildings as real models; refilled whenever you've moved a little. */
export function TownNear({ g, list, cap, radius }: { g: Grid; list: Building[]; cap: number; radius: number }) {
  const geos = useTownGeos();
  const mat = useMemo(townMaterial, []);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const counts = useMemo(() => VARIANTS.map((_, i) => Math.max(1, list.filter((b) => b.v === i).length)), [list]);
  const last = useRef(new THREE.Vector3(1e9, 0, 1e9));
  const { camera } = useThree();
  useEffect(() => () => void (townNear.r.value = 0), []);
  useEffect(() => () => (mat.dispose(), geos.forEach((g2) => g2?.dispose())), [mat, geos]);
  useFrame(() => {
    (mat.userData.night as { value: number }).value = Math.min(1, (S.pal?.night ?? 0) * 1.5 + S.cloud * 0.15);
    const cp = camera.position;
    if (Math.hypot(cp.x - last.current.x, cp.z - last.current.z) < 30) return;
    last.current.copy(cp);
    const near: [Building, number][] = [];
    const r2 = radius * radius;
    for (const b of list) {
      const d = (b.x - cp.x) ** 2 + (b.z - cp.z) ** 2;
      if (d < r2) near.push([b, d]);
    }
    let R = radius;
    if (near.length > cap) {
      near.sort((a, b) => a[1] - b[1]);
      R = Math.sqrt(near[cap][1]) - 0.01;
      near.length = cap;
    }
    const fill = VARIANTS.map(() => 0);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const pos = new THREE.Vector3();
    const col = new THREE.Color();
    for (const [b] of near) {
      const im = refs.current[b.v];
      if (!im) continue;
      const k = fill[b.v]++;
      m4.compose(pos.set(b.x, groundAt(g, b.x, b.z), b.z), q.setFromAxisAngle(_Y, -b.rot), one);
      im.setMatrixAt(k, m4);
      im.setColorAt(k, col.set(PAINT[Math.floor(b.color * PAINT.length) % PAINT.length]));
    }
    refs.current.forEach((im, i) => {
      if (!im) return;
      im.count = fill[i];
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
    });
    townNear.c.value.set(cp.x, cp.z);
    townNear.r.value = R;
  });
  return (
    <>
      {geos.map((geo, i) =>
        geo ? (
          <instancedMesh
            key={i}
            ref={(el) => {
              refs.current[i] = el;
              if (el && !el.instanceColor) {
                el.setColorAt(0, new THREE.Color(1, 1, 1)); // (so the shader gets instance colours)
                el.count = 0;
                last.current.set(1e9, 0, 1e9); // (fill it on the next frame)
              }
            }}
            args={[geo, mat, counts[i]]}
            castShadow
            receiveShadow
          />
        ) : null
      )}
    </>
  );
}
const _Y = new THREE.Vector3(0, 1, 0);

useGLTF.preload(TOWN_URL, "/draco/");
