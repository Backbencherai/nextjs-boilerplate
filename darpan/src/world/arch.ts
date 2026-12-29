/* The outline of an arch with cusps: nine shallow bows that meet in points, and one more point at the very top. */
export type Point = [number, number];
/** a: half the opening, foot: where it begins, spring: where the bows begin, tip: the highest point. out: moved outwards by so much */
export function arch(a: number, foot: number, spring: number, tip: number, lobes = 9, deep = .05, out = 0): Point[] {
  const N = 260, env: Point[] = []; for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, f = (1 - Math.abs(u)) * Math.PI / 2, x = Math.sign(u) * a * Math.cos(f) ** .94, y = spring + (tip - spring) * (.90 * Math.sin(f) + .10 * (1 - Math.abs(u)) ** 7); env.push([x, y]); }
  const long = [0]; for (let i = 1; i <= N; i++) long.push(long[i - 1] + Math.hypot(env[i][0] - env[i - 1][0], env[i][1] - env[i - 1][1])); const all = long[N], line: Point[] = [];
  for (let i = 0; i <= N; i++) { const p = env[Math.max(0, i - 1)], q = env[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, u = long[i] / all, bow = Math.abs(Math.sin(Math.PI * lobes * u)) ** .72, top = Math.exp(-(((u - .5) * lobes * 2.1) ** 2)), in_ = deep * (1 - Math.max(bow, 0)) * (1 - top) + top * 0; line.push([env[i][0] + nx * in_ * 1 - nx * out, env[i][1] + ny * in_ * 1 - ny * out]); }
  return [[-a - out, foot], ...line, [a + out, foot]];
}
/** equal steps along a line: the point, and the direction it goes there */
export function along(line: Point[], step: number, from = 0): { x: number; y: number; a: number }[] {
  const long = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const all = long[long.length - 1], n = Math.max(1, Math.round((all - from * 2) / step)), out = [];
  for (let i = 0, j = 0; i <= n; i++) { const s = from + ((all - from * 2) * i) / n; while (j < line.length - 2 && long[j + 1] < s) j++; const k = (s - long[j]) / Math.max(1e-9, long[j + 1] - long[j]), p = line[j], q = line[j + 1]; out.push({ x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, a: Math.atan2(q[1] - p[1], q[0] - p[0]) }); }
  return out;
}
export function inside(line: Point[], x: number, y: number) { let c = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i], [p, q] = line[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; }
