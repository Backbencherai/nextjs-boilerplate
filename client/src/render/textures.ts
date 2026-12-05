// Procedural, original canvas textures (no external files needed), plus optional Poly Haven maps.
import * as THREE from "three";
import { mulberry32 } from "../../../shared/map";

export function canvas(w: number, h = w) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
}

// --- value noise (tileable) -----------------------------------------------------------
export function makeNoise(seed: number, period: number) {
  const r = mulberry32(seed);
  const g = new Float32Array(period * period).map(() => r());
  const at = (i: number, j: number) => g[((j % period + period) % period) * period + ((i % period + period) % period)];
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
export function fbm(n: (x: number, y: number) => number, x: number, y: number, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; }
  return s;
}

function tex(c: HTMLCanvasElement, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Height field -> colour + tangent-space normal map. */
function heightMaps(size: number, seed: number, period: number, color: (h: number, x: number, y: number) => [number, number, number], strength = 2.5) {
  const n = makeNoise(seed, period);
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = fbm(n, (x / size) * period, (y / size) * period, 5);
  const [cc, cx] = canvas(size), [nc, nx] = canvas(size);
  const ci = cx.createImageData(size, size), ni = nx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, h = H[i];
    const [r, g, b] = color(h, x, y);
    ci.data.set([r, g, b, 255], i * 4);
    const hx = H[y * size + ((x + 1) % size)] - H[y * size + ((x - 1 + size) % size)];
    const hy = H[((y + 1) % size) * size + x] - H[((y - 1 + size) % size) * size + x];
    let vx = -hx * strength * 10, vy = -hy * strength * 10, vz = 1;
    const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l;
    ni.data.set([(vx * 0.5 + 0.5) * 255, (vy * 0.5 + 0.5) * 255, (vz * 0.5 + 0.5) * 255, 255], i * 4);
  }
  cx.putImageData(ci, 0, 0); nx.putImageData(ni, 0, 0);
  return { map: tex(cc), normal: tex(nc, 1, false) };
}

const cache = new Map<string, unknown>();
function memo<T>(k: string, f: () => T): T { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; }

export const rockMaps = () => memo("rock", () => heightMaps(256, 11, 8, (h) => {
  const v = 95 + h * 90;
  return [v * 1.02, v * 0.97, v * 0.88];
}, 3.2));

