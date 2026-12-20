"use client";

import { useEffect, useRef, useState } from "react";
import { us } from "../content";
import { burst, rain } from "../lib/burst";
import { isRevealed } from "../lib/events";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";

/* Little surprises all over the page:
   - double-tap (or double-click) anywhere quiet and a heart pops up
   - hold the A♥D stamp at the top for a secret note
   - type "dewuuu", "iloveyou" or "adarsh" and it rains hearts */

// anything that already does something when tapped is left alone
const BUSY =
  "button, a, input, textarea, select, label, canvas, video, [role=button], [role=dialog], [data-cursor], [data-id], .polaroid, .pl-item, .bx, .lightbox, .ow-modal, .contents, .secret, .cassette, .nav";
const WORDS = ["dewuuu", "iloveyou", "adarsh", "dewanshi"];
const HOLD = 650;

function pop(x: number, y: number) {
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  const h = document.createElement("span");
  h.className = "dt-heart";
  h.textContent = "♥";
  h.style.left = x + "px";
  h.style.top = y + "px";
  layer.appendChild(h);
  document.body.appendChild(layer);
  gsap
    .timeline({ onComplete: () => layer.remove() })
    .fromTo(h, { scale: 0, rotation: gsap.utils.random(-25, 25) }, { scale: 1.25, duration: 0.35, ease: "back.out(3)" })
    .to(h, { scale: 1, duration: 0.15 })
    .to(h, { y: -70, opacity: 0, duration: 0.6, ease: "power2.in" }, "+=0.15");
  if (!reduced()) burst(x, y, { n: 10, speed: [140, 320], size: [10, 18], angle: [200, 340], duration: 1.1 });
}

export default function Delights() {
  const [secret, setSecret] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const quiet = (t: EventTarget | null) => t instanceof Element && !t.closest(BUSY) && isRevealed();

    // double-click on a computer (phones that also send one are handled below)
    let kind = "mouse";
    const dbl = (e: MouseEvent) => {
      if (kind === "touch" || !quiet(e.target)) return;
      pop(e.clientX, e.clientY);
      sfx.pop();
    };

    // double-tap on a phone (two quick taps in the same place)
    let lastTap = { t: 0, x: 0, y: 0 };
    const tap = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !quiet(e.target)) return;
      const now = performance.now();
      if (now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) {
        pop(e.clientX, e.clientY);
        buzz(10);
        sfx.pop();
        lastTap = { t: 0, x: 0, y: 0 };
      } else lastTap = { t: now, x: e.clientX, y: e.clientY };
    };

    // hold the stamp
    let timer = 0;
    let held = false;
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      kind = e.pointerType;
      const stamp = e.target instanceof Element ? e.target.closest(".stamp") : null;
      if (!stamp) return;
      held = false;
      from = { x: e.clientX, y: e.clientY };
      clearTimeout(timer);
      stamp.classList.add("holding");
      timer = window.setTimeout(() => {
        held = true;
        stamp.classList.remove("holding");
        buzz([30, 50, 30]);
        sfx.chime();
        rain(40);
        setSecret(true);
      }, HOLD);
    };
    const cancel = () => {
      clearTimeout(timer);
      from = null;
      document.querySelector(".stamp.holding")?.classList.remove("holding");
    };
    const drift = (e: PointerEvent) => {
      if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 14) cancel();
    };
    // after a long press, the stamp's own tap (back to the top) is skipped once
    const click = (e: MouseEvent) => {
      if (held && e.target instanceof Element && e.target.closest(".stamp")) {
        e.preventDefault();
        e.stopPropagation();
        held = false;
      }
    };
    const menu = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(".stamp")) e.preventDefault();
    };

    // typed words
    let typed = "";
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || !t || t.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-12);
      if (WORDS.some((w) => typed.endsWith(w))) {
        typed = "";
        sfx.chime();
        rain(48);
      }
    };

    window.addEventListener("dblclick", dbl);
    window.addEventListener("pointerup", tap);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", cancel);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("pointermove", drift);
    window.addEventListener("click", click, true);
    window.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("dblclick", dbl);
      window.removeEventListener("pointerup", tap);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", cancel);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("pointermove", drift);
      window.removeEventListener("click", click, true);
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("keydown", key);
    };
  }, []);

  useEffect(() => {
    if (!secret) return;
    gsap.fromTo(card.current, { y: 40, scale: 0.8, rotation: -8, opacity: 0 }, { y: 0, scale: 1, rotation: -2, opacity: 1, duration: 0.7, ease: "back.out(1.8)" });
    const close = () => setSecret(false);
    const t = window.setTimeout(close, 9000);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", esc);
    };
  }, [secret]);

  if (!secret) return null;
  return (
    <div className="secret" role="dialog" aria-label="a secret" onClick={() => setSecret(false)}>
      <div className="secret-card" ref={card}>
        <span className="tape tape-dots" aria-hidden />
        <p className="secret-kick hand">psst… you found the secret ♡</p>
        <p className="secret-text hand">I love you {(us.total + 1).toLocaleString("en-US")} times now. this one’s extra.</p>
        <p className="secret-sign hand">— {us.him[0]}</p>
        <button className="secret-close" onClick={() => setSecret(false)}>
          close ×
        </button>
      </div>
    </div>
  );
}
