"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { bouquet, us } from "../content";
import { burst, rain } from "../lib/burst";
import { gsap, reduced, seeded } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { load, save } from "../lib/store";
import { Kicker, Tape } from "./ui";

/* A paper-wrapped bouquet, drawn in SVG, that blooms when it comes into view.
   Nine flowers, and every one of them is hiding a little love card. The cards
   she has opened are remembered on this device. */

type Kind = "rose" | "tulip" | "daisy" | "peony" | "cosmos";
type F = { kind: Kind; x: number; y: number; s: number; c: number };

// back to front, so the lower flowers sit over the higher ones
const FLOWERS: F[] = [
  { kind: "cosmos", x: 300, y: 146, s: 0.95, c: 0 },
  { kind: "tulip", x: 232, y: 196, s: 1, c: 0 },
  { kind: "tulip", x: 368, y: 192, s: 1, c: 1 },
  { kind: "daisy", x: 140, y: 262, s: 1, c: 0 },
  { kind: "daisy", x: 460, y: 258, s: 1, c: 0 },
  { kind: "rose", x: 300, y: 262, s: 1.15, c: 0 },
  { kind: "rose", x: 206, y: 336, s: 0.95, c: 1 },
  { kind: "rose", x: 394, y: 332, s: 0.95, c: 1 },
  { kind: "peony", x: 300, y: 392, s: 1.05, c: 0 },
];
const R: Record<Kind, number> = { rose: 58, tulip: 44, daisy: 50, peony: 58, cosmos: 49 };
const PETALS: Record<string, string[]> = {
  rose0: ["#c8243a", "#e0344d", "#f4a6b7"],
  rose1: ["#f07f93", "#f6a3b2", "#ffffff"],
  tulip0: ["#f28fa5", "#ffd0db", "#e8708c"],
  tulip1: ["#b99ad8", "#e3daf0", "#9d7cc4"],
  daisy0: ["#ffffff", "#fff6dc", "#ffd37a"],
  peony0: ["#f6c3cf", "#f4a6b7", "#ef8ea6"],
  cosmos0: ["#e46fa8", "#f6b8d6", "#ffd37a"],
};
const KEY = "us-bouquet";
const NECK = { x: 300, y: 604 };

const rnd = seeded(9);
const BREATH = [
  [186, 226],
  [414, 222],
  [98, 332],
  [502, 328],
  [152, 420],
  [448, 418],
  [300, 470],
].map(([x, y]) => ({ x, y, dots: Array.from({ length: 9 }, () => ({ x: x + (rnd() - 0.5) * 44, y: y + (rnd() - 0.5) * 34, r: 2.6 + rnd() * 2.2 })) }));
const LEAVES = [
  { x: 240, y: 436, r: -150, s: 1.1 },
  { x: 360, y: 434, r: -30, s: 1.1 },
  { x: 186, y: 404, r: -165, s: 0.9 },
  { x: 414, y: 400, r: -15, s: 0.9 },
  { x: 132, y: 318, r: -140, s: 0.8 },
  { x: 468, y: 314, r: -40, s: 0.8 },
  { x: 268, y: 462, r: -118, s: 0.8 },
  { x: 332, y: 460, r: -62, s: 0.8 },
];

function Rose({ c }: { c: number }) {
  const [base, line, inner] = c ? ["#f07f93", "#c9506a", "#f6a3b2"] : ["#c8243a", "#8e1426", "#e0344d"];
  return (
    <>
      <circle r="48" fill={base} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d="M0 -8C-30-14-34-50 0-58 34-50 30-14 0-8z" transform={`rotate(${a + 30})`} fill={base} stroke={line} strokeWidth="2" />
      ))}
      <circle r="31" fill={inner} stroke={line} strokeWidth="2" />
      {[45, 135, 225, 315].map((a) => (
        <path key={a} d="M0 -5C-18-9-20-29 0-33 20-29 18-9 0-5z" transform={`rotate(${a})`} fill={base} stroke={line} strokeWidth="1.8" />
      ))}
      <path d="M-2-3C6-6 10 3 4 8-5 14-15 4-11-6-6-18 12-18 18-6 23 6 14 20-2 21" fill="none" stroke={line} strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function Tulip({ c }: { c: number }) {
  const [base, light, line] = c ? ["#b99ad8", "#d6c3ec", "#8f6fb5"] : ["#f28fa5", "#f8bccb", "#d9607b"];
  return (
    <>
      <path d="M-28-14C-30-40-18-50-10-54L0-34 10-54C18-50 30-40 28-14 26 16 14 30 0 30-14 30-26 16-28-14z" fill={base} stroke={line} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-12-8C-10-34-4-44 0-48 4-44 10-34 12-8 10 14-10 14-12-8z" fill={light} stroke={line} strokeWidth="1.6" />
    </>
  );
}

