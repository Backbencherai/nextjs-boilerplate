"use client";
/*
 * The island and the sea.
 * Terrain: one mesh, textured with real ground scans (Poly Haven, CC0) blended by height and slope:
 * beach sand, meadow grass, forest floor, bare rock and seasonal snow (see the ground material below).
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
  const ao = new Float32Array(w * w);
  const line = snowLineFor();
  const H = g.h;
  // valleys and hollows see less sky: compare each point with the ground around it at two scales
  const ring = (i: number, j: number, r: number) => {
    let sum = 0;
    let cnt = 0;
    for (let dj = -r; dj <= r; dj += Math.max(1, r >> 1))
      for (let di = -r; di <= r; di += Math.max(1, r >> 1)) {
        const ii = Math.min(n, Math.max(0, i + di));
        const jj = Math.min(n, Math.max(0, j + dj));
        sum += H[jj * w + ii];
        cnt++;
      }
    return sum / cnt;
  };
  const cells = (m: number) => Math.max(1, Math.round(m / g.step));
  const rA = cells(90);
  const rB = cells(320);
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const x = -HALF + i * g.step;
      const z = -HALF + j * g.step;
      const h = H[k];
      pos[k * 3] = x;
      pos[k * 3 + 1] = h;
      pos[k * 3 + 2] = z;
      uv[k * 2] = i / n;
      uv[k * 2 + 1] = j / n;
      const s = splatAt(x, z, h, slopeAt(g, x, z), line);
      splat.set(s, k * 4);
      const cA = ring(i, j, rA) - h; // > 0 in a hollow
      const cB = ring(i, j, rB) - h;
      const occ = Math.max(0, cA) / 45 + Math.max(0, cB) / 160;
      ao[k] = Math.max(0.42, Math.min(1.08, 1 - occ * 0.55 + Math.max(0, -cB) / 2400));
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
  geo.setAttribute("aAO", new THREE.BufferAttribute(ao, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/*
 * The ground material. Layers (all Poly Haven scans, CC0): a 90 m aerial meadow, leaf litter under the forests,
 * coastal sand, mossy rock and wind-blown snow. Rock is projected three ways (triplanar) so cliffs never smear;
 * layers meet along their own bumps and stones (height blending); soft procedural patches of lush, dry and mossy
 * ground break up any repeat; grass blades show up close; hollows get less skylight; wet sand at the waterline.
 */
const TERRAIN_FS_HEAD = /* glsl */ `
uniform sampler2D tMoss;
uniform sampler2D tBlades;
uniform sampler2D tSand;
uniform sampler2D tForest;
uniform sampler2D tRock;
uniform sampler2D tSnow;
uniform sampler2D nRock;
uniform sampler2D nSnow;
uniform sampler2D nForest;
uniform sampler2D nSand;
varying vec4 vSplat;
varying vec3 vWP;
varying vec3 vWN;
varying float vAO;
float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 triTex(sampler2D t, vec3 p, vec3 b) {
  return texture2D(t, p.zy).rgb * b.x + texture2D(t, p.xz).rgb * b.y + texture2D(t, p.xy).rgb * b.z;
}
`;
const TERRAIN_MAP = /* glsl */ `
vec3 wn = normalize(vWN);
vec3 tb = pow(abs(wn), vec3(4.0));
tb /= (tb.x + tb.y + tb.z);
vec4 sw = vSplat;
float snowW = clamp(1.0 - sw.x - sw.y - sw.z - sw.w, 0.0, 1.0);
float camD = length(cameraPosition - vWP);
float near = 1.0 - smoothstep(250.0, 2200.0, camD);
float close = 1.0 - smoothstep(15.0, 110.0, camD);
vec2 P = vWP.xz;
float m1 = tNoise(P * 0.0016);
float m2 = tNoise(P * 0.0062 + 17.0);
float m3 = tNoise(P * 0.027 + 5.3);
float macro = m1 * 0.5 + m2 * 0.32 + m3 * 0.18;
// meadow: the aerial scan, plus a rotated copy at another scale so it never repeats
vec2 rP = mat2(0.8, -0.6, 0.6, 0.8) * P;
vec3 meadow = mix(texture2D(map, P / 90.0).rgb, texture2D(map, rP / 41.0 + 0.31).rgb, 0.3 + 0.2 * m3);
vec3 moss = texture2D(tMoss, rP / 15.0).rgb;
meadow = mix(meadow, moss * vec3(0.92, 1.0, 0.82), smoothstep(0.55, 0.85, m2) * 0.5);
float dry = smoothstep(0.45, 0.78, m1 * 0.7 + m3 * 0.3);
meadow = mix(meadow, meadow * vec3(1.22, 1.07, 0.7) + vec3(0.025, 0.018, 0.0), dry * 0.55);
meadow = mix(meadow, meadow * vec3(0.82, 1.0, 0.78), (1.0 - vAO) * 0.8); // greener, damper hollows
#ifdef TERRAIN_HQ
vec3 bl = texture2D(tBlades, P / 2.0).rgb / max(vec3(0.004), textureLod(tBlades, vec2(0.5), 12.0).rgb);
meadow *= mix(vec3(1.0), clamp(bl, 0.0, 3.0), close * 0.75);
vec3 rock = mix(triTex(tRock, vWP / 50.0, tb), triTex(tRock, vWP / 16.0, tb), 0.45);
#else
vec3 rock = texture2D(tRock, P / 40.0).rgb;
#endif
vec3 forest = texture2D(tForest, P / 3.0).rgb * vec3(0.72, 0.7, 0.62);
forest = mix(forest, forest * 0.6 + meadow * 0.5, 0.35 + 0.3 * m2);
vec3 sand = texture2D(tSand, P / 15.0).rgb * vec3(1.06, 1.0, 0.9);
vec3 snow = texture2D(tSnow, P / 80.0).rgb;
// height blending: layers meet along their own bumps and stones
float sharp = mix(0.55, 0.16, near);
vec4 bw0 = sw + vec4(dot(sand, vec3(0.6)), dot(meadow, vec3(0.6)), dot(forest, vec3(0.6)), dot(rock, vec3(0.6))) * step(0.002, sw);
float bs0 = snowW + dot(snow, vec3(0.6)) * step(0.002, snowW);
float mxw = max(max(max(bw0.x, bw0.y), max(bw0.z, bw0.w)), bs0) - sharp;
vec4 bw = max(bw0 - mxw, 0.0);
float bs = max(bs0 - mxw, 0.0);
float tot = bw.x + bw.y + bw.z + bw.w + bs + 1e-4;
bw /= tot;
bs /= tot;
vec3 tex = sand * bw.x + meadow * bw.y + forest * bw.z + rock * bw.w + snow * bs;
tex *= 0.8 + macro * 0.4;
tex *= mix(1.0, 0.62, (1.0 - smoothstep(1.2, 3.8, vWP.y)) * bw.x); // wet sand by the water
diffuseColor.rgb *= tex;
`;
const TERRAIN_NORMAL = /* glsl */ `
#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 nMd = texture2D(normalMap, P / 90.0).xyz * 2.0 - 1.0;
  vec3 nLv = texture2D(nForest, P / 3.0).xyz * 2.0 - 1.0;
  vec3 nSd = texture2D(nSand, P / 15.0).xyz * 2.0 - 1.0;
  vec3 nSn = texture2D(nSnow, P / 80.0).xyz * 2.0 - 1.0;
  vec3 tg = nMd * bw.y + nLv * bw.z * close + nSd * bw.x + nSn * bs;
  vec3 pN = normalize(wn + vec3(tg.x, 0.0, tg.y) * (0.3 + 0.7 * near) * normalScale.x);
  #ifdef TERRAIN_HQ
    vec3 rX = texture2D(nRock, vWP.zy / 50.0).xyz * 2.0 - 1.0;
    vec3 rY = texture2D(nRock, vWP.xz / 50.0).xyz * 2.0 - 1.0;
    vec3 rZ = texture2D(nRock, vWP.xy / 50.0).xyz * 2.0 - 1.0;
    rX = vec3(rX.xy + wn.zy, abs(rX.z) * wn.x);
    rY = vec3(rY.xy + wn.xz, abs(rY.z) * wn.y);
    rZ = vec3(rZ.xy + wn.xy, abs(rZ.z) * wn.z);
    vec3 rN = normalize(rX.zyx * tb.x + rY.xzy * tb.y + rZ.xyz * tb.z);
  #else
    vec3 rT = texture2D(nRock, P / 40.0).xyz * 2.0 - 1.0;
    vec3 rN = normalize(wn + vec3(rT.x, 0.0, rT.y));
  #endif
  normal = normalize((viewMatrix * vec4(normalize(mix(pN, rN, bw.w)), 0.0)).xyz);
#endif
`;

