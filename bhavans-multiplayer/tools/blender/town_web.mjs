// Slim the Blender town GLB for the web: drop the stray second colour set, merge duplicate materials,
// quantize positions/normals/colours (not the metre-scale UVs), then meshopt-compress.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
// one material per name (Blender re-import made paint, paint.001, ...)
const byName = new Map();
for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives()) {
    const c1 = prim.getAttribute('COLOR_1');
    if (c1) prim.setAttribute('COLOR_1', null);
    const m = prim.getMaterial();
    if (!m) continue;
    const name = m.getName().replace(/[._]\d+$/, '');
    if (!byName.has(name)) byName.set(name, m.setName(name));
    prim.setMaterial(byName.get(name));
  }
await doc.transform(
  prune(),
  dedup(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ pattern: /^(POSITION|NORMAL|COLOR_0)$/, quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' })
);
await io.write(process.argv[3], doc);
console.log('materials', root.listMaterials().map((m) => m.getName()).join(','));