function Daisy() {
  return (
    <>
      {Array.from({ length: 14 }, (_, k) => (
        <ellipse key={k} cy="-28" rx="8" ry="22" transform={`rotate(${(k * 360) / 14})`} fill="#fffdf8" stroke="#e3d5c3" strokeWidth="1.5" />
      ))}
      <circle r="15" fill="#ffd37a" stroke="#e0a53a" strokeWidth="2" />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx="0" cy="-7" r="1.8" fill="#d48f22" transform={`rotate(${a})`} />
      ))}
    </>
  );
}

function Peony() {
  return (
    <>
      {Array.from({ length: 10 }, (_, k) => (
        <circle key={`a${k}`} cy="-36" r="22" transform={`rotate(${k * 36})`} fill="#f6c3cf" stroke="#d9809a" strokeWidth="1.5" />
      ))}
      {Array.from({ length: 8 }, (_, k) => (
        <circle key={`b${k}`} cy="-22" r="18" transform={`rotate(${k * 45 + 20})`} fill="#f4a6b7" stroke="#d9809a" strokeWidth="1.5" />
      ))}
      {Array.from({ length: 5 }, (_, k) => (
        <circle key={`c${k}`} cy="-10" r="13" transform={`rotate(${k * 72})`} fill="#ef8ea6" stroke="#c96a86" strokeWidth="1.5" />
      ))}
      <circle r="8" fill="#e5748f" />
    </>
  );
}

