"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { LANGUAGES } from "../data/languages";
import { content } from "../content";
import { onOpen, startFilm, finishFilm, REPLAY_EVENT } from "./events";

/* ------------------------------------------------------------------ */
/*  Seeded random so the flower is the same every visit               */
/* ------------------------------------------------------------------ */
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLS = 8;
const CELL_W = 512;
const CELL_H = 64;
const ASPECT = CELL_W / CELL_H;

/* Draw every phrase once into a texture atlas */
function buildAtlas(family: string) {
  const rows = Math.ceil(LANGUAGES.length / COLS);
  const canvas = document.createElement("canvas");
  canvas.width = COLS * CELL_W;
  canvas.height = rows * CELL_H;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  LANGUAGES.forEach((l, i) => {
    const cx = (i % COLS) * CELL_W + CELL_W / 2;
    const cy = Math.floor(i / COLS) * CELL_H + CELL_H / 2;
    let size = 44;
    ctx.font = `500 ${size}px ${family}`;
    const w = ctx.measureText(l.text).width;
    if (w > CELL_W - 16) {
      size = Math.floor((size * (CELL_W - 16)) / w);
      ctx.font = `500 ${size}px ${family}`;
    }
    ctx.fillText(l.text, cx, cy);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return { tex, rows };
}

/* ------------------------------------------------------------------ */
/*  Flower geometry: every point is one "I love you"                   */
/* ------------------------------------------------------------------ */
const HEAD_Y = 1.0;
const LAYERS = [
  // petals, length, bud tilt, bloom tilt, bud curl, bloom curl, radius
  { n: 3, len: 0.7, t0: 0.02, t1: 0.18, c0: -0.25, c1: -0.1, r: 0.02 },
  { n: 5, len: 0.9, t0: 0.08, t1: 0.38, c0: -0.2, c1: 0.05, r: 0.05 },
  { n: 6, len: 1.05, t0: 0.14, t1: 0.62, c0: -0.12, c1: 0.25, r: 0.08 },
  { n: 8, len: 1.2, t0: 0.2, t1: 0.85, c0: -0.05, c1: 0.4, r: 0.11 },
  { n: 10, len: 1.35, t0: 0.28, t1: 1.02, c0: 0.0, c1: 0.55, r: 0.14 },
  { n: 12, len: 1.45, t0: 0.4, t1: 1.15, c0: 0.1, c1: 0.65, r: 0.17 },
];

function petalPoint(
  out: number[],
  theta: number,
  n: number,
  len: number,
  tilt: number,
  curl: number,
  r0: number,
  u: number,
  v: number,
  ruffle: number
) {
  // integrate the curved centre line of the petal
  const steps = 10;
  let x = 0,
    y = 0;
  const ds = u / steps;
  for (let k = 0; k < steps; k++) {
    const s = (k + 0.5) * ds;
    const a = tilt + curl * s * s;
    x += Math.sin(a) * ds * len;
    y += Math.cos(a) * ds * len;
  }
  const shape = Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.12 + u * 0.88)), 0.65);
  const half = (Math.PI / n) * 1.45 * shape;
  const psi = theta + v * half;
  const rad = r0 + x + ruffle * Math.sin(v * 9 + theta * 3) * u;
  const cup = v * v * 0.08 * len * u; // edges curl up slightly
  out[0] = Math.cos(psi) * rad;
  out[1] = HEAD_Y + y + cup;
  out[2] = Math.sin(psi) * rad;
}

function stemPos(y: number) {
  // gentle S curve
  return [0.18 * Math.sin((y - HEAD_Y) * 0.55), 0.08 * Math.sin((y - HEAD_Y) * 0.9)];
}

type Built = {
  count: number;
  start: Float32Array;
  bud: Float32Array;
  bloom: Float32Array;
  info: Float32Array; // delay, cell, scale, rotation
  info2: Float32Array; // bloomDelay, twinkle, kind(0 petal 1 green), shade
  color: Float32Array;
};

