/* ──────────────────────────────────────────────────────────────
   A square code another phone can scan, for when they sit next to each
   other. Drawn here: no picture is asked for from anywhere.
   (ISO/IEC 18004, byte mode, levels L and M)
   ────────────────────────────────────────────────────────────── */

const ECC = {
  L: { per: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], blocks: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], bits: 1 },
  M: { per: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28], blocks: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49], bits: 0 },
} as const;
type Level = keyof typeof ECC;

/** how many squares are left for data in a code of this size */
function room(v: number) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const k = Math.floor(v / 7) + 2;
    n -= (25 * k - 10) * k - 55;
    if (v >= 7) n -= 36;
  }
  return n;
}
const dataBytes = (v: number, l: Level) => Math.floor(room(v) / 8) - ECC[l].per[v - 1] * ECC[l].blocks[v - 1];

const mul = (x: number, y: number) => {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
};
function generator(n: number) {
  const g = new Uint8Array(n);
  g[n - 1] = 1;
  let root = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      g[j] = mul(g[j], root);
      if (j + 1 < n) g[j] ^= g[j + 1];
    }
    root = mul(root, 2);
  }
  return g;
}
function remainder(data: Uint8Array, g: Uint8Array) {
  const r = new Uint8Array(g.length);
  for (const b of data) {
    const f = b ^ r[0];
    r.copyWithin(0, 1);
    r[r.length - 1] = 0;
    for (let i = 0; i < r.length; i++) r[i] ^= mul(g[i], f);
  }
  return r;
}

export type Code = { size: number; dark: (x: number, y: number) => boolean };

/** null when the text is too long for any code (about 2,900 letters) */
export function qr(text: string): Code | null {
  const data = new TextEncoder().encode(text);
  let v = 0;
  let l: Level = "M";
  const fits = (k: number, level: Level) => 4 + (k < 10 ? 8 : 16) + data.length * 8 <= dataBytes(k, level) * 8;
  for (let k = 1; k <= 40 && !v; k++) if (fits(k, "L")) v = k;
  if (!v) return null;
  // the stronger kind when it costs nothing or stays easy to scan
  if (!fits(v, "M")) {
    if (v <= 8 && fits(v + 1, "M")) v += 1;
    else l = "L";
  }

  // the text, then filler
  const bits: number[] = [];
  const put = (n: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((n >>> i) & 1);
  };
  put(4, 4);
  put(data.length, v < 10 ? 8 : 16);
  data.forEach((b) => put(b, 8));
  const cap = dataBytes(v, l) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
  const bytes = new Uint8Array(bits.length / 8);
  bits.forEach((b, i) => (bytes[i >>> 3] |= b << (7 - (i & 7))));

  // cut in blocks, each with its own repair bytes, then shuffled together
  const nb = ECC[l].blocks[v - 1];
  const ne = ECC[l].per[v - 1];
  const raw = Math.floor(room(v) / 8);
  const short = nb - (raw % nb);
  const len = Math.floor(raw / nb);
  const g = generator(ne);
  const blocks: { d: Uint8Array; e: Uint8Array }[] = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = bytes.slice(k, (k += len - ne + (i < short ? 0 : 1)));
    blocks.push({ d, e: remainder(d, g) });
  }
  const all: number[] = [];
  for (let i = 0; i <= len - ne; i++) for (const b of blocks) if (i < b.d.length) all.push(b.d[i]);
  for (let i = 0; i < ne; i++) for (const b of blocks) all.push(b.e[i]);

  // the parts every code has
  const size = v * 4 + 17;
  const m = Array.from({ length: size }, () => new Uint8Array(size));
  const fixed = Array.from({ length: size }, () => new Uint8Array(size));
  const set = (x: number, y: number, on: boolean | number) => {
    m[y][x] = on ? 1 : 0;
    fixed[y][x] = 1;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const [x, y] = [cx + dx, cy + dy];
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
  if (v >= 2) {
    const n = Math.floor(v / 7) + 2;
    const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    const at = [6];
    for (let p = size - 7; at.length < n; p -= step) at.splice(1, 0, p);
    at.forEach((x, i) =>
      at.forEach((y, j) => {
        if ((!i && !j) || (!i && j === n - 1) || (i === n - 1 && !j)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      })
    );
  }
  const format = (mask: number) => {
    const d = (ECC[l].bits << 3) | mask;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = ((d << 10) | r) ^ 0x5412;
    const bit = (i: number) => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, 1);
  };
  format(0);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const f = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const [a, b] = [size - 11 + (i % 3), Math.floor(i / 3)];
      set(a, b, (f >>> i) & 1);
      set(b, a, (f >>> i) & 1);
    }
  }

  // the data runs up and down in columns of two
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - k : k;
        if (!fixed[y][x] && i < all.length * 8) {
          m[y][x] = (all[i >>> 3] >>> (7 - (i & 7))) & 1;
          i++;
        }
      }
  }

  // eight patterns to lay over it: the one with the fewest confusing spots wins
  const M: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const lay = (k: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && M[k](x, y)) m[y][x] ^= 1;
  };
  const score = () => {
    let p = 0;
    let on = 0;
    for (const flip of [false, true])
      for (let a = 0; a < size; a++) {
        let run = 0;
        let last = -1;
        let past = 0;
        for (let b = 0; b < size; b++) {
          const c = flip ? m[b][a] : m[a][b];
          if (c === last) run++;
          else [run, last] = [1, c];
          if (run === 5) p += 3;
          else if (run > 5) p += 1;
          past = ((past << 1) | c) & 0x7ff;
          if (b >= 10 && (past === 0b10111010000 || past === 0b00001011101)) p += 40;
          if (!flip) on += c;
        }
      }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    return p + Math.floor(Math.abs((on * 20) / (size * size) - 10)) * 10;
  };
  let best = 0;
  let low = Infinity;
  for (let k = 0; k < 8; k++) {
    lay(k);
    format(k);
    const s = score();
    if (s < low) [low, best] = [s, k];
    lay(k);
  }
  lay(best);
  format(best);
  return { size, dark: (x, y) => m[y]?.[x] === 1 };
}

/** the whole code as one line to draw, with room around it */
export function qrPath(c: Code, quiet = 3) {
  let d = "";
  for (let y = 0; y < c.size; y++)
    for (let x = 0; x < c.size; x++) {
      if (!c.dark(x, y)) continue;
      let w = 1;
      while (c.dark(x + w, y)) w++;
      d += `M${x + quiet} ${y + quiet}h${w}v1h-${w}z`;
      x += w - 1;
    }
  return { d, box: c.size + quiet * 2 };
}
