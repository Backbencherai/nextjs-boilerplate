import { channels, site } from "@/lib/site";
import { Enquiry } from "./Enquiry";

export function Contact({ sport }: { sport?: string }) {
  return (
    <section className="contact" id="contact">
      <svg className="contact-lines" viewBox="0 0 120 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M0 6H120M0 54H120M60 6V54M26 6V54M94 6V54" /><circle cx="60" cy="30" r="11" />
      </svg>
      <div className="contact-say">
        <h2>Tell us what you want to build.</h2>
        <p>Answer what you can. We’ll come back with the right questions, not a brochure.</p>
        <ul>
          {channels(`Hello ${site.name}, I'd like to discuss a project.`).map((w) => (
            <li key={w.name}><a href={w.href} target={w.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"><b>{w.name}</b>{w.detail}</a></li>
          ))}
        </ul>
        <address><span><b>Office</b>{"\n"}{site.office}</span><span><b>Factory</b>{"\n"}{site.factory}</span></address>
      </div>
      <div id="enquire"><Enquiry sport={sport} /></div>
    </section>
  );
}

export function Faq({ items, title = "Before you ask" }: { items: string[][]; title?: string }) {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <section className="faq">
      <h2>{title}</h2>
      <div>{items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </section>
  );
}

export function Footer() {
  return <footer><span>© 2026 {site.legal} (SII)</span><span>Dimensions are standard senior sizes. Confirm the current rulebook before certification.</span></footer>;
}