function buildFlower(total: number, spread: number): Built {
  const rand = mulberry32(22000);
  const start = new Float32Array(total * 3);
  const bud = new Float32Array(total * 3);
  const bloom = new Float32Array(total * 3);
  const info = new Float32Array(total * 4);
  const info2 = new Float32Array(total * 4);
  const color = new Float32Array(total * 3);

  const nPetal = Math.round(total * 0.68);
  const nSepal = Math.round(total * 0.035);
  const nStem = Math.round(total * 0.15);
  const nLeaf = total - nPetal - nSepal - nStem;

  const pink = [
    new THREE.Color("#ff9db5"),
    new THREE.Color("#ff6f8f"),
    new THREE.Color("#f24d72"),
    new THREE.Color("#ffc4d2"),
  ];
  const green = [new THREE.Color("#9fe0b8"), new THREE.Color("#74c79a"), new THREE.Color("#c4f0d4")];

  const p = [0, 0, 0];
  const totalPetals = LAYERS.reduce((s, l) => s + l.n, 0);
  const petals: { layer: number; theta: number }[] = [];
  LAYERS.forEach((L, li) => {
    const off = rand() * Math.PI * 2;
    for (let k = 0; k < L.n; k++) petals.push({ layer: li, theta: off + (k / L.n) * Math.PI * 2 });
  });

  // Build order: bud (petals) → sepals → stem → leaves. Delay is the order the words were "written".
  let i = 0;
  const set = (
    a: Float32Array,
    idx: number,
    x: number,
    y: number,
    z: number
  ) => {
    a[idx * 3] = x;
    a[idx * 3 + 1] = y;
    a[idx * 3 + 2] = z;
  };
  // words stream in from both sides, roughly at the height where they will land
  const setStart = (idx: number) => {
    const side = rand() < 0.5 ? -1 : 1;
    const ty = bud[idx * 3 + 1];
    const tz = bud[idx * 3 + 2];
    set(start, idx, side * spread * (0.55 + rand() * 0.95), ty + (rand() - 0.5) * 2.4, tz + (rand() - 0.5) * 5);
  };
  // delay = when this word is written (0…1). Bud and stem grow together, like the words are being typed into both.
  const setInfo = (idx: number, delay: number, kind: number, scale: number, rot: number, bloomDelay: number) => {
    const d = Math.min(0.999, Math.max(0, delay));
    // only languages "learned" so far can be written
    const unlocked = Math.min(LANGUAGES.length, Math.floor(d * LANGUAGES.length * 1.02) + 1);
    info[idx * 4] = d;
    info[idx * 4 + 1] = Math.floor(rand() * unlocked);
    info[idx * 4 + 2] = scale;
    info[idx * 4 + 3] = rot;
    info2[idx * 4] = bloomDelay;
    info2[idx * 4 + 1] = rand() * Math.PI * 2;
    info2[idx * 4 + 2] = kind;
    info2[idx * 4 + 3] = 0.65 + rand() * 0.5;
  };

  // petals occupy the END of the buffers (drawn last = on top), but are written first
  i = total - nPetal;
  for (let k = 0; k < nPetal; k++) {
    const pf = Math.pow((k + rand() * nPetal * 0.08) / (nPetal * 1.08), 1); // inside → out
    let pi = Math.min(totalPetals - 1, Math.floor(pf * totalPetals));
    if (rand() < 0.15) pi = Math.floor(rand() * totalPetals);
    const pt = petals[pi];
    const L = LAYERS[pt.layer];
    const u = Math.pow(rand(), 0.75);
    const v = rand() * 2 - 1;
    const thetaJ = pt.theta + (rand() - 0.5) * 0.04;
    petalPoint(p, thetaJ, L.n, L.len, L.t0, L.c0, L.r, u, v, 0.0);
    set(bud, i, p[0], p[1], p[2]);
    petalPoint(p, thetaJ, L.n, L.len * 1.12, L.t1, L.c1, L.r * 1.6, u, v, 0.05);
    set(bloom, i, p[0], p[1], p[2]);
    setStart(i);
    const layerF = pt.layer / (LAYERS.length - 1);
    // petals: text runs roughly along the petal
    setInfo(i, (k / nPetal) * 0.9 + rand() * 0.04, 0, 0.034 + rand() * 0.014, (rand() - 0.5) * 0.5, (1 - layerF) * 0.45 + rand() * 0.1);
    const c = pink[Math.floor(rand() * pink.length)].clone();
    c.lerp(new THREE.Color("#b0174f"), (1 - layerF) * 0.35 * (1 - u));
    // brighter rims so each petal reads as a shape
    const rim = Math.pow(Math.max(Math.abs(v), u), 6);
    c.lerp(new THREE.Color("#ffe1ee"), rim * 0.55);
    color.set([c.r, c.g, c.b], i * 3);
    i++;
  }
  i = 0;

  // sepals (little green leaves under the head)
  for (let k = 0; k < nSepal; k++) {
    const theta = Math.floor(rand() * 5) * ((Math.PI * 2) / 5) + 0.3;
    const u = rand();
    const v = rand() * 2 - 1;
    petalPoint(p, theta, 9, 0.55, 2.0, 0.6, 0.06, u, v * 0.6, 0);
    set(bud, i, p[0], p[1] + 0.02, p[2]);
    petalPoint(p, theta, 9, 0.6, 2.25, 0.5, 0.08, u, v * 0.6, 0);
    set(bloom, i, p[0], p[1] + 0.02, p[2]);
    setStart(i);
    setInfo(i, 0.08 + rand() * 0.25, 1, 0.045, (rand() - 0.5) * 0.6, 0.1);
    const c = green[Math.floor(rand() * green.length)];
    color.set([c.r, c.g, c.b], i * 3);
    i++;
  }

  // stem
  const STEM_BOTTOM = -4.6;
  for (let k = 0; k < nStem; k++) {
    const y = HEAD_Y - 0.3 - rand() * (HEAD_Y - 0.3 - STEM_BOTTOM);
    const [sx, sz] = stemPos(y);
    const a = rand() * Math.PI * 2;
    const r = 0.055 + (rand() - 0.5) * 0.015;
    set(bud, i, sx + Math.cos(a) * r, y, sz + Math.sin(a) * r);
    set(bloom, i, sx + Math.cos(a) * r, y, sz + Math.sin(a) * r);
    setStart(i);
    // text runs along the stem (vertical)
    setInfo(i, 0.04 + ((HEAD_Y - y) / (HEAD_Y - STEM_BOTTOM)) * 0.8 + rand() * 0.06, 1, 0.034 + rand() * 0.008, Math.PI / 2 + (rand() - 0.5) * 0.3, 0);
    const c = green[Math.floor(rand() * green.length)];
    color.set([c.r * 0.9, c.g * 0.9, c.b * 0.9], i * 3);
    i++;
  }

  // leaves
  const leaves = [
    { y: -1.4, dir: 0.6, len: 1.25, lift: 0.55 },
    { y: -2.5, dir: Math.PI + 0.4, len: 1.4, lift: 0.45 },
    { y: -3.4, dir: 1.9, len: 1.1, lift: 0.5 },
  ];
  for (let k = 0; k < nLeaf; k++) {
    const lf = leaves[k % leaves.length];
    const u = rand();
    const v = (rand() * 2 - 1) * Math.pow(Math.sin(Math.PI * u), 0.8) * 0.32;
    const [sx, sz] = stemPos(lf.y);
    const dx = Math.cos(lf.dir),
      dz = Math.sin(lf.dir);
    const px = -dz,
      pz = dx;
    const along = u * lf.len;
    const droop = lf.lift * along - 0.35 * along * along;
    const fold = Math.abs(v) * 0.25; // V-shaped leaf
    const x = sx + dx * along + px * v;
    const z = sz + dz * along + pz * v;
    const y = lf.y + droop + fold;
    set(bud, i, x, y, z);
    set(bloom, i, x, y, z);
    setStart(i);
    setInfo(i, 0.3 + ((k % leaves.length) / leaves.length) * 0.45 + u * 0.2 + rand() * 0.04, 1, 0.045, -Math.atan2(lf.lift, 1) * 0.6 + (rand() - 0.5) * 0.4, 0);
    const c = green[Math.floor(rand() * green.length)];
    color.set([c.r, c.g, c.b], i * 3);
    i++;
  }

  return { count: total, start, bud, bloom, info, info2, color };
}

