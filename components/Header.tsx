"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

/** Clear over the hero, solid once the page moves past it. */
export function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => {
      const hero = document.querySelector(".hero");
      setSolid(!hero || hero.getBoundingClientRect().bottom < 64);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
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
        <Link href="/#sports">Sports</Link>
        <Link href="/#surfaces">Surfaces</Link>
        <Link href="/#planner">Plot planner</Link>
        <Link href="/#play">Play equipment</Link>
        <Link href="/#contact">Contact</Link>
        <a className="call" href={`tel:${site.phones[0].replaceAll(" ", "")}`}>Call {site.phones[0]}</a>
      </nav>
    </header>
  );
}
