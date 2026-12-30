import * as THREE from "three";
import type { LayerTex, Mark, Sport } from "./sports";

/** Small seeded generator, so a surface looks the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const make = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
};

let grain: HTMLCanvasElement | null = null;
/** Neutral speckle laid over every painted surface. */
export function grainTile() {
  if (grain) return grain;
  const [c, g] = make(256, 256);
  const d = g.createImageData(256, 256);
  const r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = r();
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 0;
    d.data[i + 3] = Math.abs(v - 0.5) * 46;
  }
  g.putImageData(d, 0, 0);
  return (grain = c);
}

let fibre: HTMLCanvasElement | null = null;
/** Short strokes in every direction: grass, seen from a metre or two away. */
export function fibreTexture() {
  if (!fibre) {
    const [c, g] = make(512, 512), r = rng(19);
    g.fillStyle = "#6a6a6a"; g.fillRect(0, 0, 512, 512);
    g.lineCap = "round";
    for (let i = 0; i < 15000; i++) {
      const x = r() * 512, y = r() * 512, a = r() * 6.3, l = 4 + r() * 11, v = Math.round(40 + r() * 190);
      g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 0.8 + r() * 1.3;
      for (const ox of [0, x < 16 ? 512 : x > 496 ? -512 : 0]) for (const oy of [0, y < 16 ? 512 : y > 496 ? -512 : 0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
    fibre = c;
  }
  const t = new THREE.CanvasTexture(fibre);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Interlocking pavers, as laid round Indian clubs and housing societies. */
export function paverTexture() {
  const [c, g] = make(512, 512), r = rng(41);
  g.fillStyle = "#4a4a4a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
    const v = Math.round(112 + r() * 62), ox = (y % 2) * 32;
    g.fillStyle = `rgb(${v},${v},${v})`;
    for (const w of x < 0 ? [0, 512] : [0]) { g.beginPath(); g.rect(x * 64 + ox + 1.5 + w, y * 32 + 1.5, 61, 29); g.fill(); }
  }
  for (let i = 0; i < 9000; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},.09)`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function bumpTexture(repeat: [number, number]) {
  const [c, g] = make(256, 256);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3; i++) g.drawImage(grainTile(), 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}

function planks(g: CanvasRenderingContext2D, w: number, h: number, board: number) {
  const r = rng(11);
  for (let y = 0; y < h; y += board) {
    let x = -r() * board * 14;
    while (x < w) {
      const len = board * (9 + r() * 16);
      g.fillStyle = r() > 0.5 ? `rgba(80,40,10,${r() * 0.13})` : `rgba(255,232,190,${r() * 0.08})`;
      g.fillRect(x, y, len, board);
      g.strokeStyle = "rgba(90,50,20,.13)";
      g.lineWidth = Math.max(0.5, board * 0.04);
      for (let k = 0; k < 3; k++) {
        const yy = y + board * r();
        g.beginPath();
        g.moveTo(x, yy);
        g.bezierCurveTo(x + len * 0.3, yy + board * 0.3 * (r() - 0.5), x + len * 0.7, yy + board * 0.3 * (r() - 0.5), x + len, yy);
        g.stroke();
      }
      g.fillStyle = "rgba(50,25,8,.4)";
      g.fillRect(x, y, Math.max(1, board * 0.05), board);
      x += len;
    }
    g.fillStyle = "rgba(50,25,8,.32)";
    g.fillRect(0, y, w, Math.max(1, board * 0.05));
  }
}

/** A rounded rectangle, without relying on canvas roundRect: older Safari doesn't have it. */
function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawMark(g: CanvasRenderingContext2D, m: Mark, lw: number) {
  g.beginPath();
  g.setLineDash("dash" in m && m.dash ? [lw * 4, lw * 4] : []);
  if (m.t === "l") {
    g.moveTo(m.p[0], m.p[1]);
    g.lineTo(m.p[2], m.p[3]);
    g.stroke();
  } else if (m.t === "a") {
    g.arc(m.c[0], m.c[1], m.r, m.a[0], m.a[1]);
    g.stroke();
  } else if (m.t === "dot") {
    g.arc(m.c[0], m.c[1], Math.max(0.11, lw * 0.95), 0, 7);
    g.fillStyle = "#fff";
    g.fill();
  } else {
    if (m.round) rounded(g, ...m.p, m.round);
    else g.rect(...m.p);
    if (m.fill) {
      g.fillStyle = m.fill;
      g.fill();
    }
    if (m.line) g.stroke();
  }
}

/** Paints a whole court, run-off included, at the given pixel width. */
export function paintCourt(s: Sport, width: number) {
  const [L, W] = s.total;
  const px = width / L;
  const [c, g] = make(width, Math.round(W * px));
  g.fillStyle = s.colors.apron;
  g.fillRect(0, 0, c.width, c.height);

  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(px, px);
  const [l, w] = s.size;
  const oval = s.kit === "cricket", corner = oval ? 65 : s.kit === "skating" ? 10 : 0;
  if (s.kit !== "track") {
    g.beginPath();
    rounded(g, -l / 2, -w / 2, l, w, corner);
    g.fillStyle = s.colors.court;
    g.fill();
  }
  // Fills go down before the surface texture so wood grain and mowing bands show through them.
  for (const m of s.marks) if (m.t === "r" && m.fill) drawMark(g, { ...m, line: false }, 0);
  if (s.finish === "turf" || s.kit === "track") {
    const bands = s.kit === "padel" || s.kit === "box" ? 0 : 14;
    g.save();
    g.beginPath();
    if (s.kit === "track") rounded(g, -78.695, -36.5, 157.39, 73, 36.5);
    else if (oval) rounded(g, -l / 2, -w / 2, l, w, 65);
    else g.rect(-l / 2, -w / 2, l, w);
    g.clip();
    g.fillStyle = "rgba(225,255,170,.1)";
    for (let i = 0; i < bands; i += 2) g.fillRect(-l / 2 + (i * l) / bands, -w / 2, l / bands, w);
    g.restore();
  }
  g.restore();

  if (s.finish === "wood") planks(g, c.width, c.height, Math.max(5, 0.1 * px));
  g.fillStyle = g.createPattern(grainTile(), "repeat")!;
  g.fillRect(0, 0, c.width, c.height);

  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(px, px);
  g.strokeStyle = s.kit === "squash" ? "#b3262b" : "#f7f8f4";
  g.lineWidth = Math.max(s.lineW, 2.6 / px);
  for (const m of s.marks) if (!(m.t === "r" && !m.line)) drawMark(g, m.t === "r" ? { ...m, fill: undefined } : m, g.lineWidth);
  g.restore();
  return c;
}

export function toTexture(c: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function netTexture(rx: number, ry: number, color = "#111") {
  const [c, g] = make(64, 64);
  g.strokeStyle = color;
  g.lineWidth = 7;
  g.strokeRect(0, 0, 64, 64);
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

/** The 32 faces of a football as points on a sphere: 12 pentagons, then 20 hexagons. */
export function footballFaces() {
  const f = (1 + Math.sqrt(5)) / 2, pent: THREE.Vector3[] = [], hex: THREE.Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) pent.push(new THREE.Vector3(0, a, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(b, 0, a));
  pent.forEach((v) => v.normalize());
  const near = (i: number, j: number) => pent[i].dot(pent[j]) > 0.4;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++)
    if (near(i, j) && near(j, k) && near(i, k)) hex.push(pent[i].clone().add(pent[j]).add(pent[k]).normalize());
  return [...pent.map((v) => v.divideScalar(2.327)), ...hex.map((v) => v.divideScalar(2.267))];
}

/** Each sport's ball, unwrapped: panels, seams and felt. */
export function ballTexture(s: Sport) {
  const W = 256, H = 128, [c, g] = make(W, H), base = new THREE.Color(s.ball.color), d = g.createImageData(W, H);
  const faces = s.kit === "football" || s.kit === "futsal" ? footballFaces() : null, v = new THREE.Vector3(), out = new THREE.Color(), r = rng(5);
  const kit = s.kit;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = ((x + 0.5) / W) * Math.PI * 2, b = ((y + 0.5) / H) * Math.PI;
    v.set(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b));
    out.copy(base);
    if (faces) {
      let m = -1, n = -1, w = 0;
      faces.forEach((f, i) => { const q = v.dot(f); if (q > m) { n = m; m = q; w = i; } else if (q > n) n = q; });
      out.set(w < 12 ? (kit === "futsal" ? "#e8512f" : "#10151c") : "#f6f7f4");
      if (m - n < 0.006) out.set("#20262c");
    } else if (kit === "basketball") {
      const seam = Math.min(Math.abs(v.x), Math.abs(v.y), Math.abs(Math.hypot(v.x - 0.98, v.y * 0.72) - 0.72), Math.abs(Math.hypot(v.x + 0.98, v.y * 0.72) - 0.72));
      if (seam < 0.022) out.set("#1b1512");
    } else if (kit === "volleyball" || kit === "handball") {
      const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), u = m === Math.abs(v.x) ? v.y / v.x : m === Math.abs(v.y) ? v.z / v.y : v.x / v.z, k = Math.floor((u + 1) * 1.5);
      if (k === 1) out.set(kit === "handball" ? "#d23b32" : "#1f5fae");
      if (Math.abs(((u + 1) * 1.5) % 1 - 0.5) > 0.46) out.multiplyScalar(0.55);
    } else if (kit === "tennis" || kit === "padel") {
      const seam = Math.abs(v.y * 0.9 - Math.sin(Math.atan2(v.x, v.z) * 2) * 0.42);
      if (seam < 0.05) out.set("#f2f5e4");
    } else if (kit === "cricket" || kit === "box") {
      if (Math.abs(v.y) < 0.09) out.lerp(new THREE.Color("#f4ead2"), Math.abs(v.y) < 0.02 ? 0.2 : 0.8);
    } else if (kit === "pickleball") {
      const u = Math.sin(a * 5) * Math.sin(b * 5);
      if (u > 0.78) out.multiplyScalar(0.3);
    }
    const i = (y * W + x) * 4, n = 0.94 + r() * 0.08, q = out.getHex(THREE.SRGBColorSpace);
    d.data[i] = (q >> 16) * n; d.data[i + 1] = ((q >> 8) & 255) * n; d.data[i + 2] = (q & 255) * n; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return toTexture(c, 4);
}

/** Cut-section materials for the layer model. */
export function layerTexture(kind: LayerTex, color: string) {
  const S = 512;
  const [c, g] = make(S, S);
  const r = rng(kind.length * 31 + color.charCodeAt(2));
  g.fillStyle = color;
  g.fillRect(0, 0, S, S);
  const stones = (n: number, lo: number, hi: number, a: number) => {
    for (let i = 0; i < n; i++) {
      const x = r() * S, y = r() * S, q = lo + r() * (hi - lo), k = 5 + Math.floor(r() * 4), rot = r() * 6;
      const pts = Array.from({ length: k }, (_, j) => {
        const an = rot + (j / k) * Math.PI * 2, d = q * (0.7 + r() * 0.4);
        return [Math.cos(an) * d, Math.sin(an) * d * 0.8];
      });
      const shade = r();
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        if (Math.abs(x + ox - S / 2) > S / 2 + hi || Math.abs(y + oy - S / 2) > S / 2 + hi) continue;
        const path = (dx: number, dy: number) => {
          g.beginPath();
          pts.forEach(([a1, b], j) => (j ? g.lineTo : g.moveTo).call(g, x + ox + a1 + dx, y + oy + b + dy));
          g.closePath();
        };
        path(q * 0.12, q * 0.18);
        g.fillStyle = "rgba(0,0,0,.4)";
        g.fill();
        path(0, 0);
        g.fillStyle = color;
        g.fill();
        g.fillStyle = shade > 0.5 ? `rgba(255,250,240,${(shade - 0.5) * a})` : `rgba(0,0,0,${(0.5 - shade) * a})`;
        g.fill();
      }
    }
  };
  if (kind === "stone") stones(420, 14, 34, 0.75);
  if (kind === "fine") stones(2600, 4, 10, 0.7);
  if (kind === "asphalt") stones(3600, 3, 8, 0.5);
  if (kind === "granule") stones(4200, 3, 7, 0.75);
  if (kind === "rubber") stones(3600, 3, 7, 0.35);
  if (kind === "soil") {
    stones(1500, 2, 9, 0.45);
    stones(20, 9, 20, 0.6);
  }
  if (kind === "concrete") stones(160, 5, 15, 0.22);
  if (kind === "plank") planks(g, S, S, 42);
  if (kind === "timber") planks(g, S, S, 12);
  g.fillStyle = g.createPattern(grainTile(), "repeat")!;
  g.fillRect(0, 0, S, S);
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
