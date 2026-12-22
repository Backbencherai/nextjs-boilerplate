"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { captions, memoryPairs, thumb } from "../content";
import { LANGUAGES, type Lang } from "../data/languages";
import { norm } from "../lib/detect";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { gsap, reduced } from "../lib/gsap";
import { stamp } from "./chatlog";
import { CODES } from "../lib/speak";
import { Head, useEsc, useLocal, useToast } from "./ui";

type Game = "memory" | "guess" | "catch";

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2] as const;
};

/* Games: three small games, all rigged in her favour */
export default function Games({ visible, params, nonce }: AppProps) {
  const [game, setGame] = useState<Game | null>(null);
  useEsc(game !== null, () => setGame(null));
  useEffect(() => {
    if (params?.game === "memory" || params?.game === "guess" || params?.game === "catch") setGame(params.game);
  }, [nonce, params?.game]);

  const back = () => setGame(null);
  if (game === "memory") return <Memory onBack={back} />;
  if (game === "guess") return <Guess onBack={back} />;
  if (game === "catch") return <Catch onBack={back} visible={visible} />;
  return <Picker onPick={setGame} />;
}

function Picker({ onPick }: { onPick: (g: Game) => void }) {
  const [mem] = useLocal<number>("dos-best-memory", 0);
  const [gus] = useLocal<number>("dos-best-guess", -1);
  const [cat] = useLocal<number>("dos-best-catch", 0);
  return (
    <div className="app gm-app">
      <Head title="Games" sub="three little games. you win every one." />
      <div className="app-body">
        <div className="gm-list">
          <button className="gm-pick t-mem" onClick={() => onPick("memory")} style={{ "--k": 0 } as React.CSSProperties}>
            <span className="gm-art" aria-hidden="true">
              <i className="gm-mini a" />
              <i className="gm-mini b" />
              <i className="gm-mini c">
                <img src={thumb(memoryPairs[0])} alt="" />
              </i>
            </span>
            <span className="gm-pick-txt">
              <b>Memory</b>
              <small>Find the six pairs of us.</small>
              <em>{mem ? `Best: ${mem} moves` : "Not played yet"}</em>
            </span>
            <span className="gm-go">Play</span>
          </button>
          <button className="gm-pick t-guess" onClick={() => onPick("guess")} style={{ "--k": 1 } as React.CSSProperties}>
            <span className="gm-art" aria-hidden="true">
              <i className="gm-bub one">Te amo</i>
              <i className="gm-bub two">愛してる</i>
              <i className="gm-bub three">?</i>
            </span>
            <span className="gm-pick-txt">
              <b>Guess the language</b>
              <small>Ten I love yous. Name the language.</small>
              <em>{gus >= 0 ? `Best: ${gus} of 10` : "Not played yet"}</em>
            </span>
            <span className="gm-go">Play</span>
          </button>
          <button className="gm-pick t-catch" onClick={() => onPick("catch")} style={{ "--k": 2 } as React.CSSProperties}>
            <span className="gm-art" aria-hidden="true">
              <svg viewBox="0 0 120 90">
                {[
                  [24, 16, 0, 1, "#fff"],
                  [92, 8, 1.1, 0.8, "#ffe08a"],
                  [60, 26, 2.2, 0.95, "#fff"],
                  [42, 40, 3.1, 0.62, "#ffe08a"],
                  [80, 38, 4, 0.7, "#fff"],
                ].map(([x, y, d, s, c]) => (
                  <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                    <path className="gm-fall" style={{ animationDelay: `${-Number(d)}s` }} d="M0 -7c-4-6.4-14-3.4-12 4C-10.8 2 0 9 0 9s10.8-7 12-12c2-7.4-8-10.4-12-4z" fill={String(c)} />
                  </g>
                ))}
                <path d="M34 66h52l-6 18.5a5 5 0 0 1-4.8 3.5H44.8a5 5 0 0 1-4.8-3.5z" fill="#fff" />
                <rect x="30" y="61" width="60" height="9" rx="4.5" fill="#fff" />
                <path d="M60 83s-7-4.2-7-9.1a3.9 3.9 0 0 1 7-2.3 3.9 3.9 0 0 1 7 2.3c0 4.9-7 9.1-7 9.1z" fill="#f0643c" />
              </svg>
            </span>
            <span className="gm-pick-txt">
              <b>Catch my hearts</b>
              <small>Thirty seconds. Catch every one I send.</small>
              <em>{cat ? `Best: ${cat} hearts` : "Not played yet"}</em>
            </span>
            <span className="gm-go">Play</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Memory ─────────────────────────────────────────── */

const deal = () => shuffle([...memoryPairs, ...memoryPairs]);

function Memory({ onBack }: { onBack: () => void }) {
  const [deck, setDeck] = useState(deal);
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState<number[]>([]);
  const [got, setGot] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [, tick] = useState(0);
  const [best, setBest] = useLocal<number>("dos-best-memory", 0);
  const prev = useRef(best);
  const [line, setLine] = useState("");
  const won = got.length === memoryPairs.length;

  useEffect(() => {
    if (!start || won) return;
    const t = window.setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [start, won]);

  useEffect(() => {
    if (!won) return;
    setEnd(Date.now());
    sfx.success();
    buzz([20, 60, 20]);
    rain(48);
    if (!prev.current || moves < prev.current) setBest(moves);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won]);

  const flip = (i: number, el: HTMLElement) => {
    if (open.length >= 2 || open.includes(i) || got.includes(deck[i])) return;
    if (!start) setStart(Date.now());
    sfx.tap();
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next;
    if (deck[a] === deck[b]) {
      window.setTimeout(() => {
        setGot((g) => [...g, deck[a]]);
        setOpen([]);
        sfx.chime();
        buzz(15);
        setLine(captions[deck[a]] ?? "");
        const [x, y] = center(el);
        burst(x, y, { n: 14, size: [10, 20], speed: [140, 320] });
      }, 420);
    } else {
      window.setTimeout(() => setOpen([]), 900);
    }
  };

  const again = () => {
    setDeck(deal());
    setRound((r) => r + 1);
    setOpen([]);
    setGot([]);
    setMoves(0);
    setStart(0);
    setEnd(0);
    setLine("");
    prev.current = best;
  };

  const secs = start ? Math.floor(((end || Date.now()) - start) / 1000) : 0;
  const isBest = won && (!prev.current || moves < prev.current);

  return (
    <div className="app gm-app">
      <Head title="Memory" back="Games" onBack={onBack} big={false}>
        <button className="ibtn" onClick={again} aria-label="Shuffle and start again">
          <G n="replay" />
        </button>
      </Head>
      <div className="gm-stage">
        <div className="gm-stats" aria-live="polite">
          <span>
            <b>{moves}</b> {moves === 1 ? "move" : "moves"}
          </span>
          <span>
            <b>{got.length}</b>/{memoryPairs.length} pairs
          </span>
          <span>
            <b>{clock(secs)}</b>
          </span>
        </div>
        <div className="gm-board">
          <div className="gm-grid">
            {deck.map((id, i) => {
              const up = open.includes(i) || got.includes(id);
              const done = got.includes(id);
              return (
                <button
                  key={`${round}-${i}`}
                  className={`gm-card ${up ? "up" : ""} ${done ? "got" : ""}`}
                  style={{ "--i": i } as React.CSSProperties}
                  onClick={(e) => flip(i, e.currentTarget)}
                  aria-label={up ? `Photo: ${captions[id] ?? "us"}${done ? ", matched" : ""}` : `Card ${i + 1}, face down`}
                  aria-disabled={done}
                >
                  <span className="gm-in">
                    <span className="gm-back" aria-hidden="true">
                      <svg viewBox="0 0 40 40">
                        <path d="M20 31s-11-6.6-11-14.2C9 12.5 12 10 15.2 10c2 0 3.8 1.1 4.8 2.8 1-1.7 2.8-2.8 4.8-2.8 3.2 0 6.2 2.5 6.2 6.8C31 24.4 20 31 20 31z" />
                      </svg>
                    </span>
                    <span className="gm-front">
                      <img src={thumb(id)} alt="" draggable={false} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="gm-line hand" key={line}>
          {line || "tap two cards. find us."}
        </p>
      </div>
      {won && (
        <div className="gm-over" role="dialog" aria-label="You won">
          <div className="gm-over-card">
            <span className="gm-trophy" aria-hidden="true">
              <G n="heartFill" />
            </span>
            <h2>You found all of us</h2>
            <p>
              {moves} moves · {clock(secs)}
              {isBest ? " · new best!" : best ? ` · best ${best}` : ""}
            </p>
            <div className="gm-over-btns">
              <button className="btn soft" onClick={onBack}>
                Games
              </button>
              <button className="btn" onClick={again} autoFocus>
                Play again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Guess the language ─────────────────────────────── */

const POOL = LANGUAGES.filter((l) => l.lang !== "English");
type Round = { q: Lang; opts: Lang[] };

function rounds(n = 10): Round[] {
  return shuffle(POOL)
    .slice(0, n)
    .map((q) => {
      const same = (x: Lang) => norm(x.text) === norm(q.text);
      const others = shuffle(POOL.filter((l) => l.lang !== q.lang && !same(l))).slice(0, 3);
      return { q, opts: shuffle([q, ...others]) };
    });
}

function speak(l: Lang) {
  if (!("speechSynthesis" in window)) return false;
  const code = CODES[l.lang]?.toLowerCase();
  if (!code) return false;
  const vs = window.speechSynthesis.getVoices();
  const v = vs.find((x) => x.lang.toLowerCase().replace("_", "-") === code) ?? vs.find((x) => x.lang.toLowerCase().startsWith(code.split("-")[0]));
  if (!v) return false;
  const u = new SpeechSynthesisUtterance(l.text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

function Guess({ onBack }: { onBack: () => void }) {
  const os = useOS();
  const [set, setSet] = useState(() => rounds());
  const [i, setI] = useState(0);
  const [pickd, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [fresh, setFresh] = useState(0);
  const [over, setOver] = useState(false);
  const [best, setBest] = useLocal<number>("dos-best-guess", -1);
  const prev = useRef(best);
  const [toast, show] = useToast();
  const next = useRef<HTMLButtonElement>(null);
  const r = set[i];

  useEffect(() => {
    if (pickd) next.current?.focus();
  }, [pickd]);

  const choose = (l: Lang, el: HTMLElement) => {
    if (pickd) return;
    setPick(l.lang);
    if (l.lang === r.q.lang) {
      setScore((s) => s + 1);
      if (stamp(r.q.lang)) setFresh((f) => f + 1);
      sfx.chime();
      buzz(15);
      const [x, y] = center(el);
      burst(x, y, { n: 12, size: [10, 18], speed: [120, 300] });
    } else {
      sfx.beep();
      buzz([30, 40, 30]);
    }
  };

  const go = () => {
    if (i + 1 < set.length) {
      setI(i + 1);
      setPick(null);
      return;
    }
    setOver(true);
    const final = score;
    if (final > prev.current) setBest(final);
    if (final >= 7) rain(40);
    sfx.success();
  };

  const again = () => {
    prev.current = Math.max(prev.current, score);
    setSet(rounds());
    setI(0);
    setPick(null);
    setScore(0);
    setFresh(0);
    setOver(false);
  };

  const right = pickd === r.q.lang;
  const verdict =
    score === 10 ? "Fluent in us ♥" : score >= 7 ? "Practically a translator" : score >= 4 ? "You’re learning me" : "Every one of them still means I love you";

  return (
    <div className="app gm-app">
      <Head title="Guess the language" back="Games" onBack={onBack} big={false} />
      <div className="gm-stage gs">
        <div className="gs-dots" aria-label={`Round ${i + 1} of ${set.length}, ${score} right`}>
          {set.map((_, k) => (
            <i key={k} className={k < i || (k === i && pickd) ? "done" : k === i ? "now" : ""} />
          ))}
        </div>
        <div className="gs-q" key={`${r.q.lang}-${i}`}>
          <small>Which language is this?</small>
          <p lang={CODES[r.q.lang]}>{r.q.text}</p>
          <button
            className="btn soft sm"
            onClick={() => {
              if (!speak(r.q)) show("No voice for this one on your device");
            }}
          >
            <G n="speaker" /> Hear it
          </button>
        </div>
        <div className="gs-opts">
          {r.opts.map((o) => (
            <button
              key={o.lang}
              className={`gs-opt ${pickd ? (o.lang === r.q.lang ? "yes" : o.lang === pickd ? "no" : "dim") : ""}`}
              onClick={(e) => choose(o, e.currentTarget)}
              aria-disabled={!!pickd}
            >
              {o.lang}
              {pickd && o.lang === r.q.lang && <G n="check" />}
            </button>
          ))}
        </div>
        <div className="gs-foot" aria-live="polite">
          {pickd ? (
            <>
              <p className={right ? "ok" : "bad"}>{right ? "Yes! That’s " + r.q.lang + "." : `It was ${r.q.lang}. Still means I love you.`}</p>
              <button className="btn" onClick={go} ref={next}>
                {i + 1 < set.length ? "Next" : "See score"} <G n="next" />
              </button>
            </>
          ) : (
            <p>
              Round {i + 1} of {set.length} · {score} right
            </p>
          )}
        </div>
      </div>
      {over && (
        <div className="gm-over" role="dialog" aria-label="Your score">
          <div className="gm-over-card">
            <span className="gm-score">
              {score}
              <small>/10</small>
            </span>
            <h2>{verdict}</h2>
            <p>
              {score > prev.current ? "New best!" : prev.current >= 0 ? `Best: ${Math.max(prev.current, score)} of 10` : ""}
              {fresh > 0 && ` · ${fresh} new passport stamp${fresh === 1 ? "" : "s"}`}
            </p>
            <div className="gm-over-btns">
              {fresh > 0 ? (
                <button className="btn soft" onClick={(e) => os.open("translate", { tab: "passport" }, e.currentTarget)}>
                  See passport
                </button>
              ) : (
                <button className="btn soft" onClick={onBack}>
                  Games
                </button>
              )}
              <button className="btn" onClick={again} autoFocus>
                Play again
              </button>
            </div>
          </div>
        </div>
      )}
      {toast}
    </div>
  );
}

/* ── Catch my hearts ────────────────────────────────── */

type Item = { x: number; y: number; v: number; kind: 0 | 1 | 2; s: number; rot: number; vr: number };
type Pop = { x: number; y: number; t: number; text: string; good: boolean };
const SECONDS = 30;

function heartPath(c: CanvasRenderingContext2D, s: number) {
  c.beginPath();
  c.moveTo(0, s * 0.35);
  c.bezierCurveTo(-s * 0.1, s * 0.25, -s * 0.55, -s * 0.05, -s * 0.5, -s * 0.3);
  c.bezierCurveTo(-s * 0.45, -s * 0.58, -s * 0.08, -s * 0.6, 0, -s * 0.3);
  c.bezierCurveTo(s * 0.08, -s * 0.6, s * 0.45, -s * 0.58, s * 0.5, -s * 0.3);
  c.bezierCurveTo(s * 0.55, -s * 0.05, s * 0.1, s * 0.25, 0, s * 0.35);
  c.closePath();
}

function Catch({ onBack, visible }: { onBack: () => void; visible: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [best, setBest] = useLocal<number>("dos-best-catch", 0);
  const prev = useRef(best);
  const paused = useRef(false);

  useEffect(() => {
    paused.current = !visible;
  }, [visible]);

  // draw the idle scene once so the board is never empty
  useEffect(() => {
    if (phase === "play") return;
    const c = cv.current;
    const w = wrap.current;
    if (!c || !w) return;
    const size = () => {
      const r = w.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      c.width = r.width * d;
      c.height = r.height * d;
      const g = c.getContext("2d");
      if (!g) return;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, r.width, r.height);
      basket(g, r.width / 2, r.height - 34);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(w);
    return () => ro.disconnect();
  }, [phase]);

  useEffect(() => {
    if (phase !== "play") return;
    const c = cv.current;
    const w = wrap.current;
    if (!c || !w) return;
    const g = c.getContext("2d");
    if (!g) return;
    let W = 0;
    let H = 0;
    const size = () => {
      const r = w.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      c.width = W * d;
      c.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(w);

    let bx = W / 2;
    let target = bx;
    let keys = 0;
    let items: Item[] = [];
    let pops: Pop[] = [];
    let spawn = 0;
    let t = 0;
    let last = performance.now();
    let pts = 0;
    let shown = SECONDS;
    let raf = 0;
    let flash = 0;
    const font = `800 18px ${getComputedStyle(c).fontFamily}`;

    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      target = e.clientX - r.left;
    };
    const kd = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") keys = -1;
      else if (e.key === "ArrowRight") keys = 1;
      else return;
      e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => {
      if ((e.key === "ArrowLeft" && keys < 0) || (e.key === "ArrowRight" && keys > 0)) keys = 0;
    };
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerdown", move);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (paused.current || document.hidden) dt = 0;
      t += dt;
      const k = Math.min(1, t / SECONDS);

      // input
      if (keys) target = bx + keys * 40;
      target = Math.max(46, Math.min(W - 46, target));
      bx += (target - bx) * Math.min(1, dt * 14);

      // spawn
      spawn -= dt;
      if (spawn <= 0 && dt > 0) {
        spawn = 0.62 - k * 0.34;
        const roll = Math.random();
        const kind: Item["kind"] = roll < 0.08 ? 1 : roll < 0.26 ? 2 : 0;
        items.push({ x: 24 + Math.random() * (W - 48), y: -24, v: 150 + k * 240 + Math.random() * 60, kind, s: kind === 1 ? 30 : 26 + Math.random() * 8, rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 1.4 });
      }

      // fall and catch
      const by = H - 34;
      items = items.filter((it) => {
        it.y += it.v * dt;
        it.rot += it.vr * dt;
        if (it.y > by - 18 && it.y < by + 10 && Math.abs(it.x - bx) < 46 + it.s * 0.3) {
          const gain = it.kind === 1 ? 3 : it.kind === 2 ? -2 : 1;
          pts = Math.max(0, pts + gain);
          setScore(pts);
          pops.push({ x: it.x, y: by - 30, t: 0, text: gain > 0 ? `+${gain}` : `${gain}`, good: gain > 0 });
          if (it.kind === 2) {
            flash = 1;
            sfx.crack();
            buzz(40);
            if (!reduced()) gsap.to(w, { keyframes: { x: [-7, 7, -4, 4, 0] }, duration: 0.35, ease: "none" });
          } else {
            sfx.pop();
            if (it.kind === 1) buzz(15);
          }
          return false;
        }
        return it.y < H + 30;
      });

      // draw
      g.clearRect(0, 0, W, H);
      if (flash > 0) {
        g.fillStyle = `rgba(120, 120, 140, ${flash * 0.18})`;
        g.fillRect(0, 0, W, H);
        flash = Math.max(0, flash - dt * 3);
      }
      for (const it of items) {
        g.save();
        g.translate(it.x, it.y);
        g.rotate(it.rot);
        heartPath(g, it.s);
        if (it.kind === 2) {
          g.fillStyle = "#9a93a6";
          g.fill();
          g.strokeStyle = "#f7f3fa";
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(0, -it.s * 0.3);
          g.lineTo(-it.s * 0.1, -it.s * 0.08);
          g.lineTo(it.s * 0.08, it.s * 0.06);
          g.lineTo(-it.s * 0.04, it.s * 0.33);
          g.stroke();
        } else {
          const gr = g.createLinearGradient(0, -it.s * 0.5, 0, it.s * 0.4);
          if (it.kind === 1) {
            gr.addColorStop(0, "#ffe08a");
            gr.addColorStop(1, "#f2a516");
          } else {
            gr.addColorStop(0, "#ff7d99");
            gr.addColorStop(1, "#e8325a");
          }
          g.fillStyle = gr;
          g.fill();
          g.fillStyle = "rgba(255,255,255,.55)";
          g.beginPath();
          g.ellipse(-it.s * 0.22, -it.s * 0.28, it.s * 0.09, it.s * 0.05, -0.6, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }
      basket(g, bx, by);
      pops = pops.filter((p) => {
        p.t += dt;
        g.globalAlpha = Math.max(0, 1 - p.t / 0.8);
        g.fillStyle = p.good ? "#e8325a" : "#7d7590";
        g.font = font;
        g.textAlign = "center";
        g.fillText(p.text, p.x, p.y - p.t * 40);
        g.globalAlpha = 1;
        return p.t < 0.8;
      });

      const rem = Math.max(0, Math.ceil(SECONDS - t));
      if (rem !== shown) {
        shown = rem;
        setLeft(rem);
        if (rem <= 3 && rem > 0) sfx.tick();
      }
      if (t >= SECONDS) {
        cancelAnimationFrame(raf);
        setPhase("over");
        if (pts > prev.current) {
          setBest(pts);
          rain(44);
        }
        sfx.success();
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerdown", move);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const play = () => {
    prev.current = Math.max(prev.current, best);
    setScore(0);
    setLeft(SECONDS);
    setPhase("play");
    sfx.whoosh();
  };

  return (
    <div className="app gm-app ct-app">
      <Head title="Catch my hearts" back="Games" onBack={onBack} big={false} />
      <div className="gm-stage">
        <div className="ct-hud" aria-live="polite">
          <span>
            <G n="heartFill" /> <b>{score}</b>
          </span>
          <span className={left <= 5 && phase === "play" ? "low" : ""}>
            <G n="timer" /> <b>{left}s</b>
          </span>
        </div>
        <div className="ct-board" ref={wrap}>
          <canvas ref={cv} aria-label="Game board. Move with your finger, the mouse, or the arrow keys." role="img" />
          {phase !== "play" && (
            <div className="ct-card">
              {phase === "ready" ? (
                <>
                  <h2>Catch my hearts</h2>
                  <p>
                    Move with your finger, the mouse or the arrow keys.
                    <br />
                    <span className="ct-key pink" /> +1 <span className="ct-key gold" /> +3 <span className="ct-key grey" /> −2
                  </p>
                  <button className="btn" onClick={play} autoFocus>
                    Start
                  </button>
                </>
              ) : (
                <>
                  <span className="gm-score">
                    {score}
                    <small> hearts</small>
                  </span>
                  <h2>{score > prev.current ? "New best!" : score >= 25 ? "You caught almost all of them" : "I’ll keep sending more"}</h2>
                  <p>{best ? `Best: ${Math.max(best, score)}` : ""}</p>
                  <button className="btn" onClick={play} autoFocus>
                    Play again
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function basket(g: CanvasRenderingContext2D, x: number, y: number) {
  g.save();
  g.translate(x, y);
  g.fillStyle = "rgba(0,0,0,.12)";
  g.beginPath();
  g.ellipse(0, 22, 40, 6, 0, 0, Math.PI * 2);
  g.fill();
  const gr = g.createLinearGradient(0, -16, 0, 18);
  gr.addColorStop(0, "#ff6b8b");
  gr.addColorStop(1, "#c81f47");
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-44, -14);
  g.lineTo(44, -14);
  g.quadraticCurveTo(40, 18, 22, 18);
  g.lineTo(-22, 18);
  g.quadraticCurveTo(-40, 18, -44, -14);
  g.closePath();
  g.fill();
  g.fillStyle = "#ffd0da";
  g.beginPath();
  g.roundRect(-48, -20, 96, 9, 5);
  g.fill();
  g.translate(0, 3);
  heartPath(g, 16);
  g.fillStyle = "#fff";
  g.fill();
  g.restore();
}
