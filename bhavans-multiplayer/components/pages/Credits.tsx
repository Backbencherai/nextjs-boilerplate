"use client";
/* Who made the real-world assets in the game. Sketchfab models are CC BY and must be credited; Poly Haven is CC0. */
import Link from "next/link";
import sketchfab from "@/public/models/sf/credits.json";
import sounds from "@/public/sfx/credits.json";

const POLY_HAVEN = {
  skies: [
    ["Kloofendal 48d Partly Cloudy (Pure Sky)", "kloofendal_48d_partly_cloudy_puresky", "daytime"],
    ["Overcast Soil (Pure Sky)", "overcast_soil_puresky", "cloudy, rain and storms"],
    ["Belfast Sunset (Pure Sky)", "belfast_sunset_puresky", "sunrise and sunset"],
    ["Satara Night (No Lamps)", "satara_night_no_lamps", "night"],
  ],
  surfaces: [
    ["Asphalt 02", "asphalt_02", "roads"],
    ["Leafy Grass", "leafy_grass", "lawns and forests"],
    ["Coast Sand 01", "coast_sand_01", "beaches"],
    ["Hexagonal Concrete Paving", "hexagonal_concrete_paving", "plazas"],
    ["Grass Path 2", "grass_path_2", "Dino Valley"],
    ["Sandstone Blocks 08", "sandstone_blocks_08", "monuments"],
    ["Marble 01", "marble_01", "the Taj Mahal"],
    ["Rocky Terrain 02", "rocky_terrain_02", "Sky Island's meadows from the air"],
    ["Forest Leaves 02", "forest_leaves_02", "Sky Island's forest floor"],
    ["Sparse Grass", "sparse_grass", "close-up grass detail on Sky Island"],
    ["Painted Plaster Wall", "painted_plaster_wall", "the town's painted walls"],
    ["Dirty Concrete", "dirty_concrete", "slabs, sunshades and roofs in the town"],
    ["Painted Metal Shutter", "painted_metal_shutter", "shop shutters"],
    ["Clay Roof Tiles", "clay_roof_tiles", "tiled house roofs"],
  ],
  models: [
    ["Sofa 02", "sofa_02"],
    ["Arm Chair 01", "ArmChair_01"],
    ["Coffee Table 01", "CoffeeTable_01"],
    ["Dining Table", "dining_table"],
    ["Dining Chair 02", "dining_chair_02"],
    ["Wooden Bookshelf (Worn)", "wooden_bookshelf_worn"],
    ["Potted Plant 02", "potted_plant_02"],
    ["Modern Ceiling Lamp 01", "modern_ceiling_lamp_01"],
    ["Side Table 01", "side_table_01"],
    ["Brass Diya Lantern", "brass_diya_lantern"],
    ["Painted Wooden Bench", "painted_wooden_bench"],
    ["Metal Trash Can", "metal_trash_can"],
    ["Lifebuoy", "lifebuoy"],
    ["Fern 02", "fern_02"],
  ],
};

export function Credits() {
  return (
    <main className="page">
      <header>
        <p className="kicker">thank you</p>
        <h1 className="page-title">Credits</h1>
        <p className="muted">The real animals, dinosaurs, cars, trees, grass, furniture, skies, ground and sounds in the game come from artists who share their work freely.</p>
      </header>

      <section className="card">
        <h3 className="h3">🦖 Sketchfab models (CC BY 4.0)</h3>
        <p className="tiny muted" style={{ margin: "4px 0 10px" }}>
          Licensed under{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            Creative Commons Attribution 4.0
          </a>
          . Changes: converted, compressed and resized for the web; the palm, sedan and raptor were simplified.
        </p>
        <div className="list">
          {sketchfab.map((c) => (
            <div key={c.file} className="row" style={{ alignItems: "flex-start" }}>
              <div className="grow">
                <a href={c.url} target="_blank" rel="noreferrer">
                  <b>{c.title}</b>
                </a>
                <div className="tiny muted">by {c.author}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 className="h3">🔊 Real recorded sounds (Wikimedia Commons)</h3>
        <p className="tiny muted" style={{ margin: "4px 0 10px" }}>
          Field recordings shared on{" "}
          <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">
            Wikimedia Commons
          </a>
          . Changes: trimmed, looped, levelled and converted to MP3. Licence as listed for each.
        </p>
        <div className="list">
          {sounds.map((c) => (
            <div key={c.file} className="row" style={{ alignItems: "flex-start" }}>
              <div className="grow">
                <a href={c.url} target="_blank" rel="noreferrer">
                  <b>{c.title.replace(/\.(ogg|oga|wav)$/i, "")}</b>
                </a>
                <div className="tiny muted">
                  by {c.author} · {c.license}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 className="h3">🌤️ Poly Haven (CC0, public domain)</h3>
        <p className="tiny muted" style={{ margin: "4px 0 10px" }}>
          Skies, ground textures and furniture from{" "}
          <a href="https://polyhaven.com" target="_blank" rel="noreferrer">
            polyhaven.com
          </a>
          . No credit is required, but they deserve it.
        </p>
        <h4 className="tiny" style={{ margin: "8px 0 4px" }}>
          Skies (HDRI)
        </h4>
        {POLY_HAVEN.skies.map(([name, id, use]) => (
          <div key={id} className="tiny">
            <a href={`https://polyhaven.com/a/${id}`} target="_blank" rel="noreferrer">
              {name}
            </a>{" "}
            <span className="muted">· {use}</span>
          </div>
        ))}
        <h4 className="tiny" style={{ margin: "10px 0 4px" }}>
          Surfaces
        </h4>
        {POLY_HAVEN.surfaces.map(([name, id, use]) => (
          <div key={id} className="tiny">
            <a href={`https://polyhaven.com/a/${id}`} target="_blank" rel="noreferrer">
              {name}
            </a>{" "}
            <span className="muted">· {use}</span>
          </div>
        ))}
        <h4 className="tiny" style={{ margin: "10px 0 4px" }}>
          Models
        </h4>
        <div className="tiny">
          {POLY_HAVEN.models.map(([name, id], i) => (
            <span key={id}>
              {i > 0 && " · "}
              <a href={`https://polyhaven.com/a/${id}`} target="_blank" rel="noreferrer">
                {name}
              </a>
            </span>
          ))}
        </div>
      </section>

      <section className="card">
        <h3 className="h3">🎨 Everything else</h3>
        <div className="tiny">Characters: KayKit Adventurers by Kay Lousberg (CC0), re-dressed in Blender.</div>
        <div className="tiny">Explore supercar: &ldquo;Ferrari 458 Italia&rdquo; by vicent091036 (CC BY), via the three.js examples.</div>
        <div className="tiny">Flags: flag-icons (MIT). World map: Natural Earth via world-atlas.</div>
        <div className="tiny">
          Icons:{" "}
          <a href="https://lucide.dev" target="_blank" rel="noreferrer">
            Lucide
          </a>{" "}
          (ISC). Type: Inter by Rasmus Andersson and Instrument Serif by Instrument (both SIL Open Font License).
        </div>
        <div className="tiny">Buildings, theme parks, UI, sounds and all game code are original.</div>
      </section>

      <Link href="/" className="btn block">
        ← Back
      </Link>
    </main>
  );
}
