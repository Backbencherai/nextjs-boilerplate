"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { loadFont } from "../lib/fonts";
import { shareLink, shareText } from "../lib/share";
import { dice, wordPhoto } from "../lib/wordart";
import { G } from "../os/icons";
import { callName, picUrl, type Look, type Site } from "./made";
import { COLOR } from "./looks";

/* The parts every made site is put together from */

/** adds "in" to every section as it comes into view, and remembers which one is on */
export function useSections(box: React.RefObject<HTMLElement | null>, on: boolean, key: unknown) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || !on) return;
    const all = [...el.querySelectorAll<HTMLElement>(":scope > .md-sec")];
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) e.target.classList.add("in");
          if (e.isIntersecting && e.intersectionRatio > 0.5) setAt(all.indexOf(e.target as HTMLElement));
        }
      },
      { root: el, threshold: [0.18, 0.51] }
    );
    all.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [box, on, key]);
  return at;
}

/* ── things that float by, different on every template ── */

export function Air({ look, color, still }: { look: Look; color: number; still?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!;
    const g = c.getContext("2d")!;
    const col = COLOR[color];
    const r = dice(9);
    let [w, h, k, raf, last] = [0, 0, 1, 0, 0];
    let on = true;
    const bits = Array.from({ length: look === "stars" ? 0 : look === "movie" ? 34 : 18 }, () => ({ x: r(), y: r(), z: 0.4 + r() * 0.6, a: r() * 6.28, v: 0.3 + r() * 0.7, s: r() }));
    const heart = (s: number) => {
      g.beginPath();
      g.moveTo(0, s * 0.95);
      g.bezierCurveTo(-s * 2, -s * 0.2, -s * 1.05, -s * 1.35, 0, -s * 0.42);
      g.bezierCurveTo(s * 1.05, -s * 1.35, s * 2, -s * 0.2, 0, s * 0.95);
      g.fill();
    };
    const draw = (t: number) => {
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const b of bits) {
        const up = look === "hearts" || look === "tape" || look === "ask" ? -1 : 1;
        const y = (((b.y + up * t * 0.014 * b.v) % 1.12) + 1.12) % 1.12;
        // they keep to the sides and grow faint on their way over the words
        const x = (look === "movie" ? b.x : b.x < 0.5 ? b.x * 0.34 : 1 - (1 - b.x) * 0.34) + Math.sin(t * 0.35 * b.v + b.a) * 0.03;
        const mid = look === "movie" ? 1 : 0.12 + 0.88 * Math.min(1, Math.max(0, (Math.abs(x - 0.5) - 0.3) / 0.14));
        const s = (look === "movie" ? 1.6 : 9 * Math.min(1.25, Math.max(0.42, Math.min(w, h) / 390))) * b.z;
        g.save();
        g.translate(x * w, (y - 0.06) * h);
        g.globalAlpha = (look === "movie" ? 0.5 : look === "hearts" ? 0.2 : 0.42) * mid * b.z * (0.7 + 0.3 * Math.sin(t * b.v + b.a));
        if (look === "letter") {
          // petals
          g.rotate(t * 0.4 * b.v + b.a);
          g.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 * b.v + b.a)));
          g.fillStyle = b.s > 0.5 ? col.light : col.day[2];
          g.beginPath();
          g.moveTo(0, -s);
          g.bezierCurveTo(s, -s * 0.8, s * 0.9, s * 0.6, 0, s);
          g.bezierCurveTo(-s * 0.9, s * 0.6, -s, -s * 0.8, 0, -s);
          g.fill();
        } else if (look === "tape") {
          g.rotate(Math.sin(t * 0.6 + b.a) * 0.3);
          g.fillStyle = g.strokeStyle = b.s > 0.5 ? col.main : col.deep;
          g.lineWidth = s * 0.2;
          g.beginPath();
          g.ellipse(-s * 0.4, s * 0.7, s * 0.42, s * 0.32, -0.4, 0, 7);
          g.fill();
          g.beginPath();
          g.moveTo(-s * 0.03, s * 0.6);
          g.lineTo(-s * 0.03, -s);
          g.quadraticCurveTo(s * 0.7, -s * 0.5, s * 0.5, s * 0.05);
          g.stroke();
        } else if (look === "movie") {
          g.fillStyle = "#ffe9c4";
          g.beginPath();
          g.arc(0, 0, s, 0, 7);
          g.fill();
        } else {
          g.rotate(Math.sin(t * 0.5 * b.v + b.a) * 0.4);
          g.fillStyle = b.s > 0.6 ? col.pop : col.light;
          heart(s * 0.62);
        }
        g.restore();
      }
    };
    const size = () => {
      k = Math.min(1.5, window.devicePixelRatio || 1);
      [w, h] = [c.clientWidth, c.clientHeight];
      [c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
      draw(3);
    };
    const loop = (now: number) => {
      if (!on) return;
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      draw(now / 1000);
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    if (!still && !reduced() && bits.length) raf = requestAnimationFrame(loop);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [look, color, still]);
  return <canvas className="md-air" ref={cv} aria-hidden />;
}

