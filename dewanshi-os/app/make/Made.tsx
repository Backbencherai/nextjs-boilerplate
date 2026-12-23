"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { calm, reduced, setCalm } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import type { Signs, Who } from "../lib/ink";
import { createMusicBox, type MusicBox } from "../lib/musicbox";
import { keepTitle } from "../lib/title";
import { arrive, bothOn, toneOfDeed, type Deed } from "../lib/paper";
import Paper from "../paper/Paper";
import { G } from "../os/icons";
import { callName, keepSeen, picUrl, seen, siteLink, type Look, type Site } from "./made";
import { COLOR, INFO, dress } from "./looks";
import { Ask, Hearts, Letter, Lines, Movie, Stars, Tape, type HeroProps, type Phase } from "./heroes";
import { Air, Days, Portrait, Question, Whys, useSections } from "./parts";

/* ──────────────────────────────────────────────────────────────
   One made site, the way the person it is for sees it: it opens with a
   tap, then it is one page to scroll through, down to the paper.
   ────────────────────────────────────────────────────────────── */

const HERO: Record<Look, React.ComponentType<HeroProps>> = { hearts: Hearts, letter: Letter, stars: Stars, ask: Ask, movie: Movie, tape: Tape };
/** the same little tune, a different instrument and mood each time */
const TUNE: Record<Look, { shift: number; bpm: number }> = { hearts: { shift: 0, bpm: 66 }, letter: { shift: 2, bpm: 72 }, stars: { shift: -3, bpm: 54 }, ask: { shift: 5, bpm: 88 }, movie: { shift: -5, bpm: 60 }, tape: { shift: 3, bpm: 82 } };

const NONE: Signs = {};
type Props = {
  site: Site;
  /** what came in the link, and the link without signatures */
  code?: string;
  signs?: Signs;
  /** how it looks while it is being made: "small" is the little phone beside the words, "full" plays with music */
  preview?: "small" | "full";
  /** on a card in the gallery nothing floats */
  still?: boolean;
  /** the part somebody is writing right now: the small one shows it */
  part?: Part;
  onMake?: () => void;
};
export type Part = "gate" | "hero" | "text" | "pic" | "why" | "days" | "ask" | "paper";

