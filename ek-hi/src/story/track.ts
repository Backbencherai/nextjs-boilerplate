export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** a soft line through some moments: every row is [when, ...values]. Flat at both ends, and never beyond a pause */
export function track(rows: number[][]) {
  const n = rows.length, w = rows[0].length - 1, slope = rows.map((r, i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)]; return Array.from({ length: w }, (_, k) => { const l = r[k + 1] - a[k + 1], q = b[k + 1] - r[k + 1]; if (i === 0 || i === n - 1 || l * q <= 0) return 0; const dl = r[0] - a[0], dq = b[0] - r[0], sl = l / dl, sq = q / dq; return (3 * (dl + dq)) / ((2 * dq + dl) / sl + (dq + 2 * dl) / sq); }); });
  return (t: number): number[] => {
    if (t <= rows[0][0]) return rows[0].slice(1); if (t >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < t) i++; const a = rows[i], b = rows[i + 1], h = b[0] - a[0], x = (t - a[0]) / h, x2 = x * x, x3 = x2 * x;
    return Array.from({ length: w }, (_, k) => (2 * x3 - 3 * x2 + 1) * a[k + 1] + (x3 - 2 * x2 + x) * h * slope[i][k] + (-2 * x3 + 3 * x2) * b[k + 1] + (x3 - x2) * h * slope[i + 1][k]);
  };
}
/** the same for one value */
export const line = (rows: [number, number][]) => { const f = track(rows); return (t: number) => f(t)[0]; };
export const ease = { out: (x: number, p = 3) => 1 - (1 - clamp(x)) ** p, in: (x: number, p = 3) => clamp(x) ** p, both: (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, /** a little too far and back */ back: (x: number, s = 1.4) => { x = clamp(x) - 1; return x * x * ((s + 1) * x + s) + 1; } };
/** follows a goal softly, the same on every phone */
export const follow = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
/** one beat of a heart: first a knock, then it swings back. t in seconds after it */
export const knock = (t: number) => (t < 0 ? 0 : t < .07 ? Math.sin((t / .07) * Math.PI * .5) : Math.exp(-(t - .07) * 7.5) * Math.cos((t - .07) * 9));