/* ── their photo, written in words ── */

export function Portrait({ site }: { site: Site }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    if (!site.pic) return;
    let dead = false;
    const im = new Image();
    im.onload = async () => {
      const ui = getComputedStyle(document.documentElement).getPropertyValue("--f-ui").trim() || "sans-serif";
      await loadFont(`800 20px ${ui}`);
      const c = cv.current;
      if (dead || !c) return;
      [c.width, c.height] = [960, 1200];
      const g = c.getContext("2d");
      if (g) wordPhoto(g, im, { x: 0, y: 0, w: 960, h: 1200 }, ui, { row: 11.5, under: 0.58 });
      c.classList.add("on");
    };
    im.src = picUrl(site.pic);
    return () => void (dead = true);
  }, [site.pic]);
  if (!site.pic) return null;
  return (
    <div className="md-por">
      <button className={plain ? "plain" : ""} onClick={() => (sfx.tick(), setPlain((v) => !v))} aria-pressed={plain} aria-label={plain ? "Show it written in words" : "Show the photo"}>
        <canvas ref={cv} role="img" aria-label={`${site.a} and ${site.b}, written in I love yous`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={picUrl(site.pic)} alt="" />
      </button>
      <p className="hand">
        us, written in <span>I love yous</span>
      </p>
    </div>
  );
}

/* ── the reasons, told the way the template would ── */

