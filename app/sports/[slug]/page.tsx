import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuildUp } from "@/components/BuildUp";
import { ChatButton } from "@/components/Chat";
import { Contact } from "@/components/Chrome";
import { CourtPlan } from "@/components/CourtPlan";
import { Mosaic } from "@/components/Mosaic";
import { SportStage } from "@/components/SportStage";
import { getSport, sports, surfaces } from "@/lib/sports";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => sports.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSport((await params).slug);
  if (!s) return {};
  return {
    title: `${s.name}: dimensions, surfaces and construction`,
    description: `${s.name} sizes (${s.size[0]} × ${s.size[1]} m), run-off, surface options and how the ground is built. ${s.note}`,
  };
}

export default async function SportPage({ params }: Props) {
  const s = getSport((await params).slug);
  if (!s) notFound();
  const i = sports.indexOf(s);
  const others = [1, 2, 3].map((n) => sports[(i + n) % sports.length]);
  return (
    <main>
      <SportStage sport={s}>
        <h1>{s.name}</h1>
        <p>{s.note}</p>
        <ChatButton brief={{ sport: s.name }}>Plan this project</ChatButton>
      </SportStage>
      <section className="spec">
        <figure>
          <CourtPlan sport={s} />
          <figcaption>{s.total[0]} × {s.total[1]} m including run-off, to scale</figcaption>
        </figure>
        <div>
          <h2>Sizes and surfaces</h2>
          <table>
            <tbody>
              {s.facts.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
              <tr><th scope="row">Setting</th><td>{s.setting}</td></tr>
              <tr><th scope="row">Surfaces</th><td>{s.surfaces.map((k) => surfaces[k].name).join(", ")}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <BuildUp keys={s.surfaces} title={`Under a ${s.name.toLowerCase()} surface`} />
      <section className="intro"><h2>More sports</h2></section>
      <Mosaic list={others} />
      <Contact />
    </main>
  );
}
