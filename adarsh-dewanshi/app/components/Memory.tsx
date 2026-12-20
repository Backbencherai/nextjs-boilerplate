"use client";

import { useEffect, useRef, useState } from "react";
import { captions, memory as PAIRS, thumb } from "../content";
import { burst } from "../lib/burst";
import { gsap, seeded } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { load, save } from "../lib/store";
import { Kicker } from "./ui";

/* A card table. Twelve cards face down: six photos of us, twice each.
   Find the pairs. The best score stays on this device. */

type Card = { key: string; id: string };
type Best = { moves: number; secs: number };

function deal(rand: () => number): Card[] {
  const cards = PAIRS.flatMap((id) => [
    { key: `${id}-a`, id },
    { key: `${id}-b`, id },
  ]);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const BEST = "us-memory-best";

export default function Memory() {
  const root = useRef<HTMLElement>(null);
  const [cards, setCards] = useState<Card[]>(() => deal(seeded(7)));
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [miss, setMiss] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState(0);
  const [secs, setSecs] = useState(0);
  const [best, setBest] = useState<Best | null>(null);
  const [record, setRecord] = useState(false);
  const lock = useRef(false);
  const won = found.length === PAIRS.length;

  useEffect(() => {
    setBest(load<Best | null>(BEST, null));
    // a new deal on every visit; the cards are face down, so nothing visibly moves
    setCards(deal(Math.random));
    const ctx = gsap.context(() => {
      gsap.from(".mm-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".mm-card", {
        y: -140,
        rotation: () => gsap.utils.random(-35, 35),
        opacity: 0,
        stagger: 0.05,
        duration: 0.8,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".mm-board", start: "top 82%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  // the clock runs from the first card until the last pair
  useEffect(() => {
    if (!start || won) return;
    const t = window.setInterval(() => setSecs(Math.round((Date.now() - start) / 1000)), 500);
    return () => clearInterval(t);
  }, [start, won]);

  useEffect(() => {
    if (!won) return;
    const final = Math.max(1, Math.round((Date.now() - start) / 1000));
    setSecs(final);
    const prev = load<Best | null>(BEST, null);
    if (!prev || moves < prev.moves || (moves === prev.moves && final < prev.secs)) {
      const b = { moves, secs: final };
      save(BEST, b);
      setBest(b);
      setRecord(true);
    }
    sfx.chime();
    buzz([20, 40, 20]);
    const r = root.current?.querySelector(".mm-board")?.getBoundingClientRect();
    if (r) burst(r.left + r.width / 2, r.top + r.height / 2, { n: 70, chars: ["♥", "✦", "♥"], speed: [320, 900], size: [12, 30], duration: 2.4 });
    gsap.fromTo(root.current!.querySelector(".mm-win"), { y: 20, scale: 0.9, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "back.out(1.8)" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won]);

  const flip = (i: number) => {
    if (lock.current || won || up.includes(i) || found.includes(cards[i].id)) return;
    if (!start) setStart(Date.now());
    sfx.tick();
    const next = [...up, i];
    setUp(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    lock.current = true;
    const [a, b] = next;
    if (cards[a].id === cards[b].id) {
      window.setTimeout(() => {
        setFound((f) => [...f, cards[a].id]);
        setUp([]);
        lock.current = false;
        sfx.pop();
        buzz(15);
        const el = root.current?.querySelectorAll<HTMLElement>(".mm-card")[b];
        const r = el?.getBoundingClientRect();
        if (r) burst(r.left + r.width / 2, r.top + r.height / 3, { n: 14, speed: [160, 380], size: [10, 20], duration: 1.2 });
      }, 520);
    } else {
      window.setTimeout(() => {
        setMiss([a, b]);
        window.setTimeout(() => {
          setUp([]);
          setMiss([]);
          lock.current = false;
        }, 420);
      }, 760);
    }
  };

  const again = () => {
    lock.current = true;
    setUp([]);
    setFound([]);
    setMoves(0);
    setStart(0);
    setSecs(0);
    setRecord(false);
    // shuffle once they are all face down again
    window.setTimeout(() => {
      setCards(deal(Math.random));
      lock.current = false;
    }, 650);
  };

  return (
    <section className="memory" id="memory" ref={root}>
      <div className="mm-head">
        <Kicker>chapter six</Kicker>
        <h2 className="display">
          do you <em>remember?</em>
        </h2>
        <p className="mm-sub">six of our photos, twice each, face down. find the pairs. (I know you will.)</p>
      </div>
      <div className="mm-table">
        <div className="mm-bar" aria-live="polite">
          <span className="mm-stat">
            <b>{moves}</b> moves
          </span>
          <span className="mm-stat">
            <b>
              {found.length}/{PAIRS.length}
            </b>{" "}
            pairs
          </span>
          <span className="mm-stat">
            <b>{clock(secs)}</b> time
          </span>
          <span className="mm-stat">
            best <b className="mm-best">{best ? `${best.moves} moves` : "—"}</b>
          </span>
        </div>
        <div className={`mm-board ${won ? "won" : ""}`}>
          {cards.map((c, i) => {
            const done = found.includes(c.id);
            const isUp = done || up.includes(i);
            return (
              <button
                key={c.key}
                className={`mm-card ${isUp ? "up" : ""} ${done ? "done" : ""} ${miss.includes(i) ? "miss" : ""}`}
                onClick={() => flip(i)}
                aria-label={isUp ? captions[c.id] : `card ${i + 1}, face down`}
                aria-pressed={isUp}
                data-cursor={isUp ? "♡" : "flip"}
              >
                <span className="mm-in">
                  <span className="mm-back" aria-hidden>
                    <span className="mm-mono hand">A♥D</span>
                  </span>
                  <span className="mm-face" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(c.id)} alt="" draggable={false} loading="lazy" />
                    <span className="mm-cap hand">{captions[c.id]}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mm-foot">
          {won ? (
            <p className="mm-win">
              <b className="hand">you remember everything ♡</b>
              <span>
                {moves} moves in {clock(secs)}
                {record ? " · a new best!" : ""}
              </span>
            </p>
          ) : (
            <p className="mm-hint hand">{moves === 0 ? "tap a card to start" : found.length ? "you’re good at this ♡" : "keep going…"}</p>
          )}
          <button className="mm-again hand" onClick={again} data-cursor="new deal">
            {won ? "play again ↺" : "shuffle ↺"}
          </button>
        </div>
      </div>
    </section>
  );
}
