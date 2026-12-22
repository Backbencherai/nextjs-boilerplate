"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { Certificate, ON, PEN, drawInk, handName } from "../lib/certificate";
import { PAD, inkLength, type Ink, type Signs, type Who } from "../lib/ink";
import { bothOn, dayOf, other, type Deed } from "../lib/paper";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { copyText, shareLink } from "../lib/share";
import { G } from "../os/icons";
import Code, { CODE_MOST } from "./Code";

/* ──────────────────────────────────────────────────────────────
   The paper, and the pen. One of them signs and sends it; the other one's
   phone opens it, writes the first name again stroke by stroke, and waits
   for the second. When both are on it the seal comes down.
   ────────────────────────────────────────────────────────────── */

type View = "pad" | "send" | "done";

export type PaperProps = {
  deed: Deed;
  start: Signs;
  /** signatures that just came with a link: they write themselves */
  fresh?: Who[];
  /** both are on it, and the other one's phone doesn't know yet */
  owe?: boolean;
  /** who holds this phone, if that is known */
  me?: Who | null;
  /** the link that carries these signatures, or null when this is only a file */
  link: (s: Signs) => string | null;
  /** what goes with the link in the chat */
  note: (from: string, both: boolean) => string;
  onSign: (s: Signs, by: Who) => void;
  thud?: () => void;
  mouse?: boolean;
  ask: string;
  where: string;
  /** what stands at the bottom, once there is nothing left to sign here */
  children?: React.ReactNode;
};

