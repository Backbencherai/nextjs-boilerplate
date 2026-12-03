"use client";
/*
 * The living world: clouds lit by the real sun (white at noon, gold and pink at sunset, silver under the moon)
 * drifting with the live wind; rain, snow and lightning when the real weather has them; sailboats leaving wakes;
 * flocks of birds; hot-air balloons; and a little plane towing today's top headline over the beach.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { HALF, HARBOUR, ISLET, TOWN, rand } from "./world";
import { S } from "./state";
import { FX, KIND } from "./Effects";
import { PlaneModel, newView, type PlaneView } from "./Plane";

/* ───────── clouds ───────── */
let puffTex: THREE.Texture | null = null;
function puff() {
  if (puffTex) return puffTex;
  const N = 128;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const r = rand(5);
  // overlapping soft blobs, all kept well inside the square so no edge is ever cut off
  for (let k = 0; k < 30; k++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 20;
    const x = 64 + Math.cos(a) * d;
    const y = 66 + Math.sin(a) * d * 0.7;
    const rr = 14 + r() * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, "rgba(255,255,255,0.36)");
    gr.addColorStop(0.55, "rgba(255,255,255,0.14)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, N, N);
  }
  // and a final round falloff so the outer ring is always fully clear
  const img = g.getImageData(0, 0, N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - 63.5, y - 63.5) / 63.5;
      const f = Math.max(0, Math.min(1, (1 - d) / 0.35));
      img.data[(y * N + x) * 4 + 3] *= f * f * (3 - 2 * f);
    }
  g.putImageData(img, 0, 0);
  puffTex = new THREE.CanvasTexture(c);
  return puffTex;
}

