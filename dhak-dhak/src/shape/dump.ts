/* Writes every model as plain numbers, for the light that is baked offline (studio/shade.py). node studio/out/dump.mjs <folder> */
import { writeFileSync } from "node:fs";
import { models } from "./models";
const dir = process.argv[2];
for (const [name, make] of Object.entries(models)) {
  const b = make(), g = b.g, head = { name, n: g.n, tris: g.F.length / 3, parts: b.parts };
  writeFileSync(`${dir}/${name}.json`, JSON.stringify(head));
  const buf = Buffer.concat([Buffer.from(new Float32Array(g.P).buffer), Buffer.from(new Float32Array(g.N).buffer), Buffer.from(new Float32Array(g.U).buffer), Buffer.from(new Uint32Array(g.K).buffer), Buffer.from(new Uint32Array(g.G).buffer), Buffer.from(new Uint32Array(g.F).buffer)]);
  writeFileSync(`${dir}/${name}.bin`, buf); console.log(name, "corners", g.n, "triangles", g.F.length / 3, "parts", b.parts.length);
}