function Cosmos() {
  return (
    <>
      {Array.from({ length: 8 }, (_, k) => (
        <path
          key={k}
          d="M0-6C-16-14-18-40-11-48L-5-43 0-49 5-43 11-48C18-40 16-14 0-6z"
          transform={`rotate(${k * 45})`}
          fill="#e46fa8"
          stroke="#c04f88"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
      <circle r="11" fill="#ffd37a" stroke="#e0a53a" strokeWidth="2" />
    </>
  );
}

function Head({ f }: { f: F }) {
  if (f.kind === "rose") return <Rose c={f.c} />;
  if (f.kind === "tulip") return <Tulip c={f.c} />;
  if (f.kind === "daisy") return <Daisy />;
  if (f.kind === "peony") return <Peony />;
  return <Cosmos />;
}

const stem = (f: F) => {
  const nx = NECK.x + (f.x - NECK.x) * 0.1;
  const hy = f.y + (f.kind === "tulip" ? 26 : 10);
  return `M${nx} ${NECK.y + 40}Q${f.x * 0.55 + NECK.x * 0.45} ${(hy + NECK.y) / 2} ${f.x} ${hy}`;
};

export default function Bouquet() {
  const root = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const [seq, setSeq] = useState(0);
  const busy = useRef(false);
  const total = FLOWERS.length;

  useEffect(() => {
    const o = load<number[]>(KEY, []);
    if (Array.isArray(o)) setOpened(o.filter((i) => Number.isInteger(i) && i >= 0 && i < total));
    const ctx = gsap.context(() => {
      gsap.from(".bq-head-txt > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".bq-side", { y: 50, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".bq-stage", start: "top 72%" } });
      if (reduced()) return;
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".bq-svg", start: "top 72%" } });
      tl.from(".bq-back", { scaleY: 0.5, opacity: 0, svgOrigin: "300 640", duration: 0.8, ease: "power3.out" })
        .from(".bq-stem", { drawSVG: "0%", duration: 0.9, stagger: 0.04, ease: "power2.out" }, 0.25)
        .from(".bq-leaf", { scale: 0, transformOrigin: "0% 50%", duration: 0.6, stagger: 0.05, ease: "back.out(2)" }, 0.6)
        .from(".bq-breath circle", { scale: 0, transformOrigin: "50% 50%", duration: 0.4, stagger: { each: 0.008, from: "random" }, ease: "back.out(3)" }, 0.75)
        .from(".bq-head", { scale: 0, rotation: -120, transformOrigin: "50% 50%", duration: 1, stagger: 0.09, ease: "elastic.out(1, 0.6)" }, 0.7)
        .from(".bq-front", { y: 60, opacity: 0, duration: 0.8, ease: "power3.out" }, 0.45)
        .from(".bq-bow", { scale: 0, transformOrigin: "50% 30%", duration: 0.8, ease: "back.out(2.6)" }, 1.4)
        .from(".bq-tag", { opacity: 0, y: -10, duration: 0.5 }, 1.7)
        .add(() => {
          // then it breathes: the whole bouquet sways a little, each flower nods
          gsap.to(".bq-all", { rotation: 1.2, svgOrigin: "300 740", duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
          gsap.utils
            .toArray<SVGGElement>(".bq-head")
            .forEach((h, i) =>
              gsap.fromTo(h, { rotation: -4 }, { rotation: 4, transformOrigin: "50% 50%", duration: 2.2 + (i % 4) * 0.45, ease: "sine.inOut", yoyo: true, repeat: -1 }),
            );
        });
    }, root);
    return () => ctx.revert();
  }, [total]);

  useEffect(() => {
    if (!seq) return;
    const card = root.current?.querySelector(".bq-card");
    if (card) gsap.fromTo(card, { rotationY: -80, opacity: 0.2 }, { rotationY: 0, opacity: 1, duration: 0.7, ease: "back.out(1.6)" });
  }, [seq]);

  const open = (i: number) => {
    if (busy.current) return;
    busy.current = true;
    const el = root.current!;
    const f = FLOWERS[i];
    const head = el.querySelectorAll<SVGGElement>(".bq-head")[i];
    const r = head.getBoundingClientRect();
    const fx = r.left + r.width / 2;
    const fy = r.top + r.height / 2;
    burst(fx, fy, { n: 18, chars: ["❀", "✿", "♥"], colors: PETALS[f.kind + f.c] ?? PETALS.rose0, speed: [160, 440], size: [12, 22], duration: 1.4 });
    sfx.pop();
    buzz(12);
    gsap.fromTo(head, { scale: 1.22 }, { scale: 1, transformOrigin: "50% 50%", duration: 1, ease: "elastic.out(1, 0.35)" });

    // a little card flies from the flower to the holder
    const card = el.querySelector(".bq-card")!.getBoundingClientRect();
    const fly = document.createElement("div");
    fly.className = "bq-fly";
    fly.setAttribute("aria-hidden", "true");
    fly.textContent = "♥";
    document.body.appendChild(fly);
    const done = () => {
      setShown(i);
      setOpened((o) => {
        if (o.includes(i)) return o;
        const next = [...o, i];
        save(KEY, next);
        if (next.length === total) {
          window.setTimeout(() => {
            sfx.chime();
            buzz([20, 40, 20]);
            rain(44);
          }, 500);
        }
        return next;
      });
      setSeq((s) => s + 1);
    };
    if (reduced()) {
      fly.remove();
      done();
      busy.current = false;
      return;
    }
    sfx.whoosh();
    gsap
      .timeline({
        onComplete: () => {
          fly.remove();
          busy.current = false;
        },
      })
      .fromTo(
        fly,
        { x: fx - 24, y: fy - 17, scale: 0.4, rotation: -25, opacity: 1 },
        { x: card.left + card.width / 2 - 24, y: card.top + card.height / 2 - 17, scale: 1.3, rotation: 10, duration: 0.7, ease: "power2.inOut" },
      )
      .call(done)
      .to(fly, { opacity: 0, scale: 0.6, duration: 0.18 });
  };

  const key = (e: KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open(i);
    }
  };

  const f = shown === null ? null : FLOWERS[shown];
  return (
    <section className="bouquet" id="bouquet" ref={root}>
      <div className="bq-head-txt">
        <Kicker>chapter nine</Kicker>
        <h2 className="display">
          a bouquet of <em>love cards</em>
        </h2>
        <p className="bq-sub">flowers wilt. these won’t. every one of them is hiding a little card for you: tap them.</p>
      </div>

      <div className="bq-stage">
        <svg className="bq-svg" viewBox="0 0 600 780" role="group" aria-label={`a bouquet of ${total} flowers`}>
          <g className="bq-all">
            <g className="bq-back" aria-hidden>
              <path d="M300 640L64 214Q300 104 536 214z" fill="#d9b48c" />
              <path d="M300 640L64 214 30 336z" fill="#c99f73" />
              <path d="M300 640L536 214 570 336z" fill="#c99f73" />
              <path d="M300 640L64 214M300 640L536 214M300 640L300 160" stroke="rgba(80,50,20,.12)" strokeWidth="2" />
            </g>
            <g className="bq-stems" aria-hidden fill="none" strokeLinecap="round">
              {BREATH.map((b, k) => (
                <path
                  key={`bs${k}`}
                  className="bq-stem"
                  d={`M${NECK.x} ${NECK.y + 30}Q${(b.x + NECK.x) / 2} ${(b.y + NECK.y) / 2 + 20} ${b.x} ${b.y}`}
                  stroke="#8fb07a"
                  strokeWidth="2"
                />
              ))}
              {FLOWERS.map((fl, k) => (
                <path key={`s${k}`} className="bq-stem" d={stem(fl)} stroke="#5e8a4b" strokeWidth="5" />
              ))}
            </g>
            <g aria-hidden>
              {LEAVES.map((l, k) => (
                <g key={k} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`}>
                  <g className="bq-leaf">
                    <path d="M0 0C16-18 44-20 64-4 44 10 18 10 0 0z" fill="#6f9a5b" stroke="#4f7a40" strokeWidth="1.5" />
                    <path d="M3 0C22-4 40-6 60-4" fill="none" stroke="#4f7a40" strokeWidth="1.5" />
                  </g>
                </g>
              ))}
            </g>
            <g className="bq-breath" aria-hidden>
              {BREATH.flatMap((b, k) =>
                b.dots.map((d, j) => <circle key={`${k}-${j}`} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(1)} fill="#fffdf8" stroke="#e8dccb" />),
              )}
            </g>
            {FLOWERS.map((fl, i) => (
              <g
                key={i}
                className={`bq-flower ${opened.includes(i) ? "opened" : ""} ${shown === i ? "shown" : ""}`}
                transform={`translate(${fl.x} ${fl.y}) scale(${fl.s})`}
                role="button"
                tabIndex={0}
                aria-label={`a ${fl.kind}: open its card`}
                data-cursor="open its card"
                onClick={() => open(i)}
                onKeyDown={(e) => key(e, i)}
              >
                <g className="bq-head">
                  <circle className="bq-hit" r={R[fl.kind] + 6} cy={fl.kind === "tulip" ? -12 : 0} />
                  <Head f={fl} />
                  <circle className="bq-ring" r={R[fl.kind] + 8} cy={fl.kind === "tulip" ? -12 : 0} />
                </g>
              </g>
            ))}
            <g className="bq-front" aria-hidden>
              <path d="M108 440C170 472 236 458 300 476 364 458 430 472 492 440L300 744z" fill="#e8c9a1" />
              <path d="M108 440C170 472 236 458 300 476 364 458 430 472 492 440" fill="none" stroke="rgba(80,50,20,.18)" strokeWidth="3" />
              <path d="M300 476L300 744M210 470L292 720M390 470L308 720" stroke="rgba(80,50,20,.08)" strokeWidth="2" />
            </g>
            <g className="bq-bow" aria-hidden>
              <path d="M201 584Q300 606 399 584L389 602Q300 624 211 602z" fill="#c8243a" />
              <path d="M296 610C288 640 274 668 262 692L280 688 286 706C296 682 302 652 304 612z" fill="#a3172c" />
              <path d="M304 610C312 640 326 668 338 692L320 688 314 706C304 682 298 652 296 612z" fill="#c8243a" />
              <path d="M300 604C270 566 220 574 230 604 238 628 280 618 300 604z" fill="#c8243a" stroke="#8e1426" strokeWidth="2" />
              <path d="M300 604C330 566 380 574 370 604 362 628 320 618 300 604z" fill="#c8243a" stroke="#8e1426" strokeWidth="2" />
              <ellipse cx="300" cy="605" rx="13" ry="11" fill="#a3172c" stroke="#8e1426" strokeWidth="2" />
            </g>
            <g className="bq-tag" aria-hidden>
              <path d="M302 612C322 642 344 660 366 656" fill="none" stroke="#7a5a3a" strokeWidth="1.5" />
              <g transform="translate(366 650) rotate(-12)">
                <path d="M0 6L16-12H150V24H16z" fill="#fffdf8" stroke="#cdb89c" strokeWidth="1.5" />
                <circle cx="12" cy="6" r="3" fill="#e8c9a1" stroke="#cdb89c" />
                <text x="84" y="11.5" textAnchor="middle">
                  {bouquet.tag}
                </text>
              </g>
            </g>
          </g>
        </svg>

        <div className="bq-side">
          <div className={`bq-card ${f ? "" : "is-empty"}`} aria-live="polite">
            <Tape kind={1} />
            {f && shown !== null ? (
              <>
                <p className="bq-top">
                  <span className="hand">a {f.kind} for you</span>
                  <span className="bq-no">
                    no. {shown + 1}/{total}
                  </span>
                </p>
                <p className="bq-note hand">{bouquet.cards[shown]}</p>
                <p className="bq-sign hand">— {us.him[0]} ♡</p>
              </>
            ) : (
              <>
                <p className="bq-hint hand">tap any flower ✿</p>
                <p className="bq-hint-sub">every one of them is hiding a little card</p>
              </>
            )}
          </div>
          <div className="bq-count">
            <span>
              <b>{opened.length}</b> of {total} cards opened
            </span>
            <span className="bq-dots" aria-hidden>
              {FLOWERS.map((_, i) => (
                <i key={i} className={opened.includes(i) ? "on" : ""} />
              ))}
            </span>
          </div>
          <p className="bq-done hand">{opened.length === total ? "all nine. the flowers are yours (and so am I) ♡" : "\u00a0"}</p>
        </div>
      </div>
    </section>
  );
}
