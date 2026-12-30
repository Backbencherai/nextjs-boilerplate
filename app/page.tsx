import { BuildUp } from "@/components/BuildUp";
import { Contact } from "@/components/Chrome";
import { Hero } from "@/components/Hero";
import { Intro } from "@/components/Intro";
import { Mosaic } from "@/components/Mosaic";
import { Planner } from "@/components/Planner";
import { site } from "@/lib/site";
import { sports, type SurfaceKey } from "@/lib/sports";

const stages = [
  ["Survey", "Levels, soil and drainage are measured on site. The plan is drawn around what is there."],
  ["Design", "Court layout, falls, lighting and fencing are fixed on one drawing before work begins."],
  ["Base", "Excavation, compaction and base courses. Most of a surface’s life is decided here."],
  ["Surface", "The playing layer goes down in its weather window, then cures untouched."],
  ["Lines and kit", "Markings are measured twice and painted once. Nets, goals and lights follow."],
  ["Handover", "A walk-through, a care schedule, and the first match."],
];

export default function Home() {
  return (
    <main>
      <Intro />
      <Hero />
      <section className="intro" id="sports">
        <h2>{sports.length} sports, drawn to the rulebook</h2>
        <p>Every plan below is generated from real court dimensions. Open one for sizes, surfaces and a 3D view.</p>
      </section>
      <Mosaic list={sports} />
      <BuildUp keys={["acrylic", "turf", "wood", "vinyl", "track"] satisfies SurfaceKey[]} />
      <Planner />
      <section className="stages">
        <h2>From bare plot to first match</h2>
        <ol>{stages.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
      </section>
      {site.projects.length > 0 && (
        <section className="projects" id="projects">
          <h2>Grounds we’ve built</h2>
          <ul>{site.projects.map((p) => <li key={p.name}><b>{p.name}</b><span>{p.sport}</span><span>{p.place}</span><span>{p.year}</span></li>)}</ul>
        </section>
      )}
      <Contact />
    </main>
  );
}
