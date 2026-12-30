"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

const links = [["Sports", "/#sports"], ["Design a court", "/#design"], ["Plot planner", "/#planner"], ["Surfaces", "/#surfaces"], ["Play equipment", "/#play"], ["Contact", "/#contact"]];

/** Clear over the hero, solid once the page moves past it. */
export function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => {
      const hero = document.querySelector(".hero"), past = !hero || hero.getBoundingClientRect().bottom < 64;
      setSolid(past);
      // Phones swap the floating chat button for a bar with every way to reach us.
      document.documentElement.toggleAttribute("data-past", past);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  return (
    <header className="top" data-solid={solid || open}>
      <Link href="/" className="mark">{site.name}</Link>
      <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      <nav id="nav" aria-label="Main" data-open={open} onClick={() => setOpen(false)}>
        {links.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}
        <a className="call" href={`tel:${site.phones[0].replace(/ /g, "")}`}>Call {site.phones[0]}</a>
      </nav>
    </header>
  );
}
