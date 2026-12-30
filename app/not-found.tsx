import type { Metadata } from "next";
import Link from "next/link";
import { Mosaic } from "@/components/Mosaic";
import { getSport } from "@/lib/sports";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main">
      <section className="plain">
        <h1>Out of play</h1>
        <p>There is no page at this address. It may have moved, or the link may have a typing mistake.</p>
        <div className="row"><Link className="btn ball" href="/">Back to the home page</Link><Link className="btn ghost" href="/#contact">Contact us</Link></div>
      </section>
      <section className="intro"><h2>Popular courts</h2></section>
      <Mosaic list={["football", "cricket", "pickleball"].map((s) => getSport(s)!)} />
    </main>
  );
}
