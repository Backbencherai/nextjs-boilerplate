"use client";
/*
 * Places on Sky Island: the harbour town (real plaster and glass-tower materials, windows that light up at night,
 * street lamps and streams of car headlights), the airport (marked runway, edge and approach lights with a
 * sequenced strobe, a PAPI that shows red when you're too low, a rotating beacon, hangars, a terminal and a
 * windsock that follows the live wind) and the lighthouse sweeping its beam over the sea at night.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { buildingMat } from "@/components/roam/Facade";
import { chainShader } from "@/components/roam/shaderChain";
import { groundTex } from "@/components/roam/Real";
import { AIRPORT, HARBOUR, LIGHTHOUSE, TOWN, groundAt, town, type Grid } from "./world";
import { S } from "./state";
import { TownNear, townNear } from "./TownReal";

/* ───────── glowing points (lamps, runway lights, headlights) ───────── */
const L_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 aColor;
attribute float aSize;
attribute vec2 aMode; // x: 0 steady, 1 strobe sequence, 2 PAPI, 3 traffic; y: phase
attribute vec3 aEnd;
uniform float uTime;
uniform float uScale;
uniform float uOn;
uniform float uDay;
varying vec3 vColor;
varying float vA;
void main() {
  vec3 p = position;
  vColor = aColor;
  float a = 1.0;
  if (aMode.x == 1.0) {
    // the "rabbit": approach strobes flash one after another towards the runway
    float t = fract(uTime * 0.5 - aMode.y);
    a = smoothstep(0.06, 0.0, t) * 1.6;
  } else if (aMode.x == 2.0) {
    // PAPI: each light is white above its angle and red below it (on glide path: two white, two red)
    vec3 d = cameraPosition - p;
    float ang = degrees(atan(d.y, length(d.xz)));
    vColor = ang > aMode.y ? vec3(1.0, 0.95, 0.9) : vec3(1.0, 0.12, 0.08);
  } else if (aMode.x == 3.0) {
    // traffic: each car drives along its street and back
    float t = fract(uTime * aEnd.y + aMode.y);
    float s = t < 0.5 ? t * 2.0 : 2.0 - t * 2.0;
    p = position + vec3(aEnd.x, 0.0, aEnd.z) * s;
    vColor = t < 0.5 ? aColor : vec3(1.0, 0.12, 0.08);
  }
  vA = a * mix(uOn, 1.0, step(1.5, aMode.x) * step(aMode.x, 2.5)) * (1.0 - uDay * step(2.5, aMode.x));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / -mv.z, 1.5, 120.0) * step(0.01, vA);
  #include <logdepthbuf_vertex>
}`;
const L_FS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vColor;
varying float vA;
void main() {
  #include <logdepthbuf_fragment>
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float core = smoothstep(0.35, 0.0, d);
  float halo = smoothstep(1.0, 0.0, d) * 0.45;
  float a = (core + halo) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * (core * 2.5 + halo), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
type LightPt = { p: [number, number, number]; c: string; s: number; mode?: number; phase?: number; end?: [number, number, number] };
function useLights(list: LightPt[], dayFloor: number) {
  const { gl, size, camera } = useThree();
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = list.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const sz = new Float32Array(n);
    const mode = new Float32Array(n * 2);
    const end = new Float32Array(n * 3);
    const c = new THREE.Color();
    list.forEach((l, i) => {
      pos.set(l.p, i * 3);
      c.set(l.c);
      col.set([c.r, c.g, c.b], i * 3);
      sz[i] = l.s;
      mode.set([l.mode ?? 0, l.phase ?? 0], i * 2);
      end.set(l.end ?? [0, 0, 0], i * 3);
    });
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    g.setAttribute("aMode", new THREE.BufferAttribute(mode, 2));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 3));
    g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({
      vertexShader: L_VS,
      fragmentShader: L_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 1 }, uDay: { value: 0 } },
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.renderOrder = 4;
    return p;
  }, [list]);
  useEffect(() => () => (obj.geometry.dispose(), (obj.material as THREE.Material).dispose()), [obj]);
  useFrame((_, dt) => {
    const u = (obj.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value += dt;
    u.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    const dusk = Math.min(1, (S.pal?.night ?? 0) * 1.4 + S.cloud * 0.25 + S.murk * 0.5);
    u.uOn.value = Math.max(dayFloor, dusk);
    u.uDay.value = 1 - Math.min(1, (S.pal?.night ?? 0) * 1.6);
  });
  return obj;
}

/* ───────── the town ───────── */
const FACADE = ["#efe3cf", "#e6d3b6", "#f3ece0", "#d9c3a5", "#ead6c8", "#d6dfe2", "#f0d9b5", "#e2c9a8", "#c9d6c4"];
const GLASS = ["#b3c8de", "#b8d4d0", "#d8dce2", "#d9c2a6", "#a9b9ca", "#c4d4c0"];
const ROOFS = ["#b5523b", "#8d4a3a", "#6d4c41", "#5b6b7a", "#a0522d", "#3f6e8c"];

function buildTown(g: Grid) {
  const t = town(g);
  const A = { P: [] as number[], N: [] as number[], U: [] as number[], C: [] as number[], X: [] as number[] };
  const B = { P: [] as number[], N: [] as number[], U: [] as number[], C: [] as number[], X: [] as number[] };
  let cx = 0;
  let cz = 0;
  const solid = [0.003, 0.003, 0.003, 0.003];
  const quad = (to: typeof A, a: number[], b: number[], c: number[], d: number[], n: number[], uv: number[], col: THREE.Color) => {
    to.P.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let k = 0; k < 6; k++) to.N.push(...n), to.C.push(col.r, col.g, col.b), to.X.push(cx, cz);
    const [u0, v0, u1, v1] = uv;
    to.U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };
  const col = new THREE.Color();
  const roof = new THREE.Color();
  for (const b of t.b) {
    const y0 = groundAt(g, b.x, b.z) - 1.5;
    const to = b.kind === "tower" ? B : A;
    cx = b.x;
    cz = b.z;
    col.set(b.kind === "tower" ? GLASS[Math.floor(b.color * GLASS.length)] : FACADE[Math.floor(b.color * FACADE.length)]);
    const cs = Math.cos(b.rot);
    const sn = Math.sin(b.rot);
    const P = (lx: number, y: number, lz: number) => [b.x + lx * cs - lz * sn, y, b.z + lx * sn + lz * cs];
    const N = (lx: number, lz: number, ny = 0) => [lx * cs - lz * sn, ny, lx * sn + lz * cs];
    const w = b.w / 2;
    const d = b.d / 2;
    const y1 = y0 + 1.5 + b.h;
    const uv = (len: number) => (b.kind === "tower" ? [0, y0 / 12.8, len / 6.4, y1 / 12.8] : [0, y0 / 25.6, len / 32, y1 / 25.6]);
    quad(to, P(-w, y0, d), P(w, y0, d), P(w, y1, d), P(-w, y1, d), N(0, 1), uv(b.w), col);
    quad(to, P(w, y0, -d), P(-w, y0, -d), P(-w, y1, -d), P(w, y1, -d), N(0, -1), uv(b.w), col);
    quad(to, P(w, y0, d), P(w, y0, -d), P(w, y1, -d), P(w, y1, d), N(1, 0), uv(b.d), col);
    quad(to, P(-w, y0, -d), P(-w, y0, d), P(-w, y1, d), P(-w, y1, -d), N(-1, 0), uv(b.d), col);
    if (b.tile) {
      // a pitched tile roof
      const h = Math.min(b.w, b.d) * 0.38;
      roof.set(ROOFS[Math.floor(b.color * 97) % ROOFS.length]);
      const ww = w + 0.6;
      const dd = d + 0.6;
      quad(A, P(-ww, y1, dd), P(ww, y1, dd), P(ww, y1 + h, 0), P(-ww, y1 + h, 0), N(0, 0.7, 0.7), solid, roof);
      quad(A, P(ww, y1, -dd), P(-ww, y1, -dd), P(-ww, y1 + h, 0), P(ww, y1 + h, 0), N(0, -0.7, 0.7), solid, roof);
      for (const sx of [-1, 1]) {
        const n = N(sx, 0);
        A.P.push(...P(sx * w, y1, -d), ...P(sx * w, y1, d), ...P(sx * w, y1 + h, 0));
        for (let k = 0; k < 3; k++) A.N.push(...n), A.U.push(0.003, 0.003), A.C.push(col.r, col.g, col.b), A.X.push(cx, cz);
      }
    } else {
      roof.copy(col).multiplyScalar(0.7);
      quad(to, P(-w, y1, d), P(w, y1, d), P(w, y1, -d), P(-w, y1, -d), [0, 1, 0], solid, roof);
    }
  }
  const geo = (a: typeof A) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(a.P, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(a.N, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(a.U, 2));
    out.setAttribute("color", new THREE.Float32BufferAttribute(a.C, 3));
    out.setAttribute("aCtr", new THREE.Float32BufferAttribute(a.X, 2));
    out.computeBoundingSphere();
    return out;
  };
  // streets: strips that follow the ground
  const R = { P: [] as number[], N: [] as number[], U: [] as number[] };
  for (const rd of t.roads) {
    const cs = Math.cos(rd.rot);
    const sn = Math.sin(rd.rot);
    const steps = Math.ceil(rd.len / 30);
    for (let s = 0; s < steps; s++) {
      const a0 = -rd.len / 2 + (s * rd.len) / steps;
      const a1 = a0 + rd.len / steps;
      const uvs = [
        [a0, -5],
        [a1, -5],
        [a1, 5],
        [a0, 5],
      ];
      const pts = uvs.map(([u, v]) => {
        const x = rd.x + u * cs - v * sn;
        const z = rd.z + u * sn + v * cs;
        return [x, groundAt(g, x, z) + 0.35, z];
      });
      if (pts.some((p) => p[1] < 3.2 || Math.hypot(p[0] - TOWN.x, p[2] - TOWN.z) > TOWN.r - 20)) continue;
      R.P.push(...pts[0], ...pts[2], ...pts[1], ...pts[0], ...pts[3], ...pts[2]);
      for (const k of [0, 2, 1, 0, 3, 2]) R.U.push(uvs[k][0] / 7, (uvs[k][1] + 5) / 10);
      for (let k = 0; k < 6; k++) R.N.push(0, 1, 0);
    }
  }
  const roads = new THREE.BufferGeometry();
  roads.setAttribute("position", new THREE.Float32BufferAttribute(R.P, 3));
  roads.setAttribute("normal", new THREE.Float32BufferAttribute(R.N, 3));
  roads.setAttribute("uv", new THREE.Float32BufferAttribute(R.U, 2));
  roads.computeBoundingSphere();
  // the blocks between the streets: paving downtown, packed earth further out (a little lower than the roads)
  const grounds = { paving: { P: [] as number[], U: [] as number[], C: [] as number[] }, dirt: { P: [] as number[], U: [] as number[], C: [] as number[] } };
  const bc = Math.cos(t.rot);
  const bs = Math.sin(t.rot);
  const n = 5;
  const half = 42;
  const hash = (x: number, z: number) => {
    const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  for (const bk of t.blocks) {
    const tone = 0.82 + ((Math.sin(bk.x * 0.013 + bk.z * 0.021) + 1) / 2) * 0.22;
    const pt = (i: number, j: number) => {
      const u = -half + (i / n) * half * 2;
      const v = -half + (j / n) * half * 2;
      const x = bk.x + u * bc - v * bs;
      const z = bk.z + u * bs + v * bc;
      return [x, groundAt(g, x, z) + 0.22, z];
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
        if (q.some((p) => p[1] < 3.3 || Math.hypot(p[0] - TOWN.x, p[2] - TOWN.z) > TOWN.r - 20)) continue;
        // a real town's lots are a patchwork: paved yards, packed earth, and scraps of grass where nothing's built
        const h = hash(bk.x + i * 17.3, bk.z + j * 31.7);
        if (h < (bk.core ? 0.06 : 0.22)) continue; // (the meadow underneath shows through)
        const to = bk.core ? (h < 0.2 ? grounds.dirt : grounds.paving) : h < 0.36 ? grounds.paving : grounds.dirt;
        const qt = tone * (0.84 + hash(bk.z + j * 5.1, bk.x + i * 3.7) * 0.24);
        for (const k of [0, 2, 1, 0, 3, 2]) {
          to.P.push(...q[k]);
          to.U.push(q[k][0] / 3, q[k][2] / 3);
          to.C.push(qt, qt * 0.985, qt * 0.95);
        }
      }
  }
  const groundGeo = (a: { P: number[]; U: number[]; C: number[] }) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(a.P, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(a.U, 2));
    out.setAttribute("color", new THREE.Float32BufferAttribute(a.C, 3));
    out.computeVertexNormals();
    out.computeBoundingSphere();
    return out;
  };
  // lamps, and cars with headlights driving the streets
  const lights: LightPt[] = t.lamps.map((p) => ({ p, c: "#ffc27a", s: 5 }));
  let k = 0;
  for (const rd of t.roads) {
    const cs = Math.cos(rd.rot);
    const sn = Math.sin(rd.rot);
    for (let c = 0; c < 5; c++) {
      const u0 = (((k * 0.618) % 1) - 0.5) * rd.len * 0.7;
      const x = rd.x + u0 * cs + 2 * sn;
      const z = rd.z + u0 * sn - 2 * cs;
      const y = groundAt(g, x, z);
      k++;
      if (y < 3.2 || Math.hypot(x - TOWN.x, z - TOWN.z) > TOWN.r - 80) continue;
      const len = 180;
      lights.push({ p: [x, y + 1.2, z], c: "#fff4dc", s: 2.2, mode: 3, phase: (k * 0.37) % 1, end: [len * cs, 0.012 + (k % 5) * 0.004, len * sn] });
    }
  }
  return { a: geo(A), b: geo(B), roads, lights, list: t.b, paving: groundGeo(grounds.paving), dirt: groundGeo(grounds.dirt) };
}

/** The shared plaster / glass block materials, but stepping aside where the real models stand. */
function farMat(kind: "facade" | "tower") {
  const base = buildingMat(kind, false);
  const m = base.clone();
  m.onBeforeCompile = base.onBeforeCompile;
  m.userData = {};
  chainShader(m, "townFar-" + kind, (sh) => {
    sh.uniforms.uNearC = townNear.c;
    sh.uniforms.uNearR = townNear.r;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aCtr;\nuniform vec2 uNearC;\nuniform float uNearR;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nif (distance(aCtr, uNearC) < uNearR) transformed = vec3(0.0, -1.0e5, 0.0);");
  });
  return m;
}

export function Town({ g, cap = 160, radius = 900 }: { g: Grid; cap?: number; radius?: number }) {
  const built = useMemo(() => buildTown(g), [g]);
  const lights = useLights(built.lights, 0);
  const roadMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: groundTex("asphalt", "diff", 1), normalMap: groundTex("asphalt", "nor", 1), color: "#9a9ca2", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
    []
  );
  const lotMats = useMemo(
    () => ({
      paving: new THREE.MeshStandardMaterial({ map: groundTex("paving", "diff", 1), normalMap: groundTex("paving", "nor", 1), color: "#a39c92", vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 }),
      dirt: new THREE.MeshStandardMaterial({ map: groundTex("dirt", "diff", 0.5), normalMap: groundTex("dirt", "nor", 0.5), vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }),
    }),
    []
  );
  const facade = useMemo(() => farMat("facade"), []);
  const tower = useMemo(() => farMat("tower"), []);
  useFrame(() => {
    // windows glow as the evening comes (the shared materials only change a number, never recompile)
    const n = Math.min(1, (S.pal?.night ?? 0) * 1.5 + S.cloud * 0.15);
    facade.emissiveIntensity = n * 1.1;
    tower.emissiveIntensity = n * 0.75;
  });
  useEffect(() => () => (built.a.dispose(), built.b.dispose(), built.roads.dispose(), built.paving.dispose(), built.dirt.dispose(), roadMat.dispose()), [built, roadMat]);
  useEffect(() => () => (lotMats.paving.dispose(), lotMats.dirt.dispose()), [lotMats]);
  useEffect(() => () => (facade.dispose(), tower.dispose()), [facade, tower]);
  return (
    <>
      <mesh geometry={built.a} material={facade} castShadow receiveShadow />
      <mesh geometry={built.b} material={tower} castShadow receiveShadow />
      <mesh geometry={built.roads} material={roadMat} receiveShadow />
      <mesh geometry={built.paving} material={lotMats.paving} receiveShadow />
      <mesh geometry={built.dirt} material={lotMats.dirt} receiveShadow />
      <primitive object={lights} />
      {cap > 0 ? (
        <Suspense fallback={null}>
          <TownNear g={g} list={built.list} cap={cap} radius={radius} />
        </Suspense>
      ) : null}
    </>
  );
}

/* ───────── the airport ───────── */
function runwayMarkings() {
  const W = 4096;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const mx = W / AIRPORT.len; // px per metre along
  const my = H / AIRPORT.wid; // px per metre across
  g.fillStyle = "rgba(255,255,255,0.92)";
  // edge lines
  g.fillRect(0, 1.0 * my, W, 0.9 * my);
  g.fillRect(0, H - 1.9 * my, W, 0.9 * my);
  for (const end of [0, 1]) {
    const x0 = end ? W - 6 * mx : 6 * mx;
    const dir = end ? -1 : 1;
    // threshold "piano keys"
    for (let k = 0; k < 8; k++) {
      const y = 3.5 * my + k * 3.6 * my;
      if (y > H - 4 * my) break;
      g.fillRect(Math.min(x0, x0 + dir * 30 * mx), y, 30 * mx, 1.8 * my);
    }
    // runway number
    g.save();
    g.translate(x0 + dir * 48 * mx, H / 2);
    g.rotate(end ? Math.PI / 2 : -Math.PI / 2);
    g.scale(1, (mx / my) * 1.4);
    g.font = `bold ${Math.round(22 * my)}px Arial`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(end ? "27" : "09", 0, 0);
    g.restore();
    // touchdown zone and aiming point bars
    for (const [d, w, n] of [
      [150, 22, 3],
      [300, 45, 1],
      [450, 22, 2],
    ] as const)
      for (const side of [-1, 1])
        for (let k = 0; k < n; k++) g.fillRect(x0 + dir * d * mx - (dir < 0 ? w * mx : 0), H / 2 + side * (5 + k * 2.2) * my - (side < 0 ? 1.6 * my : 0), w * mx, 1.6 * my);
  }
  // centreline dashes
  for (let x = 80; x < AIRPORT.len - 80; x += 50) g.fillRect(x * mx, H / 2 - 0.45 * my, 30 * mx, 0.9 * my);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function stripes(a: string, b: string, n: number) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 8;
  const g = c.getContext("2d")!;
  for (let k = 0; k < n; k++) {
    g.fillStyle = k % 2 ? b : a;
    g.fillRect((k * 64) / n, 0, 64 / n + 1, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function Airport() {
  const { x: AX, z: AZ, len, wid, h } = AIRPORT;
  const marks = useMemo(() => runwayMarkings(), []);
  const asphalt = useMemo(() => {
    const t = groundTex("asphalt", "diff", len / 12, wid / 12);
    return t;
  }, [len, wid]);
  const sock = useRef<THREE.Group>(null);
  const sockMesh = useRef<THREE.Mesh>(null);
  const beacon = useRef<THREE.Group>(null);
  const sockTex = useMemo(() => stripes("#ff5a1f", "#ffffff", 5), []);
  const lights = useMemo(() => {
    const out: LightPt[] = [];
    const x0 = AX - len / 2;
    const x1 = AX + len / 2;
    for (let x = x0; x <= x1 + 1; x += 60)
      for (const s of [-1, 1]) out.push({ p: [x, h + 0.6, AZ + s * (wid / 2 + 1.5)], c: x > x1 - 600 ? "#ffd58a" : "#fff6e6", s: 1.6 });
    for (let k = -3; k <= 3; k++) {
      out.push({ p: [x0 - 1, h + 0.5, AZ + k * 4.5], c: "#34ff7a", s: 1.8 });
      out.push({ p: [x1 + 1, h + 0.5, AZ + k * 4.5], c: "#ff3b30", s: 1.8 });
    }
    // approach lights and the sequenced "rabbit" leading in to runway 09
    for (let k = 1; k <= 12; k++) {
      const x = x0 - k * 30;
      for (let j = -2; j <= 2; j++) out.push({ p: [x, h + 1 + k * 0.4, AZ + j * 1.6], c: "#fff3da", s: 1.2 });
      out.push({ p: [x, h + 1.8 + k * 0.4, AZ], c: "#ffffff", s: 3, mode: 1, phase: k / 12 / 2 });
    }
    // PAPI beside the touchdown zone: 3° glide path
    [3.5, 3.17, 2.83, 2.5].forEach((ang, k) => out.push({ p: [x0 + 300, h + 0.9, AZ - wid / 2 - 15 - k * 9], c: "#ffffff", s: 2.4, mode: 2, phase: ang }));
    // taxiway edge (blue)
    for (let x = x0 + 100; x <= x1 - 100; x += 50) for (const s of [-1, 1]) out.push({ p: [x, h + 0.4, AZ + 90 + s * 10.5], c: "#3a7bff", s: 1.1 });
    return out;
  }, [AX, AZ, len, wid, h]);
  const pts = useLights(lights, 0.12);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // windsock: points downwind, droops in light air, flutters
    if (sock.current && sockMesh.current) {
      const w = S.wind;
      const kmh = S.windKmh;
      sock.current.rotation.y = Math.atan2(w.x, w.z);
      const lift = Math.min(1, kmh / 28);
      sockMesh.current.rotation.x = Math.PI / 2 - (1 - lift) * 1.2 + Math.sin(t * 7) * 0.04 * lift;
      sockMesh.current.rotation.z = Math.sin(t * 5.3) * 0.08 * lift;
    }
    if (beacon.current) beacon.current.rotation.y = t * 2.4;
  });
  useEffect(() => () => (marks.dispose(), sockTex.dispose()), [marks, sockTex]);
  const hangars = [-160, -90, -20];
  return (
    <group>
      {/* runway, taxiway, apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AX, h + 0.05, AZ]} receiveShadow>
        <planeGeometry args={[len, wid]} />
        <meshStandardMaterial map={asphalt} color="#8a8c90" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AX, h + 0.09, AZ]} renderOrder={1}>
        <planeGeometry args={[len, wid]} />
        <meshStandardMaterial map={marks} transparent depthWrite={false} roughness={0.7} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AX, h + 0.04, AZ + 90]} receiveShadow>
        <planeGeometry args={[len - 160, 20]} />
        <meshStandardMaterial color="#55585e" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[AX + s * (len / 2 - 90), h + 0.045, AZ + 45]} receiveShadow>
          <planeGeometry args={[20, 72]} />
          <meshStandardMaterial color="#55585e" roughness={0.9} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[AX - 40, h + 0.04, AZ + 165]} receiveShadow>
        <planeGeometry args={[360, 130]} />
        <meshStandardMaterial color="#6d7076" roughness={0.88} />
      </mesh>
      {/* terminal with glass front */}
      <mesh position={[AX + 90, h + 7, AZ + 255]} castShadow receiveShadow>
        <boxGeometry args={[150, 14, 26]} />
        <meshStandardMaterial color="#dfe4ea" roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[AX + 90, h + 6.5, AZ + 241.9]}>
        <boxGeometry args={[146, 9, 0.4]} />
        <meshStandardMaterial color="#2c4a66" roughness={0.08} metalness={0.6} emissive="#ffd9a0" emissiveIntensity={0} />
      </mesh>
      {/* control tower with a rotating green/white beacon */}
      <group position={[AX + 210, h, AZ + 220]}>
        <mesh position={[0, 16, 0]} castShadow>
          <cylinderGeometry args={[3.2, 4.2, 32, 16]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.6} />
        </mesh>
        <mesh position={[0, 34.5, 0]} castShadow>
          <cylinderGeometry args={[6.5, 5.2, 5, 12]} />
          <meshStandardMaterial color="#1d3550" roughness={0.05} metalness={0.7} emissive="#9fd0ff" emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[0, 37.6, 0]}>
          <cylinderGeometry args={[7, 7, 1.2, 12]} />
          <meshStandardMaterial color="#c9ced4" roughness={0.6} />
        </mesh>
        <group ref={beacon} position={[0, 39.6, 0]}>
          <mesh position={[0.6, 0, 0]}>
            <sphereGeometry args={[0.45, 8, 8]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <mesh position={[-0.6, 0, 0]}>
            <sphereGeometry args={[0.45, 8, 8]} />
            <meshBasicMaterial color="#3dff8a" toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* hangars */}
      {hangars.map((dx, i) => (
        <group key={i} position={[AX + dx - 60, h, AZ + 260]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[18, 18, 54, 20, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={["#9aa5b1", "#a7b0a0", "#b3a796"][i]} roughness={0.55} metalness={0.45} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 7, -27.2]}>
            <planeGeometry args={[30, 14]} />
            <meshStandardMaterial color="#2a2f36" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* windsock */}
      <group ref={sock} position={[AX + 380, h, AZ - 42]}>
        <mesh position={[0, 4, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 8, 6]} />
          <meshStandardMaterial color="#d9dde2" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh ref={sockMesh} position={[0, 8, 0]}>
          <coneGeometry args={[0.45, 3.6, 12, 1, true]} />
          <meshStandardMaterial map={sockTex} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      </group>
      <primitive object={pts} />
    </group>
  );
}

/* ───────── the lighthouse and the harbour ───────── */
export function Lighthouse({ g }: { g: Grid }) {
  const { x, z } = LIGHTHOUSE;
  const y = Math.max(groundAt(g, x, z), 2) - 1;
  const beam = useRef<THREE.Group>(null);
  const beamMat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const gg = c.getContext("2d")!;
    const gr = gg.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "rgba(255,240,200,0)");
    gr.addColorStop(1, "rgba(255,240,200,0.55)");
    gg.fillStyle = gr;
    gg.fillRect(0, 0, 4, 128);
    const t = new THREE.CanvasTexture(c);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  }, []);
  const band = useMemo(() => stripes("#ffffff", "#c8322d", 2), []);
  useEffect(() => () => (beamMat.map?.dispose(), beamMat.dispose(), band.dispose()), [beamMat, band]);
  useFrame((_, dt) => {
    if (!beam.current) return;
    beam.current.rotation.y += dt * 0.9;
    const n = S.pal?.night ?? 0;
    beam.current.visible = n > 0.25 || S.murk > 0.4;
    beamMat.opacity = Math.min(1, n * 1.2 + S.murk * 0.5);
  });
  band.wrapS = band.wrapT = THREE.RepeatWrapping;
  band.repeat.set(1, 3);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 4, 0]} castShadow>
        <cylinderGeometry args={[7, 8, 8, 16]} />
        <meshStandardMaterial color="#d7d2c8" roughness={0.9} />
      </mesh>
      <mesh position={[0, 24, 0]} castShadow>
        <cylinderGeometry args={[2.6, 4.2, 34, 20]} />
        <meshStandardMaterial map={band} roughness={0.6} />
      </mesh>
      <mesh position={[0, 43, 0]}>
        <cylinderGeometry args={[2.4, 2.4, 4, 12]} />
        <meshStandardMaterial color="#fff2c8" emissive="#ffe6a0" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      <mesh position={[0, 46.2, 0]}>
        <coneGeometry args={[3.2, 2.6, 12]} />
        <meshStandardMaterial color="#8a2a24" roughness={0.5} metalness={0.3} />
      </mesh>
      <group ref={beam} position={[0, 43, 0]}>
        {[0, Math.PI].map((r) => (
          <mesh key={r} rotation={[0, r, Math.PI / 2]} position={[Math.cos(r) * 260, 0, -Math.sin(r) * 260]} material={beamMat}>
            <coneGeometry args={[34, 520, 16, 1, true]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Harbour() {
  const { x, z } = HARBOUR;
  const piers = useMemo(() => {
    const out: { x: number; z: number; len: number; rot: number }[] = [];
    for (let k = -2; k <= 2; k++) out.push({ x: x + k * 70, z: z, len: 140, rot: 0 });
    return out;
  }, [x, z]);
  return (
    <group>
      {piers.map((p, i) => (
        <mesh key={i} position={[p.x, 1.1, p.z + 10]} castShadow receiveShadow>
          <boxGeometry args={[6, 0.8, p.len]} />
          <meshStandardMaterial color="#8a6a4c" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}
