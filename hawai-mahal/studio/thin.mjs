// fewer triangles, the same shape: node thin.mjs in.json out.json [error in metres]
// The Python side writes raw arrays (positions, normals, texture places, triangles) next to a small json that lists them.
import { readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { MeshoptSimplifier as S } from "meshoptimizer";
await S.ready; const [, , from, to, err = "0.002"] = process.argv, list = JSON.parse(readFileSync(from, "utf8")), dir = dirname(from), out = [];
const f32 = (f) => { const b = readFileSync(join(dir, f)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, u32 = (f) => { const b = readFileSync(join(dir, f)); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
for (const m of list) {
  const P = f32(m.name + ".P"), N = f32(m.name + ".N"), F = u32(m.name + ".F"), e = m.err ?? Number(err);
  const [I, got] = S.simplifyWithAttributes(F, P, 3, N, 3, [.35 * e, .35 * e, .35 * e].map(() => .02), null, 0, e, ["ErrorAbsolute"]);
  writeFileSync(join(dir, m.name + ".T"), Buffer.from(I.buffer, I.byteOffset, I.byteLength)); out.push({ name: m.name, before: F.length / 3, after: I.length / 3, error: got });
}
writeFileSync(to, JSON.stringify(out)); for (const o of out) console.log(o.name, o.before, "to", o.after, "error", o.error.toFixed(4));