export const forestFloorMaps = () => memo("forest", () => {
  const r = mulberry32(5);
  const m = heightMaps(256, 21, 16, (h) => [70 + h * 70, 52 + h * 50, 34 + h * 30], 1.8);
  // scatter leaves and twigs on the colour map
  const c = m.map.image as HTMLCanvasElement;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 260; i++) {
    g.save();
    g.translate(r() * 256, r() * 256); g.rotate(r() * 6.28);
    if (r() < 0.6) { g.fillStyle = `hsl(${25 + r() * 25},${35 + r() * 25}%,${22 + r() * 18}%)`; g.beginPath(); g.ellipse(0, 0, 3 + r() * 4, 1.5 + r() * 2, 0, 0, 6.28); g.fill(); }
    else { g.strokeStyle = `rgba(60,42,25,.8)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); }
    g.restore();
  }
  m.map.needsUpdate = true;
  return m;
});

export const grassDetail = () => memo("grassDetail", () => {
  const S = 256, [c, g] = canvas(S);
  const n = makeNoise(3, 8), r = mulberry32(9);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = 0.85 + fbm(n, (x / S) * 8, (y / S) * 8) * 0.3;
    img.data.set([v * 128, v * 128, v * 128, 255], (y * S + x) * 4);
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 2500; i++) {
    const x = r() * S, y = r() * S, l = 2 + r() * 5, v = r() > 0.5 ? 160 : 95;
    g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y - l); g.stroke();
  }
  return tex(c, 1, false);
});

export const planksTex = () => memo("planks", () => {
  const W = 256, H = 512, [c, g] = canvas(W, H), r = mulberry32(17);
  const boards = 6, bw = W / boards;
  for (let b = 0; b < boards; b++) {
    const base = 92 + r() * 30;
    g.fillStyle = `rgb(${base * 1.05},${base * 0.86},${base * 0.66})`;
    g.fillRect(b * bw, 0, bw, H);
    for (let k = 0; k < 70; k++) { // grain
      const x = b * bw + r() * bw, a = 0.05 + r() * 0.12;
      g.strokeStyle = `rgba(${r() > 0.5 ? "40,28,18" : "200,190,170"},${a})`;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, H * 0.3, x - 4, H * 0.6, x + 2, H); g.stroke();
    }
    if (r() < 0.6) { g.fillStyle = "rgba(40,28,18,.5)"; g.beginPath(); g.ellipse(b * bw + bw / 2, r() * H, 3, 6, 0, 0, 6.28); g.fill(); }
    g.fillStyle = "rgba(25,18,12,.85)"; g.fillRect(b * bw, 0, 2, H);
    g.fillStyle = "rgba(60,60,60,.8)"; for (const y of [30, H - 30]) { g.fillRect(b * bw + bw / 2 - 2, y, 4, 4); }
  }
  // weathering: greyed top and dark bottom
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(180,180,170,.18)"); grad.addColorStop(0.85, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(30,25,15,.35)");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  return tex(c);
});

export const roofTex = () => memo("roof", () => {
  const S = 256, [c, g] = canvas(S), r = mulberry32(23);
  g.fillStyle = "#5b4a3d"; g.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < 8; i++) {
    const x = i * 32 + (j % 2) * 16, v = 70 + r() * 35;
    g.fillStyle = `rgb(${v * 1.05},${v * 0.9},${v * 0.78})`;
    g.fillRect(x + 1, j * rh + 1, 30, rh - 2);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 1, j * rh + rh - 5, 30, 4);
    if (r() < 0.25) { g.fillStyle = "rgba(90,110,60,.35)"; g.fillRect(x + 4, j * rh + 4, 10 + r() * 14, 6); }
  }
  return tex(c);
});

export const strawTex = () => memo("straw", () => {
  const S = 256, [c, g] = canvas(S), r = mulberry32(31);
  g.fillStyle = "#b89a55"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1800; i++) {
    const x = r() * S, y = r() * S, a = r() * 6.28, l = 6 + r() * 16, v = 150 + r() * 80;
    g.strokeStyle = `rgba(${v},${v * 0.82},${v * 0.42},.8)`; g.lineWidth = 1 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return tex(c);
});

export const gravelTex = () => memo("gravel", () => {
  const S = 256, [c, g] = canvas(S), r = mulberry32(41);
  g.fillStyle = "#7d776c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const v = 90 + r() * 100;
    g.fillStyle = `rgb(${v},${v * 0.96},${v * 0.9})`;
    g.beginPath(); g.ellipse(r() * S, r() * S, 1.5 + r() * 3.5, 1.2 + r() * 2.5, r() * 3, 0, 6.28); g.fill();
  }
  return tex(c);
});

export const beltTex = () => memo("belt", () => {
  const [c, g] = canvas(64, 128);
  g.fillStyle = "#26282a"; g.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 16) { g.fillStyle = "#3a3d40"; g.fillRect(0, y, 64, 5); g.fillStyle = "#181a1b"; g.fillRect(0, y + 5, 64, 2); }
  return tex(c);
});

export type FeatherKind = "goose" | "turkey" | "ostrich" | "gooseWing" | "turkeyTail" | "ostrichPlume";
export const featherTex = (kind: FeatherKind) => memo("feather-" + kind, () => {
  const S = 128, [c, g] = canvas(S), r = mulberry32(kind.length * 97);
  const pal: Record<FeatherKind, [string, string, string]> = {
    goose: ["#8d867a", "#6e675c", "#c9c2b2"],
    gooseWing: ["#6f6a62", "#4d4943", "#bdb6a6"],
    turkey: ["#3a2a1f", "#5d3d22", "#9b7a3c"],
    turkeyTail: ["#4a3322", "#2a1c13", "#c8b07a"],
    ostrich: ["#232120", "#141312", "#4a4743"],
    ostrichPlume: ["#e9e4da", "#c9c2b3", "#ffffff"],
  };
  const [base, dark, light] = pal[kind];
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  // scalloped feather rows
  const rows = kind.startsWith("ostrich") ? 10 : 8;
  for (let j = 0; j < rows + 1; j++) for (let i = 0; i < 9; i++) {
    const x = i * (S / 8) + (j % 2) * (S / 16), y = j * (S / rows);
    g.fillStyle = r() > 0.5 ? dark : base;
    g.beginPath(); g.ellipse(x, y, S / 15, S / rows * 0.75, 0, 0, Math.PI); g.fill();
    g.strokeStyle = light; g.globalAlpha = kind === "turkey" ? 0.7 : 0.45; g.lineWidth = kind === "turkey" ? 2 : 1.2;
    g.beginPath(); g.ellipse(x, y, S / 15, S / rows * 0.75, 0, 0.15, Math.PI - 0.15); g.stroke();
    g.globalAlpha = 1;
  }
  if (kind === "turkeyTail") for (let j = 0; j < 4; j++) { g.fillStyle = j % 2 ? "#1e140d" : "#a8834a"; g.fillRect(0, S - 18 - j * 9, S, 4); }
  // fine barbs
  for (let k = 0; k < 500; k++) { g.strokeStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},.07)`; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 5); g.stroke(); }
  const t = tex(c);
  if (kind !== "turkeyTail") t.repeat.set(4, 3); // small feathers across the lathed body
  return t;
});