export default function Paper({ deed, start, fresh = [], owe = false, me = null, link, note, onSign, thud, mouse, ask, where, children }: PaperProps) {
  const sheet = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLCanvasElement>(null);
  const cert = useRef<Certificate | null>(null);
  const [signs, setSigns] = useState(start);
  const none = !signs.a && !signs.b;
  const missing: Who | null = bothOn(signs) ? null : signs.a ? "b" : signs.b ? "a" : null;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b");
  const [view, setView] = useState<View>(() => (bothOn(start) ? "done" : none || me === missing ? "pad" : "send"));
  const [back, setBack] = useState(owe);
  const [code, setCode] = useState(false);
  const [say, setSay] = useState("");
  const [ready, setReady] = useState(false);
  const [has, setHas] = useState<"nothing" | "some" | "enough">("nothing");
  const ink = useRef<Ink>([]);
  const typed = useRef(false);
  const raf = useRef(0);
  const at = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 });
  const live = useRef({ signs, turn, view });
  live.current = { signs, turn, view };

  const drop = (c: Certificate, delay: number) => {
    const hit = () => {
      buzz([34, 50, 16]);
      thud?.();
      const r = sheet.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height * 0.84, { n: 26, speed: [160, 420], size: [10, 20] });
      if (!reduced() && sheet.current) gsap.fromTo(sheet.current, { y: 0 }, { keyframes: { y: [0, 5, -3, 0] }, duration: 0.3, ease: "none" });
    };
    if (reduced()) {
      c.seal = 1;
      c.draw();
      return hit();
    }
    gsap.fromTo(c, { seal: 0.01 }, { seal: 1, duration: 0.36, delay, ease: "power3.in", immediateRender: false, onUpdate: () => c.draw(), onComplete: hit });
  };

  useEffect(() => {
    const c = new Certificate(sheet.current!, deed);
    cert.current = c;
    c.signs = { ...start };
    const come = reduced() ? [] : fresh.filter((w) => start[w]);
    for (const w of come) c.upto[w] = 0;
    const both = bothOn(start);
    c.seal = both && !come.length ? 1 : 0;
    let dead = false;
    let io: IntersectionObserver | null = null;
    void c.load().then(() => {
      if (dead) return;
      setReady(true);
      if (!come.length) return;
      // what came with the link is written again, the way it was written there, as soon as somebody looks at it
      io = new IntersectionObserver(
        (es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          come.forEach((w, k) => {
            gsap.to(c.upto, { [w]: 1, duration: 1.7, delay: 1 + k * 1.9, ease: "sine.inOut", onStart: () => sfx.pen(), onUpdate: () => c.draw() });
          });
          if (both) drop(c, 1.1 + come.length * 1.9);
        },
        { threshold: 0.4 }
      );
      io.observe(sheet.current!);
    });
    return () => {
      dead = true;
      io?.disconnect();
      cancelAnimationFrame(raf.current);
      gsap.killTweensOf([c, c.upto]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* the pad and the paper show the same line at the same moment */
  const draw = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const { signs: s, turn: w, view: v } = live.current;
      const p = pad.current;
      const g = p?.getContext("2d");
      if (p && g) {
        const k = Math.min(3, window.devicePixelRatio || 1);
        const [W, H] = [Math.round(p.clientWidth * k), Math.round(p.clientHeight * k)];
        if (p.width !== W || p.height !== H) [p.width, p.height] = [W, H];
        g.clearRect(0, 0, W, H);
        if (typed.current) handName(g, deed[w], 0, 0, W, getComputedStyle(document.documentElement).getPropertyValue("--f-hand") || "cursive", PEN[w]);
        else drawInk(g, ink.current, 0, 0, W, PEN[w]);
      }
      const c = cert.current;
      if (!c || v !== "pad") return;
      c.signs = { ...s };
      if (typed.current || ink.current.length) c.signs[w] = { ink: ink.current, typed: typed.current || undefined, at: 0 };
      c.upto[w] = 1;
      c.draw();
    });
  };
  useEffect(() => {
    const p = pad.current;
    if (!p) return;
    const ro = new ResizeObserver(draw);
    ro.observe(p);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const spot = (e: { clientX: number; clientY: number }) => {
    const r = pad.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1 / PAD, Math.max(0, (e.clientY - r.top) / r.width))] as const;
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button > 0 || at.current.on) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (typed.current) {
      typed.current = false;
      ink.current = [];
    }
    const [x, y] = spot(e);
    at.current = { on: true, x, y, t: e.timeStamp, w: 0.0105 };
    ink.current = [...ink.current, [x, y, 0.0105]];
    if (has === "nothing") setHas("some");
    draw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = at.current;
    if (!a.on) return;
    const s = ink.current[ink.current.length - 1];
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const q of all.length ? all : [e.nativeEvent]) {
      const [x, y] = spot(q);
      const d = Math.hypot(x - a.x, y - a.y);
      if (d < 0.006 || s.length > 3000) continue;
      // a quick hand draws a thin line, a slow one a thick line, like a real pen
      const v = d / Math.max(4, q.timeStamp - a.t);
      a.w += (Math.min(0.0135, Math.max(0.0048, 0.0145 - v * 4.2)) - a.w) * 0.35;
      s.push(+x.toFixed(4), +y.toFixed(4), +a.w.toFixed(5));
      [a.x, a.y, a.t] = [x, y, q.timeStamp];
    }
    draw();
  };
  const up = () => {
    if (!at.current.on) return;
    at.current.on = false;
    setHas(inkLength(ink.current) > 0.3 ? "enough" : "some");
  };
  const empty = () => {
    ink.current = [];
    typed.current = false;
    setHas("nothing");
  };
  const clear = () => {
    sfx.tap();
    empty();
    draw();
  };
  const type = () => {
    sfx.tap();
    ink.current = [];
    typed.current = true;
    setHas("enough");
    draw();
  };
  const choose = (w: Who) => {
    if (w === turn) return;
    sfx.tap();
    empty();
    setTurn(w);
    live.current.turn = w;
    draw();
  };

  const finish = async () => {
    const c = cert.current;
    if (!c || has !== "enough" || view !== "pad") return;
    const now: Signs = { ...signs, [turn]: { ink: ink.current, typed: typed.current || undefined, at: Date.now() } };
    const day = dayOf(signs, 0);
    onSign(now, turn);
    setSigns(now);
    live.current = { signs: now, turn, view: "send" };
    c.signs = now;
    c.upto = { a: 1, b: 1 };
    setSay("");
    if (bothOn(now)) {
      // the other name was not written on this phone, so the other phone has to hear about it
      setBack(me === turn);
      setView("done");
      // the paper carries the day of the last signature
      if (new Date(day).toDateString() !== new Date().toDateString()) await c.load();
      else c.draw();
      drop(c, 0.55);
    } else {
      setView("send");
      sfx.success();
      buzz(14);
      c.draw();
    }
    empty();
  };
  /* one that went wrong, or stands under the wrong name, is written again. The old one is kept until there is a new one */
  const redo = () => {
    const c = cert.current;
    if (!c) return;
    sfx.tap();
    const left: Signs = { ...signs, [mine]: undefined };
    setSigns(left);
    setTurn(mine);
    setBack(false);
    setSay("");
    setView("pad");
    live.current = { signs: left, turn: mine, view: "pad" };
    gsap.killTweensOf([c, c.upto]);
    c.signs = { ...left };
    c.upto = { a: 1, b: 1 };
    c.seal = 0;
    c.draw();
  };

  const name = "certificate-of-forever.jpg";
  const keep = async () => {
    const b = await cert.current?.blob();
    if (!b) return setSay("Couldn’t save it, sorry");
    download(b, name);
    setSay("Saved ♥");
  };
  const picture = async () => {
    const b = await cert.current?.blob();
    if (b && (await sendPicture(b, name)) === "saved") setSay("Saved ♥");
  };
  // whoever holds this phone sends it to the other one
  const mine: Who = missing ? other(missing) : (me ?? turn);
  const to = deed[missing ?? other(mine)];
  const url = link(signs);
  // a paper with a long text or a photo in its link is too much for a camera
  const codes = !!url && url.length < CODE_MOST;
  // while the code is up there is nothing else on the card, so it is big enough for a camera on every phone
  const shown = code && codes;
  const send = async () => {
    if (!url) return;
    sfx.tap();
    const r = await shareLink(note(deed[mine], bothOn(signs)), url);
    setSay(r === "shared" ? "On its way ♥" : r === "copied" ? `Copied. Paste it in your chat with ${to} ♥` : "");
  };
  const copy = async () => {
    if (!url) return;
    sfx.tap();
    setSay((await copyText(url)) ? "Link copied ♥" : codes ? "Couldn’t copy it. Use the code instead" : "Couldn’t copy it here");
  };

  // both of them are here, with one phone
  const here = () => {
    if (!missing) return;
    sfx.tap();
    setTurn(missing);
    live.current.turn = missing;
    setSay("");
    setView("pad");
  };

  const signed = signs.a && signs.b ? "both" : signs.a ? deed.a : signs.b ? deed.b : "nobody yet";
  return (
    <div className="pp">
      <div className={`pp-in is-${view}`}>
        <div className={`pp-sheet ${ready ? "in" : ""}`}>
          <canvas ref={sheet} role="img" aria-label={`${deed.top} ${deed.title}: ${deed.b} and ${deed.a}, signed by ${signed}`} />
        </div>

        {view === "pad" && (
          <div className="pp-card" key="pad">
            {missing ? (
              <>
                <h2>
                  {deed[other(missing)]} signed. Your turn, {deed[missing]}.
                </h2>
                <p>Write your name next to it, and it’s official.</p>
              </>
            ) : (
              <>
                <h2>{ask}</h2>
                <p>
                  Forever needs both of you. Sign it here, then {deed[other(turn)]} signs it on their own phone.
                </p>
                <div className="pp-who" role="radiogroup" aria-label="Who is signing?">
                  {(["b", "a"] as const).map((w) => (
                    <button key={w} role="radio" aria-checked={turn === w} className={turn === w ? "on" : ""} onClick={() => choose(w)}>
                      I’m {deed[w]}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="pp-pad" style={{ "--on": `${ON * 100}%`, aspectRatio: PAD } as React.CSSProperties}>
              <canvas ref={pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place for ${deed[turn]} to sign`} />
              {has === "nothing" && <span aria-hidden>sign here with your {mouse ? "mouse" : "finger"}</span>}
            </div>
            <div className="pp-acts">
              {has === "nothing" ? (
                <button className="btn soft" onClick={type}>
                  Type it for me
                </button>
              ) : (
                <button className="btn soft" onClick={clear}>
                  Start over
                </button>
              )}
              <button className="btn" disabled={has !== "enough" || !ready} onClick={() => void finish()}>
                {missing ? "Make it official" : "Sign it"}
              </button>
            </div>
          </div>
        )}

        {view === "send" && missing && (
          <div className="pp-card" key="send">
            <h2>Now it needs {to}.</h2>
            <p role="status">
              {say || (url ? `Send them the paper. It opens on their phone with ${deed[mine]} already on it, they sign, and it comes back to you.` : `Put the site online first, then you can send it to ${to} with a link. For now you can both sign it here.`)}
            </p>
            {shown ? (
              <>
                <Code text={url} label={`A code that opens the paper on ${to}’s phone`} />
                <button className="btn soft block" onClick={() => (sfx.tap(), setCode(false))}>
                  Hide the code
                </button>
              </>
            ) : (
              <>
                {url && (
                  <>
                    <button className="btn block" onClick={() => void send()}>
                      <G n="share" /> Send it to {to}
                    </button>
                    <div className="pp-acts">
                      <button className="btn soft" onClick={() => void copy()}>
                        <G n="link" /> Copy link
                      </button>
                      {codes && (
                        <button className="btn soft" onClick={() => (sfx.tap(), setCode(true))}>
                          <G n="code" /> Show a code
                        </button>
                      )}
                    </div>
                  </>
                )}
                {!url && (
                  <button className="btn block" onClick={here}>
                    {to} signs here
                  </button>
                )}
                <div className="pp-also">
                  {url && (
                    <button className="pp-text" onClick={here}>
                      Let {to} sign here
                    </button>
                  )}
                  <button className="pp-text" onClick={redo}>
                    Sign again
                  </button>
                </div>
                {children}
              </>
            )}
          </div>
        )}

        {view === "done" && (
          <div className="pp-card done" key="done">
            <h2>It’s official.</h2>
            <p role="status">{say || (back ? `Send it back, so ${to} has both names on it too.` : where)}</p>
            {back && shown ? (
              <>
                <Code text={url} label={`A code that opens the finished paper on ${to}’s phone`} />
                <button className="btn soft block" onClick={() => (sfx.tap(), setCode(false))}>
                  Hide the code
                </button>
              </>
            ) : (
              <>
                {back && url && (
                  <button className="btn block" onClick={() => void send()}>
                    <G n="share" /> Send it back to {to}
                  </button>
                )}
                <div className="pp-acts">
                  <button className={`btn ${back && url ? "soft" : ""}`} onClick={() => void keep()}>
                    <G n="download" /> Save it
                  </button>
                  {back && codes ? (
                    <button className="btn soft" onClick={() => (sfx.tap(), setCode(true))}>
                      <G n="code" /> Show a code
                    </button>
                  ) : (
                    canSendPictures() && (
                      <button className="btn soft" onClick={() => void picture()}>
                        <G n="send" /> Send it
                      </button>
                    )
                  )}
                </div>
                {back && (
                  <div className="pp-also">
                    <button className="pp-text" onClick={redo}>
                      Sign again
                    </button>
                  </div>
                )}
                {children}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
