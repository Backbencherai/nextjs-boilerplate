import { channels, site } from "@/lib/site";
import { ChatButton } from "./Chat";

export function Contact() {
  const ways = channels(`Hello ${site.name}, I'd like to discuss a project.`);
  return (
    <section className="contact" id="contact">
      <svg className="contact-lines" viewBox="0 0 120 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M0 6H120M0 54H120M60 6V54M26 6V54M94 6V54" /><circle cx="60" cy="30" r="11" />
      </svg>
      <h2>Tell us about your ground.</h2>
      <p>Five short questions, then your brief opens in the app you already use.</p>
      <ChatButton className="btn light">Start a project</ChatButton>
      {ways.length > 0 && (
        <ul>{ways.map((w) => <li key={w.name}><a href={w.href} target={w.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"><b>{w.name}</b>{w.detail}</a></li>)}</ul>
      )}
      {site.address && <address>{site.address}</address>}
    </section>
  );
}

export function Footer() {
  return <footer><span>{site.name}</span><span>Dimensions shown are standard senior sizes. Confirm the current rulebook before certification.</span></footer>;
}
