# Blender tools for Sky for Two

Scripts that made the town and the far-tree impostors. They aren't part of the build; run them with Blender's
Python (`pip install bpy` gives a headless Blender as a Python module) and copy the results into `public/`.

**Town** (`public/models/town/`):

1. `python town_gen.py out` models the 16 buildings, bakes Cycles ambient occlusion for each and writes `out/town.glb`
   (one mesh per building, UV0 in metres for tiling textures, UV1 into a 4×4 AO atlas) and `out/town.json`.
2. `python3 town_ao_atlas.py out public/models/town/town_ao.webp` packs the AO bakes into the atlas.
3. `node town_web.mjs out/town.glb public/models/town/town.glb` merges materials, quantizes and meshopt-compresses it
   (needs `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions` and `meshoptimizer`).
4. `python town_preview.py out/apt_c.glb preview.png` renders a quick Cycles preview of one building.

If you change a building's size, update `VARIANTS` in `components/fly/world.ts` to match `town.json`.

**Tree impostors** (`public/models/imp/`):

1. `python tree_impostor_bake.py pine.glb frames pine` renders 8 azimuths × 4 elevations of colour (with AO) and normals.
2. `python3 tree_impostor_atlas.py frames out pine` packs them into `pine_imp_c.webp` / `pine_imp_n.webp`
   (copied in as `pine_c.webp` / `pine_n.webp`). The printed `R` goes into `IMP` in `components/fly/Trees.tsx`.
   The oak was packed with `GAIN=1.65` and its leaves then lifted greener (×1.18, 1.5, 0.9): they are dark without the glow its model ships with.

Web-optimised GLBs from Sketchfab are meshopt/quantized; decode them to plain glTF before importing into Blender.