const C_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 iPos;
attribute vec4 iInfo; // size, shade (0 underside .. 1 top), sunward 0..1, rotation
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uFogC;
uniform float uFogD;
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
void main() {
  vUv = uv;
  vec4 mv = viewMatrix * vec4(iPos, 1.0);
  float c = cos(iInfo.w);
  float s = sin(iInfo.w);
  vec2 corner = mat2(c, -s, s, c) * position.xy * iInfo.x;
  mv.xy += corner;
  gl_Position = projectionMatrix * mv;
  float light = clamp(iInfo.y * 0.55 + iInfo.z * 0.6, 0.0, 1.0);
  vCol = mix(uShade, uLit, light);
  float d = -mv.z;
  float fogF = 1.0 - exp(-uFogD * uFogD * d * d);
  vCol = mix(vCol, uFogC, fogF);
  // fade out puffs you're flying through or right under: a flat sprite filling half the view looks like a disc, not a cloud
  float span = iInfo.x / max(d, 1.0);
  vA = smoothstep(iInfo.x * 0.25, iInfo.x * 1.1, d) * (1.0 - smoothstep(0.22, 0.55, span)) * (1.0 - fogF * 0.6);
  #include <logdepthbuf_vertex>
}`;
const C_FS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uMap;
uniform float uOpacity;
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
void main() {
  #include <logdepthbuf_fragment>
  float a = texture2D(uMap, vUv).a * vA * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type Cloud = { x: number; y: number; z: number; puffs: [number, number, number, number, number][] };
export function Clouds({ cover, mobile }: { cover: number; mobile: boolean }) {
  const { camera } = useThree();
  const clouds = useMemo(() => {
    const r = rand(77);
    const n = Math.round((mobile ? 18 : 28) + cover * (mobile ? 45 : 85));
    const out: Cloud[] = [];
    for (let i = 0; i < n; i++) {
      const big = r() < 0.3 + cover * 0.4;
      const w = (big ? 420 : 220) + r() * 300;
      const y = 650 + r() * 500 + (big ? 150 : 0);
      const puffs: Cloud["puffs"] = [];
      const np = Math.round((big ? 11 : 6) + r() * 5);
      for (let k = 0; k < np; k++) {
        const ox = (r() - 0.5) * w;
        const oz = (r() - 0.5) * w * 0.6;
        const oy = r() * w * 0.22 * (1 - Math.abs(ox) / w);
        const size = (0.35 + r() * 0.4) * w * 0.55;
        puffs.push([ox, oy, oz, size, r() * 6.28]);
      }
      out.push({ x: (r() - 0.5) * HALF * 2.3, y, z: (r() - 0.5) * HALF * 2.3, puffs });
    }
    return out;
  }, [cover, mobile]);
  const total = clouds.reduce((a, c) => a + c.puffs.length, 0);
  const geo = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("uv", base.getAttribute("uv"));
    g.setAttribute("iPos", new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("iInfo", new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = total;
    return g;
  }, [total]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: C_VS,
        fragmentShader: C_FS,
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: puff() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFogD: { value: 0.0001 }, uOpacity: { value: 1 } },
      }),
    []
  );
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  const order = useMemo(() => new Uint32Array(total).map((_, i) => i), [total]);
  const flat = useMemo(() => {
    const out: { c: Cloud; p: Cloud["puffs"][number] }[] = [];
    for (const c of clouds) for (const p of c.puffs) out.push({ c, p });
    return out;
  }, [clouds]);
  const frame = useRef(0);
  const dists = useMemo(() => new Float32Array(total), [total]);
  useFrame((_, dt) => {
    const W = HALF * 2.3;
    for (const c of clouds) {
      c.x += S.wind.x * 1.6 * dt;
      c.z += S.wind.z * 1.6 * dt;
      if (c.x > W / 2) c.x -= W;
      if (c.x < -W / 2) c.x += W;
      if (c.z > W / 2) c.z -= W;
      if (c.z < -W / 2) c.z += W;
    }
    const cp = camera.position;
    if (frame.current++ % 8 === 0) {
      flat.forEach(({ c, p }, i) => (dists[i] = (c.x + p[0] - cp.x) ** 2 + (c.y + p[1] - cp.y) ** 2 + (c.z + p[2] - cp.z) ** 2));
      order.sort((a, b) => dists[b] - dists[a]);
    }
    const pos = geo.getAttribute("iPos") as THREE.InstancedBufferAttribute;
    const info = geo.getAttribute("iInfo") as THREE.InstancedBufferAttribute;
    const sun = S.cel?.sun ?? _up;
    for (let k = 0; k < order.length; k++) {
      const { c, p } = flat[order[k]];
      pos.setXYZ(k, c.x + p[0], c.y + p[1], c.z + p[2]);
      const toward = (p[0] * sun.x + p[2] * sun.z) / (Math.hypot(p[0], p[2]) + 1);
      info.setXYZW(k, p[3], p[1] / 160, toward * 0.5 + 0.5, p[4]);
    }
    pos.needsUpdate = true;
    info.needsUpdate = true;
    const pal = S.pal;
    if (pal) {
      const u = mat.uniforms;
      const sunI = Math.min(1.6, pal.sunI * 0.55);
      u.uLit.value.copy(pal.sun).multiplyScalar(sunI).add(_c.copy(pal.amb).multiplyScalar(pal.hemi * 0.55));
      // cloud undersides: a soft grey-white, only a little tinted by the sky
      u.uShade.value.copy(u.uLit.value).multiplyScalar(0.58).lerp(_c.copy(pal.amb).multiplyScalar(pal.hemi * 0.55), 0.3);
      if (S.rain > 0.3 || S.storm > 0) u.uShade.value.multiplyScalar(0.6), u.uLit.value.multiplyScalar(0.75);
      if (pal.night > 0.5 && S.cel && S.cel.moonAlt > 0) u.uLit.value.add(_c.setRGB(0.07, 0.08, 0.11).multiplyScalar(S.cel.moonLit));
      if (S.flash > 0) u.uLit.value.addScalar(S.flash * 1.5);
      u.uFogC.value.copy(pal.fog);
      u.uFogD.value = 0.00006 + S.murk * 0.0006;
      u.uOpacity.value = 0.85 + S.cloud * 0.15;
    }
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
}
const _up = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Color();

/* ───────── rain and snow around you ───────── */
const R_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aTail;
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uVel;
uniform float uBox;
uniform float uSnow;
varying float vA;
void main() {
  vec3 p = position + uVel * uTime;
  if (uSnow > 0.5) p.xz += vec2(sin(uTime * 1.3 + position.y), cos(uTime * 1.1 + position.x)) * 0.8;
  p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  p += uVel * aTail * 0.045;
  vA = 1.0 - smoothstep(uBox * 0.25, uBox * 0.5, length(p - uCam));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSnow > 0.5 ? clamp(90.0 / -mv.z, 1.0, 9.0) : 1.0;
  #include <logdepthbuf_vertex>
}`;
const R_FS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCol;
uniform float uSnow;
varying float vA;
void main() {
  #include <logdepthbuf_fragment>
  float a = vA;
  if (uSnow > 0.5) a *= smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(uCol, a * (uSnow > 0.5 ? 0.9 : 0.35));
}`;
export function Precip({ mobile }: { mobile: boolean }) {
  const { camera } = useThree();
  const box = 160;
  const n = mobile ? 1600 : 4000;
  const obj = useMemo(() => {
    const r = rand(3);
    const pos = new Float32Array(n * 2 * 3);
    const tail = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const p = [r() * box, r() * box, r() * box];
      pos.set(p, i * 6);
      pos.set(p, i * 6 + 3);
      tail[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aTail", new THREE.BufferAttribute(tail, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
    const mat = new THREE.ShaderMaterial({
      vertexShader: R_VS,
      fragmentShader: R_FS,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -14, 0) }, uBox: { value: box }, uSnow: { value: 0 }, uCol: { value: new THREE.Color("#c8d4e6") } },
    });
    return { rain: new THREE.LineSegments(g, mat), snow: new THREE.Points(g, mat), mat, g };
  }, [n]);
  useEffect(() => () => (obj.g.dispose(), obj.mat.dispose()), [obj]);
  useFrame((_, dt) => {
    const u = obj.mat.uniforms;
    u.uTime.value += dt;
    u.uCam.value.copy(camera.position);
    const snow = S.snow > S.rain;
    u.uSnow.value = snow ? 1 : 0;
    u.uVel.value.set(S.wind.x * (snow ? 0.8 : 1.3), snow ? -2.2 : -16, S.wind.z * (snow ? 0.8 : 1.3));
    u.uCol.value.set(snow ? "#ffffff" : "#c9d3e2").multiplyScalar(0.25 + (1 - (S.pal?.night ?? 0)) * 0.75);
    const amt = Math.max(S.rain, S.snow);
    obj.g.setDrawRange(0, Math.floor(n * 2 * Math.min(1, amt)));
    obj.rain.visible = !snow && amt > 0.02;
    obj.snow.visible = snow && amt > 0.02;
    // thunderstorms: lightning flashes now and then
    if (S.storm > 0 && Math.random() < dt * 0.08 * S.storm) S.flash = 1;
    S.flash = Math.max(0, S.flash - dt * (S.flash > 0.6 ? 6 : 2.5));
  });
  return (
    <>
      <primitive object={obj.rain} />
      <primitive object={obj.snow} />
    </>
  );
}

/* ───────── boats ───────── */
function boatGeo() {
  const hull = new THREE.BufferGeometry();
  // a simple tapered hull: deck outline at y=0.9, keel at y=-0.4
  const L = 9;
  const W = 2.6;
  const deck = [
    [0, L / 2],
    [W / 2, L / 6],
    [W / 2, -L / 2],
    [-W / 2, -L / 2],
    [-W / 2, L / 6],
  ];
  const P: number[] = [];
  for (let i = 0; i < deck.length; i++) {
    const [x0, z0] = deck[i];
    const [x1, z1] = deck[(i + 1) % deck.length];
    P.push(x0, 0.9, z0, x1, 0.9, z1, x1 * 0.5, -0.5, z1 * 0.9, x0, 0.9, z0, x1 * 0.5, -0.5, z1 * 0.9, x0 * 0.5, -0.5, z0 * 0.9);
  }
  for (let i = 1; i < deck.length - 1; i++) P.push(deck[0][0], 0.9, deck[0][1], deck[i + 1][0], 0.9, deck[i + 1][1], deck[i][0], 0.9, deck[i][1]);
  hull.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  hull.computeVertexNormals();
  const sail = new THREE.BufferGeometry();
  sail.setAttribute("position", new THREE.Float32BufferAttribute([0, 1.2, 1.2, 0, 11, 0.4, 0, 1.2, -3.6, 0, 1.2, 1.6, 0, 9, 1.4, 0, 1.2, 4.2], 3));
  sail.computeVertexNormals();
  return { hull, sail };
}
export function Boats() {
  const geos = useMemo(() => boatGeo(), []);
  const list = useMemo(() => {
    const r = rand(12);
    return Array.from({ length: 9 }, (_, i) => {
      const cx = i < 3 ? HARBOUR.x + (r() - 0.5) * 1400 : (r() - 0.5) * 9000;
      const cz = i < 3 ? HARBOUR.z + 900 + r() * 400 : (r() < 0.5 ? -1 : 1) * (5200 + r() * 1200);
      return { cx, cz, rx: 300 + r() * 900, rz: 200 + r() * 500, speed: (0.02 + r() * 0.03) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, hull: ["#ffffff", "#f3efe6", "#1f3b63", "#b23a3a"][i % 4] };
    });
  }, []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const lastWake = useRef(0);
  useFrame(() => {
    const t = S.time;
    const wake = t - lastWake.current > 0.35;
    if (wake) lastWake.current = t;
    list.forEach((b, i) => {
      const g = refs.current[i];
      if (!g) return;
      const a = b.ph + t * b.speed;
      const x = b.cx + Math.cos(a) * b.rx;
      const z = b.cz + Math.sin(a) * b.rz;
      const dx = -Math.sin(a) * b.rx * b.speed;
      const dz = Math.cos(a) * b.rz * b.speed;
      g.position.set(x, 0.1 + Math.sin(t * 1.3 + i) * 0.15, z);
      g.rotation.set(Math.sin(t * 1.1 + i) * 0.04, Math.atan2(dx, dz), Math.sin(t * 0.9 + i * 2) * 0.06);
      if (wake && FX.soft) FX.soft.emit([x - Math.sin(g.rotation.y) * 4, 0.3, z - Math.cos(g.rotation.y) * 4], [0, 0, 0], 9, 4.5, KIND.puff, [0.9, 0.95, 1], 0);
    });
  });
  return (
    <>
      {list.map((b, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <mesh geometry={geos.hull} castShadow>
            <meshStandardMaterial color={b.hull} roughness={0.45} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={geos.sail}>
            <meshStandardMaterial color="#fbfaf5" roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 6, 1.2]}>
            <cylinderGeometry args={[0.07, 0.09, 10, 5]} />
            <meshStandardMaterial color="#cfcfcf" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ───────── birds ───────── */
const B_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uTime;
attribute float aPhase;
void main() {
  vec3 p = position;
  // wings flap: tips move up and down
  float tip = abs(p.x);
  p.y += sin(uTime * 11.0 + aPhase * 6.28) * tip * 0.9;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`;