function terrainMaterial(hq: boolean) {
  const m = new THREE.MeshStandardMaterial({
    map: flyTex("meadow_diff", true),
    normalMap: flyTex("meadow_nor", false),
    normalScale: new THREE.Vector2(1, 1),
    roughness: 0.95,
    metalness: 0,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tMoss = { value: flyTex("moss_diff", true) };
    sh.uniforms.tBlades = { value: flyTex("blades_diff", true) };
    sh.uniforms.tSand = { value: flyTex("coast_diff", true) };
    sh.uniforms.tForest = { value: flyTex("leaves_diff", true) };
    sh.uniforms.tRock = { value: flyTex("rock_diff", true) };
    sh.uniforms.tSnow = { value: flyTex("snow_diff", true) };
    sh.uniforms.nRock = { value: flyTex("rock_nor", false) };
    sh.uniforms.nSnow = { value: flyTex("snow_nor", false) };
    sh.uniforms.nForest = { value: flyTex("leaves_nor", false) };
    sh.uniforms.nSand = { value: flyTex("coast_nor", false) };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aSplat;\nattribute float aAO;\nvarying vec4 vSplat;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vAO;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        vec3 wpT = (modelMatrix * vec4(position, 1.0)).xyz;
        vWP = wpT;
        vWN = normalize(mat3(modelMatrix) * normal);
        vSplat = aSplat;
        vAO = aAO;
        vMapUv = wpT.xz / 90.0;
        vNormalMapUv = vMapUv;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", (hq ? "#define TERRAIN_HQ\n" : "") + "#include <common>\n" + TERRAIN_FS_HEAD)
      .replace("#include <map_fragment>", TERRAIN_MAP)
      .replace("#include <normal_fragment_maps>", TERRAIN_NORMAL)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = roughness - bs * 0.3 - bw.x * 0.05 - (1.0 - smoothstep(1.2, 3.8, vWP.y)) * bw.x * 0.5;`)
      .replace("#include <aomap_fragment>", `float ambientOcclusion = min(1.0, vAO);\nreflectedLight.indirectDiffuse *= ambientOcclusion;\nreflectedLight.indirectSpecular *= ambientOcclusion;`);
  };
  m.customProgramCacheKey = () => "sky2-terrain2" + (hq ? "hq" : "");
  return m;
}

export function Terrain({ g, hq = true }: { g: Grid; hq?: boolean }) {
  const geo = useMemo(() => buildTerrain(g), [g]);
  const mat = useMemo(() => terrainMaterial(hq), [hq]);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => mat.dispose(), [mat]);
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
