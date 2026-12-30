import Image from "next/image";
import Link from "next/link";
import { BuildUp } from "@/components/BuildUp";
import { ChatButton } from "@/components/Chat";
import { Contact, Faq } from "@/components/Chrome";
import { Designer } from "@/components/Designer";
import { Hero } from "@/components/Hero";
import { Intro } from "@/components/Intro";
import { Mosaic } from "@/components/Mosaic";
import { Planner } from "@/components/Planner";
import { SizeTable } from "@/components/SizeTable";
import { guides, pathOf } from "@/lib/guides";
import { clients, faqs, finishes, playform, process, proof, site } from "@/lib/site";
import { sports } from "@/lib/sports";

const business = {
  "@context": "https://schema.org",
  "@type": "GeneralContractor",
  "@id": `${site.url}/#business`,
  name: site.legal,
  alternateName: ["SII", site.name],
  url: `${site.url}/`,
  image: `${site.url}/img/share.jpg`,
  telephone: site.phones,
  email: site.email,
  areaServed: { "@type": "Country", name: "India" },
  address: { "@type": "PostalAddress", streetAddress: "206, K-51, Yogi Nagar, Borivali West", addressLocality: "Mumbai", postalCode: "400092", addressRegion: "Maharashtra", addressCountry: "IN" },
};

export default function Home() {
  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business) }} />
      <Intro />
      <Hero />
      <ul className="proof">{proof.map(([b, s]) => <li key={b}><b>{b}</b><span>{s}</span></li>)}</ul>
      <section className="intro" id="sports">
        <h2>Pick your sport. See the court.</h2>
        <p>Every court here is modelled at its true size. If your sport isn’t here, ask us.</p>
      </section>
      <Mosaic list={sports} feature />
      <SizeTable />
      <BuildUp keys={["acrylic", "turf", "wood", "vinyl", "track"]} title="From bare ground to first serve" />
      <Designer />
      <Planner />
      <section className="clients" id="spaces">
        <h2>Who we build for</h2>
        <ul>{clients.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ul>
      </section>
      <section className="swatches" id="surfaces">
        <h2>The right surface for the game</h2>
        <p>We’ll tell you which one suits your sport, weather and budget. Sometimes that is the cheaper one.</p>
        <ul>
          {finishes.map(([h, use, why, c, pic, at]) => (
            <li key={h} style={{ backgroundColor: c, "--at": at } as React.CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/img/surfaces/${pic}.webp`} alt="" width={720} height={960} loading="lazy" decoding="async" />
              <h3>{h}</h3><p>{use}</p><p>{why}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="play" id="play">
        <div>
          <h2>Playform</h2>
          <p>Our own range of children’s play, outdoor fitness and landscape furniture. More than 100 configurations, installed by our teams.</p>
          <p className="kinds">{["Multiplay systems", "Slides", "Swings", "Spring riders", "See-saws", "Rounds and spinners", "Climbers and nets", "Outdoor fitness", "Site furniture"].map((k) => <span key={k}>{k}</span>)}</p>
          <div className="row">
            <ChatButton brief={{ sport: "Playform catalogue" }}>Ask for the catalogue</ChatButton>
            <Link className="btn ghost" href={pathOf("play")}>Play area guide</Link>
          </div>
        </div>
        <div className="shots">
          {playform.map((f) => (
            <figure key={f.name}><div><Image src={f.src} alt={`Drawing of the ${f.name}`} width={1100} height={732} /></div><figcaption><b>{f.name}</b>{f.note}</figcaption></figure>
          ))}
        </div>
      </section>
      <section className="stages" id="work">
        <h2>How we work</h2>
        <ol>{process.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ol>
      </section>
      <section className="runway">
        <Image src="/img/concept-courts.webp" alt="Three blue pickleball courts behind a planted entrance, at dusk" width={910} height={360} sizes="100vw" />
        <small>3D concept view: three pickleball courts. You see yours before we break ground.</small>
        <div className="words">
          <h2>We don’t just build courts. We run one.</h2>
          <div>
            <p><b>RUNWAY Pickleball</b>Andheri East, Mumbai. Live since March 2025.</p>
            <p>Orientation, lighting, surface feel, bookings: we deal with them every day on our own courts. So we build courts that players enjoy and owners can earn from.</p>
          </div>
        </div>
      </section>
      <Faq items={faqs} />
      <nav className="more" aria-label="Guides">{Object.entries(guides).map(([k, g]) => <Link key={k} href={pathOf(k)}>{g!.name}</Link>)}</nav>
      <Contact />
    </main>
  );
}
