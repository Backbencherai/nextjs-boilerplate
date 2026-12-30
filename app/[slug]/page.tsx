import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuildUp } from "@/components/BuildUp";
import { ChatButton } from "@/components/Chat";
import { Contact, Faq } from "@/components/Chrome";
import { CourtPlan } from "@/components/CourtPlan";
import { Mosaic } from "@/components/Mosaic";
import { SportStage } from "@/components/SportStage";
import { guides, pathOf, type Guide } from "@/lib/guides";
import { sports, surfaces } from "@/lib/sports";

type Props = { params: Promise<{ slug: string }> };
const all = [...new Set([...sports.map((s) => s.slug), ...Object.keys(guides)])];
const find = (path: string) => {
  const key = all.find((k) => pathOf(k) === `/${path}/`);
  return key ? { key, sport: sports.find((s) => s.slug === key), guide: guides[key] } : null;
};

/** What we build for each sport, where the page isn't one of the longer guides. */
const built: Record<string, string> = {
  cricket: "Cricket ground", volleyball: "Volleyball court", hockey: "Hockey turf", "athletics-track": "Athletics track", futsal: "Futsal court",
  handball: "Handball court", kabaddi: "Kabaddi court", squash: "Squash court", "skating-rink": "Skating rink",
};
const titleOf = (slug: string, name: string) => built[slug] ?? name;

export const dynamicParams = false;
export const generateStaticParams = () => all.map((k) => ({ slug: pathOf(k).slice(1, -1) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const hit = find(slug);
  if (!hit) return {};
  const { guide: g, sport: s } = hit;
  const alternates = { canonical: pathOf(hit.key) };
  if (g) return { title: { absolute: g.title }, description: g.description, alternates };
  return {
    title: `${titleOf(s!.slug, s!.name)} construction in India`,
    description: `${titleOf(s!.slug, s!.name)}, ${s!.size[0]} × ${s!.size[1]} m: surfaces and construction. ${s!.note}`,
    alternates,
  };
}

function GuideText({ g }: { g: Guide }) {
  return (
    <section className="guide">
      <div><h2>What changes the cost</h2><ul>{g.cost.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ul></div>
      <div><h2>How we build it</h2><ol>{g.steps.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol></div>
    </section>
  );
}

export default async function SportPage({ params }: Props) {
  const hit = find((await params).slug);
  if (!hit) notFound();
  const { key, sport: s, guide: g } = hit;
  const i = s ? sports.indexOf(s) : 5;
  const others = [1, 2, 3].map((n) => sports[(i + n) % sports.length]);
  // The guide's own figures come first; the drawing's figures fill in whatever it leaves out.
  const facts = [...(g?.facts ?? []), ...(s && !g ? [...s.facts, ["Setting", s.setting], ["Surfaces", s.surfaces.map((k) => surfaces[k].name).join(", ")]] : [])];
  return (
    <main id="main">
      {s ? (
        <SportStage sport={s}>
          <h1>{g?.h1 ?? `${titleOf(s.slug, s.name)} construction`}</h1>
          <p>{s.note}</p>
          <ChatButton brief={{ sport: s.name }}>Get a quote</ChatButton>
        </SportStage>
      ) : (
        <section className="plain">
          <h1>{g!.h1}</h1>
          <p>{g!.lead}</p>
          <ChatButton className="btn" brief={{ sport: g!.name }}>Get a quote</ChatButton>
        </section>
      )}
      <section className="spec">
        <figure>
          {s ? <CourtPlan sport={s} /> : key === "play"
            ? <Image src="/img/playform-summit-grand.webp" alt="Drawing of the Summit Grand, a four-tower play system" width={1100} height={732} />
            : <CourtPlan sport={sports.find((k) => k.slug === "pickleball")!} />}
          <figcaption>{s ? `${s.total[0]} × ${s.total[1]} m including run-off, to scale` : key === "play" ? "Summit Grand, four towers, ages 3 to 12" : "One pickleball court with run-off, 60 × 30 ft"}</figcaption>
        </figure>
        <div>
          <h2>Key facts</h2>
          {g && s && <p>{g.lead}</p>}
          <table><tbody>{facts.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
        </div>
      </section>
      {s && <BuildUp keys={s.surfaces} title={`Under ${s.name.toLowerCase()}`} />}
      {g && <GuideText g={g} />}
      {g && <Faq items={g.faq} title="Common questions" />}
      <section className="intro"><h2>More sports</h2></section>
      <Mosaic list={others} />
      <nav className="more" aria-label="Guides" style={{ paddingTop: "2rem" }}>
        {Object.entries(guides).filter(([k]) => k !== key).map(([k, q]) => <Link key={k} href={pathOf(k)}>{q!.name}</Link>)}
      </nav>
      <Contact sport={s?.name} />
    </main>
  );
}