export type ShellKind = "goose" | "turkey" | "ostrich" | "marked";
export const shellTex = (kind: ShellKind) => memo("shell-" + kind, () => {
  const W = 256, H = 128, [c, g] = canvas(W, H), r = mulberry32(kind.length * 131 + 7);
  const base: Record<ShellKind, string> = { goose: "#efe9dc", turkey: "#d9bf98", ostrich: "#efe3c6", marked: "#cfe3d8" };
  g.fillStyle = base[kind]; g.fillRect(0, 0, W, H);
  const n = makeNoise(kind.length, 16);
  const img = g.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (fbm(n, (x / W) * 16, (y / H) * 8, 3) - 0.5) * 18;
    const i = (y * W + x) * 4; img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v;
  }
  g.putImageData(img, 0, 0);
  const speck = kind === "turkey" ? 420 : kind === "marked" ? 520 : kind === "ostrich" ? 900 : 60;
  for (let i = 0; i < speck; i++) {
    const x = r() * W, y = r() * H;
    if (kind === "ostrich") { g.fillStyle = "rgba(150,130,100,.35)"; g.beginPath(); g.arc(x, y, 0.8 + r() * 1.2, 0, 6.28); g.fill(); continue; }
    const big = kind === "marked" ? r() < 0.35 : r() < 0.15;
    g.fillStyle = kind === "marked" ? (r() < 0.5 ? "rgba(60,40,25,.85)" : "rgba(200,140,40,.9)") : kind === "turkey" ? `rgba(${110 + r() * 40},${70 + r() * 20},${40},.75)` : "rgba(160,150,130,.4)";
    g.beginPath(); g.ellipse(x, y, big ? 3 + r() * 3 : 0.8 + r() * 1.5, big ? 2 + r() * 2 : 0.8 + r(), r() * 3, 0, 6.28); g.fill();
  }
  return tex(c);
});

export function radialTex(inner = "rgba(0,0,0,0.55)", outer = "rgba(0,0,0,0)", size = 128) {
  return memo(`radial-${inner}-${outer}`, () => {
    const [c, g] = canvas(size);
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, inner); grd.addColorStop(1, outer);
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}

export function waterNormal() {
  return memo("waterN", () => heightMaps(128, 77, 8, () => [0, 0, 0], 1.2).normal);
}

/** Optional Poly Haven maps (run `npm run fetch-textures`). Falls back to procedural maps. */
export async function loadPolyHaven(name: "forest_floor" | "rock_boulder_dry") {
  const base = `/textures/polyhaven/${name}`;
  try {
    const avail: Record<string, boolean> = await fetch("/textures/polyhaven/available.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    if (!avail[name]) return null;
    const L = new THREE.TextureLoader();
    const load = (s: string, srgb: boolean) => L.loadAsync(`${base}_${s}_1k.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
    const [map, normal, rough] = await Promise.all([load("diff", true), load("nor_gl", false), load("rough", false)]);
    return { map, normal, rough };
  } catch { return null; }
}

export function labelTexture(text: string, color = "#ffffff", bg = "rgba(20,30,15,0.6)", font = 40) {
  const [c, g] = canvas(512, 96);
  g.font = `bold ${font}px Trebuchet MS, sans-serif`;
  const w = Math.min(500, g.measureText(text).width + 36);
  g.fillStyle = bg;
  const x = (512 - w) / 2;
  g.beginPath(); g.roundRect(x, 14, w, 68, 22); g.fill();
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