const B_FS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(vec3(0.08), 1.0);
}`;
export function Birds() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const per = 14;
  const flocks = useMemo(
    () => [
      { x: HARBOUR.x, z: HARBOUR.z + 300, r: 260, y: 70 },
      { x: ISLET.x, z: ISLET.z, r: 320, y: 110 },
      { x: TOWN.x - 2600, z: TOWN.z + 600, r: 380, y: 90 },
      { x: -3800, z: -600, r: 500, y: 260 },
    ],
    []
  );
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.3, -0.9, 0.05, -0.1, 0, 0, -0.3, 0, 0, 0.3, 0, 0, -0.3, 0.9, 0.05, -0.1], 3));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(new Float32Array(flocks.length * per).map((_, i) => (i * 0.37) % 1), 1));
    return g;
  }, [flocks]);
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: B_VS, fragmentShader: B_FS, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 } } }), []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    const t = S.time;
    const im = ref.current;
    if (!im) return;
    let i = 0;
    flocks.forEach((f, fi) => {
      const a = t * 0.12 + fi * 2;
      for (let k = 0; k < per; k++) {
        const ka = a + k * 0.045;
        const wob = Math.sin(t * 0.7 + k * 1.7) * 14;
        const x = f.x + Math.cos(ka) * (f.r + wob);
        const z = f.z + Math.sin(ka) * (f.r + wob * 0.6);
        const y = f.y + Math.sin(t * 0.5 + k) * 6 + (k % 3) * 3;
        e.set(0, Math.atan2(-Math.sin(ka), Math.cos(ka)), Math.sin(t + k) * 0.2);
        m.compose(_p.set(x, y, z), q.setFromEuler(e), _s.set(1.6, 1.6, 1.6));
        im.setMatrixAt(i++, m);
      }
    });
    im.instanceMatrix.needsUpdate = true;
    im.visible = (S.pal?.night ?? 0) < 0.7;
  });
  return <instancedMesh ref={ref} args={[geo, mat, flocks.length * per]} frustumCulled={false} />;
}
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/* ───────── hot-air balloons ───────── */
function balloonGeo(colors: string[]) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const y = t * 22;
    const r = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92) * 9 * (t < 0.15 ? 0.45 + t * 3.6 : 1) + 1.2;
    pts.push(new THREE.Vector2(t > 0.98 ? 0.01 : r, y));
  }
  const g = new THREE.LatheGeometry(pts, 24).toNonIndexed();
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const seg = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 12);
    c.set(colors[seg % colors.length]);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export function Balloons() {
  const list = useMemo(() => {
    const r = rand(31);
    const sets = [
      ["#e63946", "#f1faee", "#ffbe0b"],
      ["#3a86ff", "#ffbe0b", "#3a86ff", "#ffffff"],
      ["#ff006e", "#8338ec", "#ff006e", "#ffbe0b"],
      ["#06d6a0", "#ffffff", "#118ab2"],
      ["#fb5607", "#ffbe0b", "#ff006e"],
    ];
    return sets.map((cols, i) => ({ geo: balloonGeo(cols), x: -2600 + r() * 5600, z: -600 + r() * 2800, y: 260 + r() * 420, ph: r() * 6 }));
  }, []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const flames = useRef<(THREE.Sprite | null)[]>([]);
  const flameMat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,230,160,1)");
    gr.addColorStop(0.4, "rgba(255,140,40,0.6)");
    gr.addColorStop(1, "rgba(255,80,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  }, []);
  useEffect(() => () => (list.forEach((b) => b.geo.dispose()), flameMat.map?.dispose(), flameMat.dispose()), [list, flameMat]);
  useFrame((_, dt) => {
    const t = S.time;
    list.forEach((b, i) => {
      b.x += S.wind.x * 0.7 * dt;
      b.z += S.wind.z * 0.7 * dt;
      if (Math.hypot(b.x, b.z) > 7500) {
        b.x = -b.x * 0.9;
        b.z = -b.z * 0.9;
      }
      const g = refs.current[i];
      if (g) {
        g.position.set(b.x, b.y + Math.sin(t * 0.15 + b.ph) * 25, b.z);
        g.rotation.y = t * 0.02 + b.ph;
      }
      const f = flames.current[i];
      if (f) {
        const on = Math.sin(t * 0.8 + b.ph * 3) > 0.55;
        f.scale.setScalar(on ? 3 + Math.random() * 1.2 : 0.01);
      }
    });
  });
  return (
    <>
      {list.map((b, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <mesh geometry={b.geo} position={[0, 4, 0]} castShadow>
            <meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[1.8, 1.3, 1.8]} />
            <meshStandardMaterial color="#8a5a32" roughness={0.9} />
          </mesh>
          <sprite ref={(el) => void (flames.current[i] = el)} material={flameMat} position={[0, 3.2, 0]} />
        </group>
      ))}
    </>
  );
}

/* ───────── the banner plane: today's headline over the beach ───────── */
const BAN_VS = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  float along = uv.x;
  p.z += sin(uTime * 7.0 + along * 9.0) * 0.6 * along;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;
const BAN_FS = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uMap;
uniform float uLight;
varying vec2 vUv;
void main() {
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(uMap, vUv);
  gl_FragColor = vec4(t.rgb * uLight, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export function BannerPlane({ headline }: { headline: string }) {
  const view = useRef<PlaneView>(newView());
  const banner = useRef<THREE.Group>(null);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => {
    const c = tex.image as HTMLCanvasElement;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#d62246";
    g.fillRect(0, 0, c.width, 18);
    g.fillRect(0, c.height - 18, c.width, 18);
    g.fillStyle = "#14213d";
    let size = 120;
    const text = headline.length > 70 ? headline.slice(0, 68) + "…" : headline;
    do {
      g.font = `900 ${size}px Outfit, Arial, sans-serif`;
      size -= 6;
    } while (g.measureText(text).width > c.width - 80 && size > 40);
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    tex.needsUpdate = true;
  }, [headline, tex]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({ vertexShader: BAN_VS, fragmentShader: BAN_FS, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uMap: { value: tex }, uTime: { value: 0 }, uLight: { value: 1 } } }),
    [tex]
  );
  useEffect(() => () => (tex.dispose(), mat.dispose()), [tex, mat]);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  useFrame((_, dt) => {
    const t = S.time * 0.045;
    const cx = TOWN.x - 300;
    const cz = TOWN.z + 1100;
    const x = cx + Math.cos(t) * 1500;
    const z = cz + Math.sin(t) * 420;
    const dx = -Math.sin(t) * 1500;
    const dz = Math.cos(t) * 420;
    const yaw = Math.atan2(dx, dz);
    const bank = -0.18;
    const v = view.current;
    v.p.set(x, 190, z);
    v.q.setFromEuler(e.set(0, yaw, bank, "YXZ"));
    v.th = 0.7;
    v.visible = true;
    if (banner.current) {
      // the banner trails behind on its tow line
      banner.current.position.set(x - Math.sin(yaw) * 34, 186, z - Math.cos(yaw) * 34);
      banner.current.quaternion.copy(q.setFromEuler(e.set(0, yaw, 0)));
    }
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uLight.value = 0.25 + (1 - (S.pal?.night ?? 0)) * 0.95;
  });
  return (
    <>
      <Suspense fallback={null}>
        <PlaneModel kind="piper" livery="#ffd23f" view={view} />
      </Suspense>
      <group ref={banner}>
        <mesh material={mat} rotation={[0, Math.PI / 2, 0]} position={[0, 0, -14]}>
          <planeGeometry args={[30, 3.75, 24, 1]} />
        </mesh>
      </group>
    </>
  );
}
