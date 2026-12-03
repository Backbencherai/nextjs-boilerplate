"use client";
/*
 * The island and the sea.
 * Terrain: one mesh, textured by real aerial photographs (Poly Haven, CC0) blended by height and slope:
 * beach sand, meadow grass, forest floor, bare rock and seasonal snow, with large-scale colour variation
 * so the tiling never shows from the air.
 * Ocean: sun glitter, a moon path on the water at night, turquoise shallows over the sand, deep blue
 * offshore, wind-driven ripples and whitecaps, and surf lapping along every beach.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { waterNormals } from "@/components/roam/Festive";
import { HALF, SIZE, slopeAt, splatAt, snowLineFor, type Grid } from "./world";
import { S } from "./state";

const texCache = new Map<string, THREE.Texture>();
export function flyTex(name: string, srgb: boolean) {
  let t = texCache.get(name);
  if (!t) {
    t = new THREE.TextureLoader().load(`/tex/fly/${name}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    texCache.set(name, t);
  }
  return t;
}

function buildTerrain(g: Grid) {
  const n = g.n;
  const w = n + 1;
  const pos = new Float32Array(w * w * 3);
  const uv = new Float32Array(w * w * 2);
  const splat = new Float32Array(w * w * 4);
  const line = snowLineFor();
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const x = -HALF + i * g.step;
      const z = -HALF + j * g.step;
      const h = g.h[k];
      pos[k * 3] = x;
      pos[k * 3 + 1] = h;
      pos[k * 3 + 2] = z;
      uv[k * 2] = i / n;
      uv[k * 2 + 1] = j / n;
      const s = splatAt(x, z, h, slopeAt(g, x, z), line);
      splat.set(s, k * 4);
    }
  const idx = new Uint32Array(n * n * 6);
  let o = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * w + i;
      const b = a + 1;
      const c = a + w;
      const d = c + 1;
      idx[o++] = a;
      idx[o++] = c;
      idx[o++] = b;
      idx[o++] = b;
      idx[o++] = c;
      idx[o++] = d;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aSplat", new THREE.BufferAttribute(splat, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function terrainMaterial() {
  const m = new THREE.MeshStandardMaterial({
    map: flyTex("grass_diff", true),
    normalMap: flyTex("grass_nor", false),
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.95,
    metalness: 0,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tSand = { value: flyTex("sand_diff", true) };
    sh.uniforms.tForest = { value: flyTex("forest_diff", true) };
    sh.uniforms.tRock = { value: flyTex("rock_diff", true) };
    sh.uniforms.tSnow = { value: flyTex("snow_diff", true) };
    sh.uniforms.nRock = { value: flyTex("rock_nor", false) };
    sh.uniforms.nSnow = { value: flyTex("snow_nor", false) };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aSplat;\nvarying vec4 vSplat;\nvarying vec3 vWP;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        vec3 wpT = (modelMatrix * vec4(position, 1.0)).xyz;
        vWP = wpT;
        vSplat = aSplat;
        vMapUv = wpT.xz / 28.0;
        vNormalMapUv = vMapUv;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tSand;\nuniform sampler2D tForest;\nuniform sampler2D tRock;\nuniform sampler2D tSnow;\nuniform sampler2D nRock;\nuniform sampler2D nSnow;\nvarying vec4 vSplat;\nvarying vec3 vWP;")
      .replace(
        "#include <map_fragment>",
        `vec4 sw = vSplat;
        float snowW = clamp(1.0 - sw.x - sw.y - sw.z - sw.w, 0.0, 1.0);
        vec2 uvA = vMapUv;
        vec2 uvB = vMapUv * 0.29 + vec2(0.37, 0.11);
        float camD = length(cameraPosition - vWP);
        float near = 1.0 - smoothstep(300.0, 2500.0, camD);
        vec3 grassC = mix(texture2D(map, uvB).rgb, texture2D(map, uvA).rgb, 0.35 + 0.4 * near);
        vec3 tex = texture2D(tSand, uvA).rgb * sw.x
                 + grassC * sw.y
                 + texture2D(tForest, uvA * 0.8).rgb * sw.z
                 + mix(texture2D(tRock, uvB * 1.4).rgb, texture2D(tRock, uvA * 0.6).rgb, 0.5) * sw.w
                 + texture2D(tSnow, uvA * 0.7).rgb * snowW;
        // big soft patches of colour (fields, dry grass, wet earth) so no tile repeats from the air
        float macro = texture2D(map, vWP.xz * 0.00045).g * 1.6 + texture2D(tRock, vWP.xz * 0.0012).r * 0.6;
        tex *= 0.72 + macro * 0.32;
        tex = mix(tex, tex * vec3(1.08, 1.02, 0.82), clamp(texture2D(tSand, vWP.xz * 0.0007).r * 1.4 - 0.5, 0.0, 1.0) * sw.y);
        diffuseColor.rgb *= tex;`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 nG = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          vec3 nR = texture2D(nRock, vNormalMapUv * 0.6).xyz * 2.0 - 1.0;
          vec3 nS = texture2D(nSnow, vNormalMapUv * 0.7).xyz * 2.0 - 1.0;
          vec3 mapN = normalize(nG * (sw.x + sw.y + sw.z) + nR * sw.w + nS * snowW + vec3(0.0, 0.0, 0.001));
          mapN.xy *= normalScale * (0.4 + 0.6 * near);
          normal = normalize(tbn * mapN);
        #endif`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = roughness - snowW * 0.25 - sw.x * 0.05;`
      );
  };
  m.customProgramCacheKey = () => "sky2-terrain";
  return m;
}

export function Terrain({ g }: { g: Grid }) {
  const geo = useMemo(() => buildTerrain(g), [g]);
  const mat = useMemo(() => terrainMaterial(), []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  return <mesh geometry={geo} material={mat} receiveShadow frustumCulled={false} />;
}

/* ───────── the sea ───────── */
const SEA_VS = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
varying vec3 vPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;
const SEA_FS = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uDepth;
uniform sampler2D uNormals;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uZen;
uniform vec3 uHor;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uSunI;
uniform vec3 uMoonDir;
uniform float uMoonI;
uniform float uNight;
uniform float uWind;
uniform vec2 uFlow;
varying vec3 vPos;
void main() {
  #include <logdepthbuf_fragment>
  vec2 duv = (vPos.xz + ${HALF.toFixed(1)}) / ${SIZE.toFixed(1)};
  float inside = step(0.0, duv.x) * step(0.0, duv.y) * step(duv.x, 1.0) * step(duv.y, 1.0);
  float depth = mix(1.0, texture2D(uDepth, clamp(duv, 0.0, 1.0)).r, inside) * 40.0;
  float sp = 0.5 + uWind;
  vec2 fl = uFlow * uTime;
  vec3 n1 = texture2D(uNormals, vPos.xz * 0.011 + fl * 0.004 * sp).xyz * 2.0 - 1.0;
  vec3 n2 = texture2D(uNormals, vPos.xz * 0.033 - vec2(fl.y, -fl.x) * 0.006 * sp).xyz * 2.0 - 1.0;
  vec3 n3 = texture2D(uNormals, vPos.xz * 0.0019 + fl * 0.0012).xyz * 2.0 - 1.0;
  float dist = length(cameraPosition - vPos);
  float fade = 1.0 - smoothstep(600.0, 9000.0, dist);
  float rough = 0.1 + uWind * 0.16;
  vec2 slope = (n1.xy + n2.xy * 0.6) * fade + n3.xy * 0.9;
  vec3 n = normalize(vec3(slope.x * rough, 1.0, slope.y * rough));
  vec3 v = normalize(cameraPosition - vPos);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(uHor, uZen, pow(clamp(r.y, 0.0, 1.0), 0.45));
  float shallow = smoothstep(0.0, 24.0, depth);
  vec3 water = mix(uShallow, uDeep, shallow);
  water *= 0.12 + 0.88 * (1.0 - uNight);
  vec3 col = mix(water, sky, fres);
  vec3 h = normalize(uSunDir + v);
  float nh = max(dot(n, h), 0.0);
  col += uSunCol * (pow(nh, 420.0) * 7.0 + pow(nh, 36.0) * 0.12) * uSunI * 0.4 * step(0.0, uSunDir.y);
  vec3 hm = normalize(uMoonDir + v);
  col += vec3(0.75, 0.8, 1.0) * pow(max(dot(n, hm), 0.0), 220.0) * 2.5 * uMoonI;
  // surf on the beaches and whitecaps when it's windy
  float shore = 1.0 - smoothstep(0.15, 2.4, depth);
  float wave = sin(depth * 3.6 - uTime * 1.5 + n1.x * 2.5) * 0.5 + 0.5;
  float foam = shore * (0.35 + 0.65 * wave) * (0.55 + 0.45 * n2.x) * inside;
  foam += smoothstep(0.8, 1.05, n3.x * 0.7 + n1.y * 0.5) * uWind * 0.4 * fade;
  col = mix(col, vec3(0.93, 0.95, 0.97) * (0.18 + 0.82 * (1.0 - uNight)), clamp(foam, 0.0, 0.85));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function Ocean({ g }: { g: Grid }) {
  const ref = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const depth = useMemo(() => {
    const w = g.n + 1;
    const data = new Uint8Array(w * w * 4);
    for (let k = 0; k < w * w; k++) {
      const d = Math.min(1, Math.max(0, -g.h[k] / 40));
      data[k * 4] = Math.round(d * 255);
      data[k * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(data, w, w, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [g]);
  const mat = useMemo(() => {
    const nm = waterNormals();
    nm.wrapS = nm.wrapT = THREE.RepeatWrapping;
    return new THREE.ShaderMaterial({
      vertexShader: SEA_VS,
      fragmentShader: SEA_FS,
      fog: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uDepth: { value: depth },
        uNormals: { value: nm },
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color("#06395a") },
        uShallow: { value: new THREE.Color("#2bb9be") },
        uZen: { value: new THREE.Color() },
        uHor: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunCol: { value: new THREE.Color() },
        uSunI: { value: 1 },
        uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
        uMoonI: { value: 0 },
        uNight: { value: 0 },
        uWind: { value: 0.3 },
        uFlow: { value: new THREE.Vector2(1, 0.4) },
      },
    });
  }, [depth]);
  useEffect(() => () => (mat.dispose(), depth.dispose()), [mat, depth]);
  useFrame((_, dt) => {
    const u = mat.uniforms;
    u.uTime.value += dt;
    const pal = S.pal;
    const cel = S.cel;
    if (pal && cel) {
      u.uZen.value.copy(pal.zenith);
      u.uHor.value.copy(pal.horizon).lerp(pal.horizonSun, 0.3);
      u.uSunDir.value.copy(cel.sun);
      u.uSunCol.value.copy(pal.sun);
      u.uSunI.value = pal.sunI * (1 - S.cloud * 0.8);
      u.uMoonDir.value.copy(cel.moon);
      u.uMoonI.value = cel.moonAlt > 0 ? pal.night * cel.moonLit * (1 - S.cloud) : 0;
      u.uNight.value = pal.night;
    }
    u.uWind.value = Math.min(1.2, S.windKmh / 35);
    u.uFlow.value.set(S.wind.x, S.wind.z).normalize();
    if (ref.current) ref.current.position.set(Math.round(camera.position.x / 50) * 50, 0, Math.round(camera.position.z / 50) * 50);
  });
  return (
    <mesh ref={ref} material={mat} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[120000, 120000, 1, 1]} />
    </mesh>
  );
}