export default function Made({ site, code = "", signs: came = NONE, preview, still, part, onMake }: Props) {
  const small = preview === "small";
  const box = useRef<HTMLDivElement>(null);
  const had = useMemo(() => (code ? seen(code) : null), [code]);
  const now = useMemo(() => arrive(had?.signs ?? {}, came, had?.me ?? null), [came, had]);
  // the paper came back: whoever knows the rest already goes straight to it. If the one it was
  // made for has signed, that is the one who made it, also on a phone that never saw it
  const straight = now.fresh.length > 0 && (!!had || now.fresh.includes("b"));
  const [phase, setPhase] = useState<Phase>(straight || (part && part !== "gate") ? "open" : "gate");
  const [signs, setSigns] = useState<Signs>(now.signs);
  const [me, setMe] = useState<Who | null>(now.me);
  const [sound, setSound] = useState(!small);
  const tune = useRef<MusicBox | null>(null);
  const info = INFO[site.look];
  const col = COLOR[site.color];
  const Hero = HERO[site.look];

  useEffect(() => {
    if (preview) return () => tune.current?.stop(400);
    const free = keepTitle(`${callName(site)} ♥ ${site.a}`);
    document.documentElement.dataset.theme = "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", info.night ? col.night[1] : col.day[1]);
    keepSeen(code, { signs, me, at: Date.now() });
    (window as unknown as { __usSfx?: boolean }).__usSfx = true;
    return () => {
      free();
      tune.current?.stop(400);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (small) return;
    const hid = () => tune.current?.setMuted(document.hidden || !sound);
    hid();
    document.addEventListener("visibilitychange", hid);
    return () => document.removeEventListener("visibilitychange", hid);
  }, [sound, small]);
  useLayoutEffect(() => {
    if (!straight) return;
    const p = box.current?.querySelector<HTMLElement>(".md-paper");
    if (p && box.current) box.current.scrollTop = p.offsetTop;
  }, [straight]);

  // the small one goes to what is being written
  useEffect(() => {
    if (!small || !part || part === "gate") return;
    const t = window.setTimeout(() => {
      const b = box.current;
      const s = b?.querySelector<HTMLElement>(`[data-part="${part}"]`) ?? (part === "text" ? b?.querySelector<HTMLElement>(".md-hero") : null);
      if (b && s) b.scrollTo({ top: s.offsetTop, behavior: reduced() ? "auto" : "smooth" });
    }, 90);
    return () => clearTimeout(t);
  }, [small, part]);

  const tap = (less = false) => {
    if (phase !== "gate") return;
    if (!small) {
      // opening it means all of it; the small button at the bottom means less
      if (!preview && calm() && !less) setCalm(false);
      tune.current = createMusicBox(TUNE[site.look]);
      tune.current?.unlock();
      if (sound) tune.current?.start();
    }
    setPhase("show");
  };

  const deed = useMemo<Deed>(() => {
    let art: Deed["art"] = "words";
    if (site.pic && typeof Image !== "undefined") {
      art = new Image();
      art.src = picUrl(site.pic);
    }
    return {
      a: site.a,
      b: site.b,
      am: "who made this",
      bm: "who it was made for",
      top: "Certificate of",
      title: "Forever",
      says: "This is to certify that",
      text: ["belong together, from today on.", "Valid every day, in every weather,", "with no way to cancel it."],
      no: "No. 1 of 1",
      art,
      tone: toneOfDeed(col),
    };
  }, [site, col]);

  const parts = [
    { id: "hero", on: true },
    { id: "text", on: site.look !== "letter" && !!site.text },
    { id: "pic", on: !!site.pic },
    { id: "why", on: site.why.length > 0 },
    { id: "days", on: !!site.since },
    { id: "ask", on: !!site.ask },
    { id: "paper", on: site.paper },
    { id: "end", on: true },
  ].filter((p) => p.on);
  // a part can also appear while the site is being made
  const at = useSections(box, phase === "open", parts.map((p) => p.id).join());
  const go = (i: number) => {
    const s = box.current?.querySelectorAll<HTMLElement>(":scope > .md-sec")[i];
    if (s) box.current!.scrollTo({ top: s.offsetTop, behavior: reduced() ? "auto" : "smooth" });
  };

  return (
    <div className={`md md-${site.look} ${info.night ? "md-night" : "md-day"} is-${phase} ${small ? "is-pre" : ""} ${still ? "is-still" : ""}`} style={dress(col)}>
      <div className="md-bg" aria-hidden />
      <Air look={site.look} color={site.color} still={still} />
      <div className="md-scroll" ref={box} tabIndex={phase === "open" ? 0 : -1}>
        <section className="md-sec md-hero in" data-part="hero">
          <Hero site={site} phase={phase} tap={() => tap()} shown={() => setPhase("open")} quiet={small} still={still} />
          {phase === "open" && (
            <button className="md-down" onClick={() => go(1)} aria-label="Go on">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M5 9l7 7 7-7" />
              </svg>
            </button>
          )}
        </section>
        {phase !== "gate" && (
          <>
            {site.look !== "letter" && !!site.text && (
              <section className="md-sec md-text" data-part="text">
                <Lines text={site.text} />
                <p className="md-sign hand">{site.a}</p>
              </section>
            )}
            {site.pic && (
              <section className="md-sec" data-part="pic">
                <Portrait site={site} />
              </section>
            )}
            {site.why.length > 0 && (
              <section className="md-sec md-why" data-part="why">
                <Whys site={site} />
              </section>
            )}
            {site.since && (
              <section className="md-sec" data-part="days">
                <Days site={site} />
              </section>
            )}
            {site.ask && (
              <section className="md-sec md-ask" data-part="ask">
                <Question site={site} link={preview ? null : siteLink(code, signs)} quiet={small} />
              </section>
            )}
            {site.paper && (
              <section className="md-sec md-paper" data-part="paper">
                {preview ? (
                  <div className="md-paper-pre">
                    <G n="pen" />
                    <b>The Forever paper</b>
                    <p>You both sign it, each on your own phone.</p>
                  </div>
                ) : (
                  <Paper
                    deed={deed}
                    start={signs}
                    fresh={now.fresh}
                    owe={now.owe}
                    me={me}
                    link={(s) => siteLink(code, s)}
                    note={(from, both) => (both ? "it’s official. both our names are on it ♥" : `${from} signed our Certificate of Forever. your turn ♥`)}
                    ask="Make it forever"
                    where="Open this link whenever you want to see it again."
                    onSign={(s: Signs, by: Who) => {
                      // the first one to sign here holds this phone
                      const who = bothOn(s) && me ? me : by;
                      setSigns(s);
                      setMe(who);
                      keepSeen(code, { signs: s, me: who, at: Date.now() });
                    }}
                  />
                )}
              </section>
            )}
            <section className="md-sec md-end">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 20.500s-8-4.900-8-10.600A4.600 4.600 0 0 1 12 7.300a4.600 4.600 0 0 1 8 2.600c0 5.700-8 10.600-8 10.600z" />
              </svg>
              <h2>
                made by {site.a},
                <br />
                for {callName(site)}
              </h2>
              <p>Every word of it is inside the link you opened. Keep it, and it is yours.</p>
              <button className="md-btn" onClick={() => (sfx.tap(), onMake?.())} disabled={!onMake}>
                <G n="plusheart" /> Make one for your partner
              </button>
              <small>free, no account, two minutes</small>
            </section>
          </>
        )}
      </div>
      {phase === "open" && (
        <nav className="md-dots" aria-label="Parts of the page">
          {parts.map((p, i) => (
            <button key={p.id} className={at === i ? "on" : ""} aria-label={`Part ${i + 1}`} aria-current={at === i} onClick={() => go(i)} />
          ))}
        </nav>
      )}
      {!preview && phase === "gate" && calm() && (
        <button className="md-less" onClick={() => tap(true)}>
          open it with less movement
        </button>
      )}
      {!small && phase !== "gate" && (
        <button className="md-sound" onClick={() => (tune.current ? setSound((v) => !v) : ((tune.current = createMusicBox(TUNE[site.look])), tune.current?.unlock(), tune.current?.start(), setSound(true)))} aria-label={sound ? "Turn the music off" : "Turn the music on"}>
          <G n={sound ? "speaker" : "mute"} />
        </button>
      )}
    </div>
  );
}