/* ------------------------------------------------------------------ */
/*  Shaders                                                           */
/* ------------------------------------------------------------------ */
const vertex = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aBud;
  attribute vec3 aBloom;
  attribute vec4 aInfo;
  attribute vec4 aInfo2;
  attribute vec3 aColor;
  uniform float uBuild;
  uniform float uBloom;
  uniform float uTime;
  uniform vec2 uGrid;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform float uScreen;
  uniform float uPulse;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;

  float ease(float t){ return t*t*(3.0-2.0*t); }

  void main(){
    float delay = aInfo.x;
    float t = clamp((uBuild - delay) / 0.085, 0.0, 1.0);
    float te = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
    float appear = smoothstep(delay - 0.025, delay, uBuild);   // fades in where it was "typed"
    float b = ease(clamp((uBloom - aInfo2.x) / 0.55, 0.0, 1.0));

    vec3 flower = mix(aBud, aBloom, b);
    // a tap makes the whole flower breathe out
    vec3 fromHeart = flower - vec3(0.0, 1.0, 0.0);
    flower += normalize(fromHeart + 0.0001) * uPulse * 0.35 * (0.6 + 0.4 * sin(aInfo2.y * 3.0)) * (1.0 - aInfo2.z * 0.7);
    // breathing + sway once built
    float sway = sin(uTime * 0.7 + flower.y * 0.6) * 0.03 * (flower.y + 4.6) / 5.6;
    flower.x += sway;
    flower += normalize(flower - vec3(0.0, 1.0, 0.0) + 0.0001) * sin(uTime * 1.3 + aInfo2.y) * 0.006 * (1.0 - aInfo2.z);

    // words stream in sideways from where they were "typed"
    vec3 from = aStart + vec3(0.0, sin(uTime * 0.6 + aInfo2.y) * 0.05, 0.0);
    vec3 pos = mix(from, flower, te);

    float scale = mix(0.19, aInfo.z, te) * appear;
    float rot = mix(0.0, aInfo.w, te);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float c = cos(rot), s = sin(rot);
    vec2 q = position.xy * vec2(uAspect, 1.0) * scale;
    q = mat2(c, s, -s, c) * q;
    mv.xy += q;
    gl_Position = projectionMatrix * mv;

    // words scatter away from the pointer
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vec2 dv = (ndc - uMouse) * vec2(uScreen, 1.0);
    float d = length(dv);
    float push = uMouseOn * smoothstep(0.32, 0.0, d) * 0.16 * te;
    gl_Position.xy += (normalize(dv + 0.00001) / vec2(uScreen, 1.0)) * push * gl_Position.w;

    float cell = aInfo.y;
    vec2 cr = vec2(mod(cell, uGrid.x), floor(cell / uGrid.x));
    vec2 uvl = vec2(uv.x, 1.0 - uv.y);
    vUv = vec2((cr.x + uvl.x) / uGrid.x, 1.0 - (cr.y + uvl.y) / uGrid.y);

    float twinkle = 0.85 + 0.15 * sin(uTime * 2.0 + aInfo2.y);
    vColor = aColor * aInfo2.w * twinkle;
    // flying words are bright and readable; settled words are soft so they blend into petals
    vAlpha = mix(0.9, aInfo2.z > 0.5 ? 0.7 : 0.8, te) * appear;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main(){
    float a = texture2D(uAtlas, vUv).a * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

const PHASES = ["Words", "Stem", "Bloom", "For you"] as const;

/* ------------------------------------------------------------------ */
/*  The opening film (seconds)                                         */
/* ------------------------------------------------------------------ */
const FILM = { build: 9, bloomAt: 10.4, bloomDur: 6.6, quoteAt: 21, end: 24.5, settle: 1.9 };

// camera flight: [time, position, look-at]
type V3 = [number, number, number];
const KEYS: [number, V3, V3][] = [
  [0, [0, -0.5, 14.5], [0, -1.0, 0]], //        wide: words stream in from both sides
  [4.5, [-0.7, -0.2, 11.6], [0, -0.8, 0]],
  [9, [0.8, 0.9, 6.6], [0, 0.6, 0]], //          the flower is written
  [11, [0.95, 2.7, 2.4], [0, 1.5, 0]], //        rise towards the bud…
  [12.6, [0.24, 1.86, 0.78], [0, 1.35, -0.3]], // …and dive through the petals, past the words
  [14.2, [0.14, 0.38, 0.52], [0.05, -1.2, 0]], // slide down the stem
  [15.8, [0.6, -1.7, 1.0], [0, -0.2, 0]], //     look back up as it opens
  [18.2, [2.7, 2.3, 3.5], [0, 1.0, 0]], //       pull out: the bloom
  [21, [-1.5, 2.9, 4.4], [0, 0.95, 0]], //       slow turn
  [24.5, [0, 0.3, 10.8], [0, -1.0, 0]], //       the whole flower
];

const CODE_LINES = LANGUAGES.map((l) => [
  ["p", "{ "],
  ["k", '"lang"'],
  ["p", ": "],
  ["s", JSON.stringify(l.lang)],
  ["p", ", "],
  ["k", '"text"'],
  ["p", ": "],
  ["s", JSON.stringify(l.text)],
  ["p", " },"],
]);
const CODE_LEN = CODE_LINES.map((t) => t.reduce((n, [, x]) => n + Array.from(x).length, 0));
const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function codeHTML(i: number, chars: number) {
  let left = chars;
  let out = "";
  for (const [cls, text] of CODE_LINES[i]) {
    if (left <= 0) break;
    const cps = Array.from(text);
    out += `<span class="${cls}">${esc(cps.slice(0, left).join(""))}</span>`;
    left -= cps.length;
  }
  return out;
}

export default function LoveFlower() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef<HTMLSpanElement>(null);
  const langRef = useRef<HTMLSpanElement>(null);
  const fSentRef = useRef<HTMLElement>(null);
  const fLangRef = useRef<HTMLSpanElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const restartRef = useRef<() => void>(() => {});
  const skipRef = useRef<() => void>(() => {});
  const [phase, setPhase] = useState(0);
  const [showQuote, setShowQuote] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const total = content.total;

  useEffect(() => {
    const mount = mountRef.current!;
    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebgl(false);
      return onOpen(() => finishFilm()); // no film without WebGL: build the site straight away
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.03, 100);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1.2;
    controls.maxDistance = 18;
    controls.enabled = false;
    controls.autoRotateSpeed = 0.6;

    const family = (getComputedStyle(document.body).getPropertyValue("--font-serif").trim() || "Georgia") + ', Georgia, "Noto Serif", serif';
    const { tex, rows } = buildAtlas(family);
    // redraw the words once the web font has arrived
    document.fonts?.ready.then(() => {
      if (disposed) return;
      const fresh = buildAtlas(family);
      uniforms.uAtlas.value = fresh.tex;
      tex.dispose();
    });
    const phone = window.innerWidth < 700;
    const data = buildFlower(total, phone ? 5.5 : 11);

    const geo = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    geo.index = plane.index;
    geo.setAttribute("position", plane.getAttribute("position"));
    geo.setAttribute("uv", plane.getAttribute("uv"));
    geo.setAttribute("aStart", new THREE.InstancedBufferAttribute(data.start, 3));
    geo.setAttribute("aBud", new THREE.InstancedBufferAttribute(data.bud, 3));
    geo.setAttribute("aBloom", new THREE.InstancedBufferAttribute(data.bloom, 3));
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(data.info, 4));
    geo.setAttribute("aInfo2", new THREE.InstancedBufferAttribute(data.info2, 4));
    geo.setAttribute("aColor", new THREE.InstancedBufferAttribute(data.color, 3));
    geo.instanceCount = data.count;

    const uniforms = {
      uBuild: { value: 0 },
      uBloom: { value: 0 },
      uTime: { value: 0 },
      uGrid: { value: new THREE.Vector2(COLS, rows) },
      uAspect: { value: ASPECT },
      uAtlas: { value: tex },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uMouseOn: { value: 0 },
      uScreen: { value: mount.clientWidth / mount.clientHeight },
      uPulse: { value: 0 },
    };
    let mouseTarget = 0;
    let pulseV = 0;
    let downAt = { x: 0, y: 0, t: 0 };
    const pm = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      uniforms.uMouse.value.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      mouseTarget = 1;
    };
    const pl = () => (mouseTarget = 0);
    const pd = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY, t: performance.now() });
    const pu = (e: PointerEvent) => {
      // a quick tap (not a drag) = pulse
      if (performance.now() - downAt.t < 300 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 8) pulseV = 1;
    };
    renderer.domElement.addEventListener("pointermove", pm);
    renderer.domElement.addEventListener("pointerleave", pl);
    renderer.domElement.addEventListener("pointerdown", pd);
    renderer.domElement.addEventListener("pointerup", pu);
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    // a few distant sparkles
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(600 * 3);
    const r = mulberry32(7);
    for (let k = 0; k < 600; k++) {
      starPos.set([(r() - 0.5) * 40, (r() - 0.5) * 30, -8 - r() * 20], k * 3);
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: "#ffd9e1", size: 0.04, transparent: true, opacity: 0.45, depthWrite: false })
    );
    scene.add(stars);

    /* ---------------- camera flight ---------------- */
    const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
    const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, "centripetal");
    const isMobile = () => mount.clientWidth / mount.clientHeight < 0.8;
    const camAt = (t: number, P: THREE.Vector3, L: THREE.Vector3) => {
      const n = KEYS.length;
      let u = 1;
      if (t <= 0) u = 0;
      else if (t < KEYS[n - 1][0]) {
        let i = 0;
        while (KEYS[i + 1][0] <= t) i++;
        let f = (t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]);
        if (i === 0 || i === n - 2) f = ease(f); // start and land softly
        u = (i + f) / (n - 1);
      }
      posCurve.getPoint(u, P);
      lookCurve.getPoint(u, L);
      // portrait screens: step back on the wide shots so the whole flower fits
      if (isMobile()) {
        const d = P.distanceTo(L);
        const k = 1 + 0.3 * Math.min(1, Math.max(0, (d - 2.5) / 4));
        P.sub(L).multiplyScalar(k).add(L);
      }
    };
    const heroFrame = (P: THREE.Vector3, L: THREE.Vector3) => {
      P.set(0.4, 3.4, 5.6);
      L.set(0, 0.75, 0);
      if (isMobile()) P.multiplyScalar(1.35);
    };

    /* ---------------- code panel ---------------- */
    let codeKey = "";
    const renderCode = (lf: number) => {
      const N = LANGUAGES.length;
      const full = Math.min(N, Math.floor(lf));
      const chars = full < N ? Math.floor((lf - full) * CODE_LEN[full]) : 0;
      const key = full + ":" + chars;
      if (key === codeKey || !codeRef.current) return;
      codeKey = key;
      const row = (no: number, html: string, caret = false) =>
        `<div class="ln"><b>${no}</b><span>${html}${caret ? '<i class="caret"></i>' : ""}</span></div>`;
      const rowsOut: string[] = [];
      for (let i = Math.max(-1, full - 8); i <= full; i++) {
        if (i === -1) rowsOut.push(row(1, '<span class="p">[</span>', full === 0 && chars === 0));
        else if (i < full) rowsOut.push(row(i + 2, codeHTML(i, Infinity)));
        else if (i < N) rowsOut.push(row(i + 2, codeHTML(i, chars), true));
        else rowsOut.push(row(N + 2, '<span class="p">]</span>', true));
      }
      codeRef.current.innerHTML = rowsOut.join("");
    };

    /* ---------------- timeline ---------------- */
    let t0 = performance.now();
    let running = false;
    let handed = false;
    let finished = false;
    let endCaptured = false;
    let lastPhase = -1;
    let lastSent = -1;
    let lastLang = -1;
    let lastStatus = "";
    let late = false;
    const fmt = new Intl.NumberFormat("en-US");
    const P = new THREE.Vector3();
    const L = new THREE.Vector3();
    const endP = new THREE.Vector3();
    const endL = new THREE.Vector3();
    const heroP = new THREE.Vector3();
    const heroL = new THREE.Vector3();

    const finish = () => {
      if (finished) return;
      finished = true;
      finishFilm();
    };
    const restart = () => {
      startFilm();
      t0 = performance.now();
      handed = false;
      finished = false;
      endCaptured = false;
      late = false;
      uiRef.current?.classList.remove("late");
      controls.enabled = false;
      controls.autoRotate = false;
      setShowQuote(false);
      lastPhase = -1;
      codeKey = "";
    };
    restartRef.current = restart;
    skipRef.current = () => {
      if (finished) return;
      t0 = Math.min(t0, performance.now() - FILM.end * 1000);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && document.documentElement.classList.contains("film")) skipRef.current();
    };
    window.addEventListener("keydown", onKey);
    const onReplay = () => {
      if (opened) restart();
    };
    window.addEventListener(REPLAY_EVENT, onReplay);

    const resize = () => {
      const w = mount.clientWidth,
        h = mount.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      uniforms.uScreen.value = w / h;
      camera.updateProjectionMatrix();
    };
    // the stage changes size when the film hands over to the page
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // only animate while visible, and only once the site has been opened
    let opened = false;
    let visible = false;
    const sync = () => {
      const was = running;
      running = opened && visible;
      if (running && !was) loop();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(mount);
    let safety = 0;
    const stopOpen = onOpen(() => {
      opened = true;
      if (reduce) {
        // no film: show the finished flower and build the page right away
        t0 = performance.now() - FILM.end * 1000;
      } else {
        restart();
        // never leave the page locked, whatever happens to the animation
        safety = window.setTimeout(finish, (FILM.end + 8) * 1000);
      }
      sync();
    });

    const tStart = performance.now();
    let raf = 0;

    function loop() {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const el = (now - t0) / 1000;
      uniforms.uTime.value = (now - tStart) / 1000;
      uniforms.uMouseOn.value += (mouseTarget - uniforms.uMouseOn.value) * 0.08;
      pulseV *= 0.93;
      uniforms.uPulse.value = Math.sin((1 - pulseV) * Math.PI) * pulseV * 1.6;

      // fast at first, then the last words settle in
      const p = Math.min(1, el / FILM.build);
      const build = (1 - Math.pow(1 - p, 1.7)) * 1.1;
      const bloomT = Math.max(0, Math.min(1.1, (el - FILM.bloomAt) / FILM.bloomDur));
      uniforms.uBuild.value = build;
      uniforms.uBloom.value = bloomT;

      // counters + the code being written
      const b1 = Math.min(1, build);
      const written = Math.min(total, Math.floor(b1 * total));
      const lf = b1 * LANGUAGES.length;
      const langs = Math.min(LANGUAGES.length, Math.ceil(lf));
      if (written !== lastSent) {
        lastSent = written;
        const txt = fmt.format(written);
        if (sentRef.current) sentRef.current.textContent = txt;
        if (fSentRef.current) fSentRef.current.textContent = txt;
      }
      if (langs !== lastLang) {
        lastLang = langs;
        if (langRef.current) langRef.current.textContent = String(langs);
        if (fLangRef.current) fLangRef.current.textContent = String(langs);
      }
      renderCode(build >= 1 ? LANGUAGES.length + 1 : lf);
      const status =
        build < 1 ? "Writing" : el < FILM.bloomAt ? "Placing every word" : el < FILM.bloomAt + FILM.bloomDur ? "Blooming" : "Done · for you";
      if (status !== lastStatus && statusRef.current) {
        lastStatus = status;
        statusRef.current.textContent = status;
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, el / FILM.end)})`;
      if (!late && el > FILM.quoteAt) {
        late = true;
        uiRef.current?.classList.add("late");
      }

      const ph = build < 0.7 ? 0 : build < 1.08 ? 1 : el < FILM.quoteAt ? 2 : 3;
      if (ph !== lastPhase) {
        lastPhase = ph;
        setPhase(ph);
        if (ph === 3) setShowQuote(true);
      }

      // camera: the flight, then hand the flower over to the page
      if (!handed) {
        if (el < FILM.end) {
          camAt(el, P, L);
        } else {
          if (!endCaptured) {
            endCaptured = true;
            camAt(FILM.end, endP, endL);
            finish();
          }
          const k = ease(Math.min(1, (el - FILM.end) / FILM.settle));
          heroFrame(heroP, heroL);
          P.lerpVectors(endP, heroP, k);
          L.lerpVectors(endL, heroL, k);
          if (k >= 1) {
            handed = true;
            controls.target.copy(heroL);
            controls.enabled = true;
            controls.autoRotate = true;
          }
        }
        camera.position.copy(P);
        camera.lookAt(L);
        if (handed) controls.update();
      } else {
        controls.update();
      }

      stars.rotation.z += 0.0002;
      renderer.render(scene, camera);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      running = false;
      stopOpen();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(REPLAY_EVENT, onReplay);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", pm);
      renderer.domElement.removeEventListener("pointerleave", pl);
      renderer.domElement.removeEventListener("pointerdown", pd);
      renderer.domElement.removeEventListener("pointerup", pu);
      geo.dispose();
      plane.dispose();
      mat.dispose();
      disposed = true;
      (uniforms.uAtlas.value as THREE.Texture).dispose();
      starGeo.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [total]);

  return (
    <section className="hero" id="flower">
      <div className="hero-stage" ref={mountRef} data-cursor="Touch">
        {!webgl && <p className="nogl">Your browser can’t draw the flower, but every word is still here.</p>}
        <p className={`hero-quote ${showQuote ? "on" : ""}`}>
          {content.quote[0]}
          <br />
          {content.quote[1]}
        </p>
      </div>

      {/* the opening film's overlay: live counters, the words being written, skip */}
      <div className="film-ui" ref={uiRef}>
        <div className="film-hud" aria-hidden>
          <div>
            <span>Sentences written</span>
            <b ref={fSentRef}>0</b>
          </div>
          <div>
            <span>Languages</span>
            <b>
              <span ref={fLangRef}>0</span>
              <small>/{LANGUAGES.length}</small>
            </b>
          </div>
        </div>
        <div className="film-code" aria-hidden>
          <div className="fc-bar">
            <span className="fc-file">languages.json</span>
            <span className="fc-status">
              <i />
              <span ref={statusRef}>Writing</span>
            </span>
          </div>
          <div className="fc-body" ref={codeRef} />
        </div>
        <button className="film-skip" onClick={() => skipRef.current()}>
          Skip intro
          <i>
            <b ref={barRef} />
          </i>
        </button>
      </div>

      <div className="hero-copy">
        <p className="kicker">A love letter in {LANGUAGES.length} languages</p>
        <h1>
          I wrote <em>“I love you”</em> {total.toLocaleString("en-US")} times.
        </h1>
        <p className="hero-sub">{content.heroSub}</p>

        <dl className="hero-stats">
          <div>
            <dt>Sentences written</dt>
            <dd>
              <span ref={sentRef}>0</span>
            </dd>
          </div>
          <div>
            <dt>Languages</dt>
            <dd>
              <span ref={langRef}>0</span>
              <small>/{LANGUAGES.length}</small>
            </dd>
          </div>
        </dl>

        <ol className="hero-steps" aria-label="Progress">
          {PHASES.map((p, k) => (
            <li key={p} className={k <= phase ? "on" : ""}>
              {p}
            </li>
          ))}
        </ol>

        <div className="hero-actions">
          <button className="link-btn magnet" onClick={() => restartRef.current()}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
            </svg>
            Watch it again
          </button>
          {phase === 3 && <span className="hint">Touch the words, tap the flower, drag to turn it, zoom in to read.</span>}
        </div>
      </div>

      <a href="#story" className="scroll-cue" aria-label="Scroll down">
        <span />
      </a>
    </section>
  );
}

function ease(t: number) {
  return t * t * (3 - 2 * t);
}
