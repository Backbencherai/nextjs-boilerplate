// Downloads the 1K Poly Haven maps used by Nest Run (CC0, https://polyhaven.com/license) into
// client/public/textures/polyhaven and marks them available. Without them the game uses its own
// procedural textures. Usage: npm run fetch-textures   (then npm run build)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.resolve("client/public/textures/polyhaven");
mkdirSync(out, { recursive: true });
const assets = { forest_floor: ["Diffuse", "nor_gl", "Rough"], rock_boulder_dry: ["Diffuse", "nor_gl", "Rough"] };
const suffix = { Diffuse: "diff", nor_gl: "nor_gl", Rough: "rough" };
const available = {};
for (const [name, maps] of Object.entries(assets)) {
  try {
    const files = await (await fetch(`https://api.polyhaven.com/files/${name}`)).json();
    for (const m of maps) {
      const url = files[m]?.["1k"]?.jpg?.url;
      if (!url) throw new Error(`no 1k jpg for ${name}/${m}`);
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      writeFileSync(path.join(out, `${name}_${suffix[m]}_1k.jpg`), buf);
      console.log(`saved ${name}_${suffix[m]}_1k.jpg (${(buf.length / 1024).toFixed(0)} KB) from ${url}`);
    }
    available[name] = true;
  } catch (e) {
    console.warn(`could not fetch ${name}: ${e.message} — procedural fallback stays in use`);
    available[name] = false;
  }
}
writeFileSync(path.join(out, "available.json"), JSON.stringify(available, null, 2) + "\n");
