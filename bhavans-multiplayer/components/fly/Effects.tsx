"use client";
/*
 * Everything that sparkles: heart trails and smoke from the planes, heart bursts when you send love,
 * fireworks over the town (every festival night, or whenever you launch one), sky lanterns you release
 * together, and splashes and smoke when someone has a bad landing.
 * All particles live on the GPU: the CPU writes a particle once when it's born and never touches it again.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { S } from "./state";

/* ───────── sprite atlas: [heart | soft puff | spark | lantern glow] ───────── */
let atlas: THREE.Texture | null = null;
function spriteAtlas() {
  if (atlas) return atlas;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  // heart
  g.save();
  g.translate(64, 70);
  g.scale(2.2, 2.2);
  g.beginPath();
  g.moveTo(0, 18);
  g.bezierCurveTo(-26, 0, -22, -24, 0, -12);
  g.bezierCurveTo(22, -24, 26, 0, 0, 18);
  g.closePath();
  const hg = g.createRadialGradient(-6, -8, 2, 0, 0, 26);
  hg.addColorStop(0, "#ffffff");
  hg.addColorStop(0.35, "#ffd1df");
  hg.addColorStop(1, "#ff9fbf");
  g.fillStyle = hg;
  g.fill();
  g.restore();
  // soft puff (cloudy edges)
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const r = 18 + (k % 3) * 6;
    const x = 192 + Math.cos(a) * r * 0.8;
    const y = 64 + Math.sin(a) * r * 0.8;
    const pg = g.createRadialGradient(x, y, 0, x, y, 34);
    pg.addColorStop(0, "rgba(255,255,255,0.32)");
    pg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = pg;
    g.fillRect(128, 0, 128, 128);
  }
  const cg = g.createRadialGradient(192, 64, 0, 192, 64, 60);
  cg.addColorStop(0, "rgba(255,255,255,0.75)");
  cg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = cg;
  g.fillRect(128, 0, 128, 128);
  // spark
  const sg = g.createRadialGradient(320, 64, 0, 320, 64, 64);
  sg.addColorStop(0, "rgba(255,255,255,1)");
  sg.addColorStop(0.12, "rgba(255,255,255,0.9)");
  sg.addColorStop(0.35, "rgba(255,255,255,0.25)");
  sg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = sg;
  g.fillRect(256, 0, 128, 128);
  // lantern glow (warm, wide)
  const lg = g.createRadialGradient(448, 64, 0, 448, 64, 64);
  lg.addColorStop(0, "rgba(255,255,255,0.9)");
  lg.addColorStop(0.3, "rgba(255,255,255,0.35)");
  lg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = lg;
  g.fillRect(384, 0, 128, 128);
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace;
  return atlas;
}