/** the outline of a heart in as many pieces as there are reasons, each as long as the others */
function pieces(n: number) {
  const all = Array.from({ length: 241 }, (_, i) => {
    const t = (i / 240) * Math.PI * 2;
    return [50 + 2.8 * 16 * Math.sin(t) ** 3, 38 - 2.8 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as const;
  });
  const far = [0];
  for (let i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const cut = Array.from({ length: n + 1 }, (_, i) => (i === n ? 240 : far.findIndex((d) => d >= (far[240] * i) / n)));
  return cut.slice(0, n).map((c, i) => ({
    at: all[c],
    d: `M${all
      .slice(c, cut[i + 1] + 1)
      .map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`)
      .join("L")}`,
  }));
}
const TWINKLE = "M12 1.5c1 6.5 3.5 9.5 10.5 10.5-7 1-9.5 4-10.5 10.5C11 16 8.5 13 1.5 12 8.5 11 11 8 12 1.5z";

export function Whys({ site }: { site: Site }) {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<number[]>([]);
  const n = site.why.length;
  const look = site.look;
  const next = () => {
    sfx.tick();
    buzz(6);
    setAt((v) => (v + 1) % n);
  };
  const heart = useMemo(() => pieces(Math.max(1, n)), [n]);
  if (look === "stars")
    return (
      <div className="wy-sky">
        <h2>Every star is a reason</h2>
        <div className={`wy-stars ${seen.length === n ? "all" : ""}`}>
          <svg viewBox="0 0 100 92" aria-hidden>
            {heart.map((h, i) => (
              <path key={i} d={h.d} pathLength={1} className={seen.includes(i) && seen.includes((i + 1) % n) ? "on" : ""} />
            ))}
          </svg>
          {site.why.map((w, i) => (
            <button
              key={i}
              className={`${at === i && seen.length ? "on" : ""} ${seen.includes(i) ? "lit" : ""}`}
              style={{ "--x": `${heart[i].at[0]}%`, "--y": `${(heart[i].at[1] / 92) * 100}%`, "--i": i } as React.CSSProperties}
              onClick={() => {
                sfx.chime();
                setAt(i);
                setSeen((s) => (s.includes(i) ? s : [...s, i]));
              }}
              aria-label={`Reason ${i + 1}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={TWINKLE} fill="currentColor" />
              </svg>
            </button>
          ))}
        </div>
        <p className="wy-say" key={seen.length ? at : "none"} aria-live="polite">
          {seen.length ? site.why[at] : "tap the stars"}
        </p>
        <small>
          {seen.length === n ? "and that makes a whole heart" : `${seen.length} of ${n}`}
        </small>
      </div>
    );
  if (look === "tape")
    return (
      <div className="wy-list">
        <h2>Side A</h2>
        <ol>
          {site.why.map((w, i) => (
            <li key={i} className={at === i ? "on" : ""} style={{ "--i": i } as React.CSSProperties}>
              <button onClick={() => (sfx.tick(), setAt(i))} aria-current={at === i}>
                <span className="wy-no">
                  {at === i ? (
                    <span className="eq on" aria-hidden>
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    i + 1
                  )}
                </span>
                <b>{w}</b>
                <small>∞</small>
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  if (look === "movie")
    return (
      <div className="wy-film">
        <h2>The best scenes</h2>
        <div className="wy-strip" tabIndex={0} role="group" aria-label="Scenes, swipe to see them all">
          {site.why.map((w, i) => (
            <figure key={i} style={{ "--i": i } as React.CSSProperties}>
              <small>
                Scene {i + 1} · take <i>∞</i>
              </small>
              <b>{w}</b>
            </figure>
          ))}
        </div>
      </div>
    );
  if (look === "letter")
    return (
      <div className="wy-notes">
        <h2 className="hand">P.S. a few reasons</h2>
        <div>
          {site.why.map((w, i) => (
            <button key={i} className={`hand ${seen.includes(i) ? "open" : ""}`} style={{ "--i": i, "--r": `${[-2.5, 1.8, -1.2, 2.6, -1.8, 1.2, -2.2, 2][i % 8]}deg` } as React.CSSProperties} onClick={() => (sfx.page(), setSeen((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i])))} aria-expanded={seen.includes(i)}>
              <span aria-hidden={seen.includes(i)}>no. {i + 1}</span>
              <b aria-hidden={!seen.includes(i)}>{w}</b>
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className="wy-deck">
      <h2>{n === 1 ? "One reason" : `${n} reasons`} I love you</h2>
      <button onClick={next} aria-label={`Reason ${at + 1} of ${n}: ${site.why[at]}. Next`}>
        {site.why.map((w, i) => {
          const d = (i - at + n) % n;
          return (
            <span key={i} className={d === n - 1 && n > 1 ? "gone" : ""} style={{ "--d": Math.min(d, 3), zIndex: n - d } as React.CSSProperties} aria-hidden={d > 0}>
              {["", "low"].map((c) => (
                <small key={c} className={c}>
                  {i + 1}
                  <svg viewBox="0 0 24 24">
                    <path d="M12 20.5s-8-4.9-8-10.6A4.6 4.6 0 0 1 12 7.300a4.600 4.600 0 0 1 8 2.600c0 5.700-8 10.600-8 10.600z" fill="currentColor" />
                  </svg>
                </small>
              ))}
              <b>{w}</b>
            </span>
          );
        })}
      </button>
      {n > 1 && <small>tap for the next one</small>}
    </div>
  );
}

/* ── how long already ── */

export function Days({ site }: { site: Site }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const [y, m, d] = site.since.split("-").map(Number);
  const from = new Date(y, m - 1, d).getTime();
  const gone = Math.max(0, now - from);
  const days = Math.floor(gone / 864e5);
  const [hh, mm, ss] = [Math.floor(gone / 36e5) % 24, Math.floor(gone / 6e4) % 60, Math.floor(gone / 1000) % 60];
  const say = { hearts: "and my heart still does that thing", letter: "and I would write you every one of them again", stars: "under the same sky", ask: "and I like you more every single one", movie: "running time so far. no end credits", tape: "on repeat, and never once skipped" }[site.look];
  return (
    <div className="md-days">
      <p>We have been us for</p>
      <h2>
        {days.toLocaleString("en-US")}
        <span>{days === 1 ? "day" : site.look === "stars" ? "nights" : "days"}</span>
      </h2>
      <div className="md-clock" role="timer" aria-label={`${hh} hours, ${mm} minutes`}>
        {[
          [hh, "hours"],
          [mm, "minutes"],
          [ss, "seconds"],
        ].map(([v, l]) => (
          <span key={l}>
            <b key={v as number}>{String(v).padStart(2, "0")}</b>
            <small>{l}</small>
          </span>
        ))}
      </div>
      <p className="hand">{say}</p>
      <small>since {new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</small>
    </div>
  );
}

/* ── the question. There is a No. It would rather not be pressed ── */

const NO = ["No", "Are you sure?", "Think again", "Really?", "Last chance", "Not an option", "Nice try"];
export function Question({ site, link, quiet }: { site: Site; link: string | null; quiet?: boolean }) {
  const [yes, setYes] = useState(false);
  const [no, setNo] = useState(0);
  const [off, setOff] = useState<{ x: number; y: number } | null>(null);
  const [told, setTold] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const last = useRef(0);
  const run = () => {
    const [b, n] = [box.current, btn.current];
    if (!b || !n || performance.now() - last.current < 280) return;
    last.current = performance.now();
    const r = n.getBoundingClientRect();
    const k = r.width / Math.max(1, n.offsetWidth);
    const m = new DOMMatrixReadOnly(getComputedStyle(n).transform);
    const [bx, by] = [r.left - m.m41 * k, r.top - m.m42 * k];
    // anywhere on this page of the site that is free: never on the question, on Yes, or on the buttons at the edge
    const S = (b.closest(".md-sec") ?? b).getBoundingClientRect();
    const V = (b.closest(".md-scroll") ?? b).getBoundingClientRect();
    const [top, end] = [Math.max(S.top, V.top) + 12, Math.min(S.bottom, V.bottom) - 12];
    const edge = Math.max(14, V.width * 0.05, (V.width - 760) / 2);
    const stay = [...b.querySelectorAll("h2, small, .qs-yes"), ...(b.closest(".md")?.querySelectorAll(".md-sound, .md-dots") ?? [])].map((e) => e.getBoundingClientRect());
    const hit = (x: number, y: number, R: DOMRect) => x < R.right + 14 && x + r.width > R.left - 14 && y < R.bottom + 14 && y + r.height > R.top - 14;
    let [x, y] = [bx, by];
    for (let i = 0; i < 80; i++) {
      const X = V.left + edge + Math.random() * Math.max(0, V.width - r.width - edge * 2);
      const Y = top + Math.random() * Math.max(0, end - top - r.height);
      if (hit(X, Y, r) || stay.some((q) => hit(X, Y, q))) continue;
      [x, y] = [X, Y];
      break;
    }
    setOff({ x: (x - bx) / k, y: (y - by) / k });
    setNo((v) => v + 1);
    sfx.whoosh();
  };
  const say = () => {
    setYes(true);
    buzz([20, 60, 20, 60, 40]);
    sfx.success();
    if (!quiet) {
      const r = box.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height * 0.5, { n: 46, speed: [280, 700], size: [14, 30] });
      rain(50);
    }
  };
  const tell = async () => {
    const t = `I said YES ♥ (${site.ask})`;
    const r = link ? await shareLink(t, link) : await shareText(t);
    setTold(r === "shared" ? "On its way ♥" : r === "copied" ? `Copied. Paste it to ${site.a} ♥` : "");
  };
  return (
    <div className={`qs ${yes ? "yes" : ""}`} ref={box}>
      {yes ? (
        <>
          <h2>I knew it ♥</h2>
          <p role="status">{told || `${site.a} is going to be so happy.`}</p>
          <button className="md-btn" onClick={() => void tell()}>
            <G n="send" /> Tell {site.a}
          </button>
        </>
      ) : (
        <>
          <small>{callName(site)}, one question</small>
          <h2>{site.ask}</h2>
          <div className="qs-btns">
            <button className="md-btn qs-yes" style={{ "--big": 1 + Math.min(no, 6) * 0.09 } as React.CSSProperties} onClick={say}>
              Yes
            </button>
            <button ref={btn} className={`md-btn soft qs-no ${off ? "moved" : ""}`} style={off ? { transform: `translate(${off.x}px, ${off.y}px)` } : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && run()} onClick={run}>
              {NO[no % NO.length]}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
