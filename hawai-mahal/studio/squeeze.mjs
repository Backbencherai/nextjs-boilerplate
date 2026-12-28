// node squeeze.mjs folder out.bin : puts corners and triangles in the order a graphics chip likes, and makes them small
import { readFileSync, writeFileSync } from "node:fs"; import { MeshoptEncoder as E } from "meshoptimizer"; import { deflateSync } from "fflate";
await E.ready; const [, , dir, out] = process.argv, head = JSON.parse(readFileSync(dir + "head.json", "utf8")), blobs = []; let at = 0;
const put = (b) => { const z = deflateSync(b, { level: 9 }); blobs.push(z); const r = [at, z.length, b.length]; at += z.length; return r; };
for (const k of ["hard", "soft"]) {
  const h = head[k], vb = new Uint8Array(readFileSync(dir + k + ".vb")), ibf = readFileSync(dir + k + ".ib"), ib = new Uint32Array(ibf.buffer.slice(ibf.byteOffset, ibf.byteOffset + ibf.length));
  const [remap, unique] = E.reorderMesh(ib, true, true), nb = new Uint8Array(unique * h.stride); for (let i = 0; i < h.count; i++) { const j = remap[i]; if (j !== 0xffffffff) nb.set(vb.subarray(i * h.stride, (i + 1) * h.stride), j * h.stride); }
  h.count = unique; h.V = put(E.encodeVertexBuffer(nb, unique, h.stride)); h.I = put(E.encodeIndexBuffer(new Uint8Array(ib.buffer), ib.length, 4)); h.Q = put(new Uint8Array(readFileSync(dir + k + ".pp")));
}
const j = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(j.length); const all = Buffer.concat([n, j, ...blobs.map((b) => Buffer.from(b))]); writeFileSync(out, all); console.log("palace", Math.round(all.length / 1024), "KB");
