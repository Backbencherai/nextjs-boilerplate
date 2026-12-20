"use client";

import { useEffect, useRef, useState } from "react";
import { full, question, us } from "../content";
import { gsap, reduced, touch } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { Kicker } from "./ui";

/* One question. The "no" button doesn't really want to be pressed. */
export default function Question() {
  const root = useRef<HTMLElement>(null);
  const noBtn = useRef<HTMLButtonElement>(null);
  const yesBtn = useRef<HTMLButtonElement>(null);
  const [tries, setTries] = useState(0);
  const [said, setSaid] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".qn-inner > *", { y: 50, opacity: 0, stagger: 0.12, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 65%" } });
      gsap.from(".qn-photo", { rotation: -25, scale: 0.6, opacity: 0, duration: 1.2, ease: "back.out(1.6)", scrollTrigger: { trigger: root.current, start: "top 60%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  // the ticket gets printed and stamped
  useEffect(() => {
    if (!said) return;
    const q = gsap.utils.selector(root);
    const f = reduced() ? 0.3 : 1;
    const tl = gsap.timeline({ delay: 0.25 * f });
    tl.from(q(".ticket"), { y: 90, rotation: -14, scale: 0.6, opacity: 0, duration: 1 * f, ease: "back.out(1.5)" })
      .from(q(".tk-stamp"), { scale: 2.6, rotation: -40, opacity: 0, duration: 0.35 * f, ease: "power4.in" }, "-=0.2")
      .to(q(".ticket"), { keyframes: { x: [0, -6, 5, -3, 0] }, duration: 0.3 * f }, ">-0.02")
      .from(q(".qn-small, .qn-again"), { y: 20, opacity: 0, stagger: 0.1, duration: 0.6 * f, ease: "power3.out" }, "-=0.1");
    return () => void tl.kill();
  }, [said]);

  const dodge = () => {
    const b = noBtn.current;
    const box = root.current?.querySelector<HTMLElement>(".qn-buttons");
    if (!b || !box) return;
    const bw = box.clientWidth;
    const range = Math.min(bw / 2 - 60, 260);
    const x = gsap.utils.random(-range, range);
    // stays below the question, never on top of it
    const y = gsap.utils.random(-20, 110);
    gsap.to(b, { x, y, rotation: gsap.utils.random(-14, 14), duration: 0.45, ease: "back.out(2)" });
    setTries((t) => t + 1);
    gsap.to(yesBtn.current, { scale: Math.min(1.7, 1 + (tries + 1) * 0.1), duration: 0.5, ease: "elastic.out(1, 0.4)" });
  };

  const yes = () => {
    setSaid(true);
    sfx.chime();
    buzz([20, 40, 20, 40, 60]);
    const r = yesBtn.current!.getBoundingClientRect();
    const layer = document.createElement("div");
    layer.className = "confetti";
    document.body.appendChild(layer);
    const colors = ["#c8243a", "#f4a6b7", "#ffd37a", "#ffffff", "#9cc6e8"];
    const bits = Array.from({ length: 90 }, (_, k) => {
      const s = document.createElement("span");
      s.textContent = k % 3 ? "♥" : "✦";
      s.style.color = colors[k % colors.length];
      s.style.left = r.left + r.width / 2 + "px";
      s.style.top = r.top + r.height / 2 + "px";
      s.style.fontSize = 12 + (k % 5) * 6 + "px";
      layer.appendChild(s);
      return s;
    });
    gsap.to(bits, {
      physics2D: { velocity: () => gsap.utils.random(380, 1000), angle: () => gsap.utils.random(200, 340), gravity: 900 },
      rotation: () => gsap.utils.random(-540, 540),
      duration: 3,
      ease: "none",
    });
    gsap.to(bits, { opacity: 0, duration: 0.8, delay: 2.2, onComplete: () => layer.remove() });
  };

  const again = () => {
    setSaid(false);
    setTries(0);
    gsap.set([noBtn.current, yesBtn.current], { clearProps: "transform" });
  };

  return (
    <section className="question" id="question" ref={root}>
      <div className="qn-photo">
        <span className="tape tape-butter" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={full(question.photo)} alt="us" loading="lazy" draggable={false} />
      </div>
      <div className="qn-inner">
        <Kicker>chapter fourteen</Kicker>
        {!said ? (
          <>
            <h2 className="qn-ask">{question.ask}</h2>
            <div className="qn-buttons">
              <button className="qn-yes" ref={yesBtn} onClick={yes} data-cursor="yes!!">
                {question.yes}
              </button>
              <button
                className="qn-no"
                ref={noBtn}
                onPointerEnter={() => !touch() && dodge()}
                onClick={(e) => {
                  e.preventDefault();
                  dodge();
                }}
              >
                {question.noes[tries % question.noes.length]}
              </button>
            </div>
          </>
        ) : (
          <div className="qn-done">
            <h2 className="qn-ask">{question.after}</h2>
            <div className="ticket" role="img" aria-label={`A lifetime pass for ${us.him} and ${us.her}. Admit two, valid forever.`}>
              <div className="tk-main">
                <span className="tk-top">admit two ✦ lifetime pass</span>
                <b className="tk-names">
                  {us.him} <i>&</i> {us.her}
                </b>
                <span className="tk-row">
                  <span>
                    valid from<b>today</b>
                  </span>
                  <span>
                    valid until<b>forever</b>
                  </span>
                  <span>
                    seat<b>next to you</b>
                  </span>
                </span>
              </div>
              <div className="tk-stub">
                <span>no.</span>
                <b>{us.total.toLocaleString("en-US")}</b>
                <span>♥</span>
              </div>
              <span className="tk-stamp hand">she said yes</span>
            </div>
            <p className="qn-small">forever, starting every single day. (no take-backs. it’s in writing now.)</p>
            <button className="qn-again hand" onClick={again}>
              ask me again ↺
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