const P_VS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 aVel;
attribute vec4 aInfo; // birth, life, size, kind
attribute vec3 aColor;
attribute float aGrav;
uniform float uTime;
uniform float uScale;
uniform vec3 uWind;
varying vec3 vColor;
varying float vFade;
varying float vKind;
void main() {
  float age = uTime - aInfo.x;
  float life = aInfo.y;
  vKind = aInfo.w;
  vColor = aColor;
  if (age < 0.0 || age > life) {
    gl_Position = vec4(0.0, 0.0, -10.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float t = age / life;
  // velocity decays with air drag; gravity (or buoyancy) pulls; the wind carries everything
  float drag = aInfo.w == 2.0 ? 1.6 : 0.6;
  float travel = (1.0 - exp(-drag * age)) / drag;
  vec3 p = position + aVel * travel + vec3(0.0, aGrav * 0.5 * age * age, 0.0) + uWind * age;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float grow = aInfo.w == 1.0 ? 1.0 + t * 2.5 : aInfo.w == 2.0 ? 1.0 - t * 0.6 : 1.0 + t * 0.4;
  gl_PointSize = clamp(aInfo.z * grow * uScale / -mv.z, 0.0, 900.0);
  vFade = aInfo.w == 2.0 ? (1.0 - t) * (1.0 - t) : aInfo.w == 1.0 ? (1.0 - t) * smoothstep(0.0, 0.08, t) : 1.0 - smoothstep(0.7, 1.0, t);
  if (aInfo.w == 3.0) vFade = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.9, 1.0, t)) * (0.8 + 0.2 * sin(uTime * 13.0 + position.x));
  #include <logdepthbuf_vertex>
}`;
const P_FS = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D uAtlas;
varying vec3 vColor;
varying float vFade;
varying float vKind;
void main() {
  #include <logdepthbuf_fragment>
  vec2 uv = vec2((gl_PointCoord.x + vKind) * 0.25, 1.0 - gl_PointCoord.y);
  vec4 t = texture2D(uAtlas, uv);
  float a = t.a * vFade;
  if (a < 0.01) discard;
  gl_FragColor = vec4(t.rgb * vColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const KIND = { heart: 0, puff: 1, spark: 2, glow: 3 } as const;

/** A GPU particle pool. `emit` writes one particle into a ring buffer; the shader animates it for life. */
export class Pool {
  geo = new THREE.BufferGeometry();
  mat: THREE.ShaderMaterial;
  points: THREE.Points;
  private i = 0;
  private start: Float32Array;
  private vel: Float32Array;
  private info: Float32Array;
  private col: Float32Array;
  private grav: Float32Array;
  private dirty = { lo: Infinity, hi: -1 };
  constructor(
    public cap: number,
    additive: boolean
  ) {
    this.start = new Float32Array(cap * 3);
    this.vel = new Float32Array(cap * 3);
    this.info = new Float32Array(cap * 4).fill(-1e6);
    this.col = new Float32Array(cap * 3);
    this.grav = new Float32Array(cap);
    const attr = (a: Float32Array, n: number) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute("position", attr(this.start, 3));
    this.geo.setAttribute("aVel", attr(this.vel, 3));
    this.geo.setAttribute("aInfo", attr(this.info, 4));
    this.geo.setAttribute("aColor", attr(this.col, 3));
    this.geo.setAttribute("aGrav", attr(this.grav, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: P_VS,
      fragmentShader: P_FS,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uAtlas: { value: spriteAtlas() }, uWind: { value: new THREE.Vector3() } },
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 3 : 2;
  }
  emit(p: THREE.Vector3 | [number, number, number], v: THREE.Vector3 | [number, number, number], life: number, size: number, kind: number, color: THREE.Color | [number, number, number], grav = 0) {
    const i = this.i;
    this.i = (this.i + 1) % this.cap;
    const P = Array.isArray(p) ? p : [p.x, p.y, p.z];
    const V = Array.isArray(v) ? v : [v.x, v.y, v.z];
    const C = Array.isArray(color) ? color : [color.r, color.g, color.b];
    this.start.set(P, i * 3);
    this.vel.set(V, i * 3);
    this.info.set([this.mat.uniforms.uTime.value, life, size, kind], i * 4);
    this.col.set(C, i * 3);
    this.grav[i] = grav;
    this.dirty.lo = Math.min(this.dirty.lo, i);
    this.dirty.hi = Math.max(this.dirty.hi, i);
  }
  update(dt: number, viewH: number, fov: number) {
    const u = this.mat.uniforms;
    u.uTime.value += dt;
    u.uScale.value = viewH / (2 * Math.tan((fov * Math.PI) / 360));
    u.uWind.value.copy(S.wind).multiplyScalar(0.8);
    if (this.dirty.hi >= 0) {
      for (const name of ["position", "aVel", "aInfo", "aColor", "aGrav"]) {
        const a = this.geo.getAttribute(name) as THREE.BufferAttribute;
        a.clearUpdateRanges();
        a.addUpdateRange(this.dirty.lo * a.itemSize, (this.dirty.hi - this.dirty.lo + 1) * a.itemSize);
        a.needsUpdate = true;
      }
      this.dirty = { lo: Infinity, hi: -1 };
    }
  }
}

/** The two shared pools (soft: hearts and smoke; glow: sparks, fireworks, lantern light). */
export const FX = { soft: null as Pool | null, glow: null as Pool | null };

const _v = new THREE.Vector3();
const _c = new THREE.Color();
const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;

export function heartBurst(at: THREE.Vector3, n = 26) {
  const p = FX.soft;
  if (!p) return;
  for (let k = 0; k < n; k++) {
    _v.set(rnd(6), 3 + Math.random() * 6, rnd(6));
    p.emit(at, _v, 2.6 + Math.random(), 2.6 + Math.random() * 2.4, KIND.heart, _c.setHSL(0.94 + rnd(0.03), 0.9, 0.62 + Math.random() * 0.2), 0.8);
  }
}

export function explode(at: THREE.Vector3, water: boolean) {
  const soft = FX.soft;
  const glow = FX.glow;
  if (!soft || !glow) return;
  for (let k = 0; k < (water ? 70 : 40); k++) {
    _v.set(rnd(water ? 7 : 10), (water ? 9 : 6) + Math.random() * 8, rnd(water ? 7 : 10));
    soft.emit(at, _v, water ? 1.8 : 4 + Math.random() * 3, water ? 2.5 : 6 + Math.random() * 6, KIND.puff, water ? [0.95, 0.97, 1] : [0.25, 0.24, 0.23], water ? -9.8 : 1.2);
  }
  if (!water)
    for (let k = 0; k < 60; k++) {
      _v.set(rnd(16), 5 + Math.random() * 14, rnd(16));
      glow.emit(at, _v, 0.8 + Math.random() * 0.8, 1.6, KIND.spark, [1, 0.55 + Math.random() * 0.3, 0.2], -9.8);
    }
}

const FW_COLORS = [
  [1, 0.3, 0.45],
  [1, 0.8, 0.3],
  [0.4, 0.8, 1],
  [0.7, 0.4, 1],
  [0.4, 1, 0.55],
  [1, 1, 1],
  [1, 0.5, 0.15],
] as const;
/** One firework: a rising trail, then a burst (sometimes a heart-shaped one). */
export function firework(at: THREE.Vector3, heart = false) {
  const glow = FX.glow;
  if (!glow) return;
  const c = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
  const c2 = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
  const n = S.mobile ? 110 : 190;
  const speed = 22 + Math.random() * 14;
  for (let k = 0; k < n; k++) {
    if (heart) {
      const t = (k / n) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      _v.set(hx * 1.6, hy * 1.6, rnd(1.5));
      glow.emit(at, _v, 2.2, 3.2, KIND.spark, [1, 0.35, 0.55], -1.5);
    } else {
      _v.set(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(speed * (0.85 + Math.random() * 0.3));
      glow.emit(at, _v, 1.6 + Math.random() * 0.9, 3, KIND.spark, k % 3 ? (c as unknown as [number, number, number]) : (c2 as unknown as [number, number, number]), -6);
    }
  }
  glow.emit(at, [0, 0, 0], 0.35, 60, KIND.glow, [1, 0.9, 0.8], 0);
}

export function rocket(from: THREE.Vector3, height: number, heart = false) {
  const glow = FX.glow;
  if (!glow) return;
  const t = 1.4;
  for (let k = 0; k < 14; k++) glow.emit([from.x, from.y + (height * k) / 14, from.z], [rnd(0.3), 0.5, rnd(0.3)], 0.6 + k * 0.03, 1.4, KIND.spark, [1, 0.75, 0.45], -2);
  setTimeout(() => firework(_v.set(from.x, from.y + height, from.z).clone(), heart), t * 400);
}

/* ───────── sky lanterns: glowing paper lanterns that drift up and away ───────── */
export type Lantern = { p: THREE.Vector3; born: number; seed: number; mine: boolean };
export const lanterns: Lantern[] = [];
export function releaseLantern(at: THREE.Vector3, mine: boolean) {
  lanterns.push({ p: at.clone(), born: S.time, seed: Math.random() * 100, mine });
  if (lanterns.length > 160) lanterns.shift();
}

function Lanterns() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.55, 0.38, 1.1, 10, 1, true);
    g.translate(0, 0.55, 0);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffb062", emissive: new THREE.Color("#ff8a2a"), emissiveIntensity: 2.4, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame((_, dt) => {
    const im = ref.current;
    if (!im) return;
    let n = 0;
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      const age = S.time - l.born;
      if (age > 900) {
        lanterns.splice(i, 1);
        continue;
      }
      l.p.x += (S.wind.x * 0.6 + Math.sin(age * 0.3 + l.seed) * 0.4) * dt;
      l.p.z += (S.wind.z * 0.6 + Math.cos(age * 0.27 + l.seed) * 0.4) * dt;
      l.p.y += (age < 3 ? 0.6 : 1.4) * dt;
      const s = Math.min(1, age * 2);
      m.makeScale(s, s, s).setPosition(l.p);
      im.setMatrixAt(n++, m);
      // the warm halo around each lantern
      if (FX.glow && Math.random() < dt * 2.2) FX.glow.emit(l.p, [0, 1.4, 0], 0.9, 9, KIND.glow, [1, 0.55, 0.2], 0);
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    mat.emissiveIntensity = 1.2 + S.night * 2.2 + Math.sin(S.time * 9) * 0.15;
  });
  return <instancedMesh ref={ref} args={[geo, mat, 160]} frustumCulled={false} />;
}

export function Particles() {
  const pools = useMemo(() => ({ soft: new Pool(S.mobile ? 1400 : 2600, false), glow: new Pool(S.mobile ? 2400 : 5000, true) }), []);
  useEffect(() => {
    FX.soft = pools.soft;
    FX.glow = pools.glow;
    return () => {
      FX.soft = FX.glow = null;
      pools.soft.geo.dispose();
      pools.glow.geo.dispose();
      pools.soft.mat.dispose();
      pools.glow.mat.dispose();
    };
  }, [pools]);
  useFrame(({ size, camera, gl }, dt) => {
    const h = size.height * gl.getPixelRatio();
    const fov = (camera as THREE.PerspectiveCamera).fov;
    pools.soft.update(dt, h, fov);
    pools.glow.update(dt, h, fov);
  });
  return (
    <>
      <primitive object={pools.soft.points} />
      <primitive object={pools.glow.points} />
      <Lanterns />
    </>
  );
}
