"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { CHANGED, listShots } from "../lib/boothdb";
import { captions, facePos, full, ratio, story as S, thumb } from "../content";
import { useEsc } from "./ui";
import { CUT, END, Film, type SceneId } from "./story/film";

/* Our Story: a film in ten scenes that she plays by scrolling. Without motion (or without a
   graphics chip) it becomes a storyboard: the same scenes, one under the other. */
export default function Story({ id, visible }: AppProps) {
  const [kind, setKind] = useState<"film" | "board" | null>(null);
  useEffect(() => setKind(reduced() ? "board" : "film"), []);
  return (
    <div className="app st" data-tone="light">
      {kind === "film" && <Screen visible={visible} fail={() => setKind("board")} />}
      {kind === "board" && <Board />}
      <Close id={id} />
    </div>
  );
}

function Close({ id }: { id: AppProps["id"] }) {
  const os = useOS();
  if (os.mode !== "desktop") return null;
  return (
    <button className="st-x" data-ctl onClick={() => os.close(id)} aria-label="Close Our Story">
      <G n="close" />
    </button>
  );
}

/** the first line of a scene, typed like a screenplay */
function Head({ slug, act, led }: { slug: string; act: string; led?: boolean }) {
  return (
    <header className="fs-head">
      <h2 className="fs-slug" aria-label={slug}>
        {[...slug].map((c, i) => (
          <i key={i} aria-hidden>
            {c}
          </i>
        ))}
      </h2>
      <p className={`fs-act ${led ? "led" : ""}`}>{act}</p>
    </header>
  );
}

/** handwriting under a photo, one word at a time */
function Note({ t, className = "" }: { t: string; className?: string }) {
  return (
    <p className={`fs-note hand ${className}`}>
      {t.split(" ").map((w, i) => (
        <span key={i}>{w} </span>
      ))}
    </p>
  );
}

function Screen({ visible, fail }: { visible: boolean; fail: () => void }) {
  const os = useOS();
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const film = useRef<Film | null>(null);
  const [auto, setAuto] = useState(false);
  const [scene, setScene] = useState<SceneId>("title");
  const [menu, setMenu] = useState(false);
  const [cut, setCut] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [ready, setReady] = useState(false);
  const drag = useRef(false);
  const failed = useRef(fail);

  useEffect(() => {
    const root = scroller.current!;
    const f = new Film({
      stage: stage.current!,
      scroller: root,
      onScene: setScene,
      onAuto: setAuto,
      onTime: (t) => {
        const k = Math.min(1, Math.max(0, t / END));
        bar.current?.style.setProperty("--p", String(k));
        if (range.current && !drag.current) range.current.value = String(Math.round(k * 1000));
      },
    });
    if (!f.reel.ok) {
      f.destroy();
      failed.current();
      return;
    }
    film.current = f;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __story?: Film }).__story = f;
    let on = true;
    void f.ready().then(() => {
      if (!on) return;
      setReady(true);
      f.open();
      f.start();
    });
    if (os.mode === "desktop") root.focus({ preventScroll: true });
    return () => {
      on = false;
      f.destroy();
      film.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // nothing is drawn while nobody can see it
  useEffect(() => {
    const set = () => {
      const f = film.current;
      if (!f || !ready) return;
      if (visible && !document.hidden) f.start();
      else {
        f.play(false);
        f.stop();
      }
    };
    set();
    document.addEventListener("visibilitychange", set);
    return () => document.removeEventListener("visibilitychange", set);
  }, [visible, ready]);

  // while it plays by itself the buttons step aside; any touch brings them back
  useEffect(() => {
    if (!auto) return setQuiet(false);
    let t = window.setTimeout(() => setQuiet(true), 2200);
    const wake = () => {
      setQuiet(false);
      clearTimeout(t);
      t = window.setTimeout(() => setQuiet(true), 2200);
    };
    const el = stage.current!;
    el.addEventListener("pointermove", wake);
    el.addEventListener("pointerdown", wake);
    el.addEventListener("focusin", wake);
    return () => {
      clearTimeout(t);
      el.removeEventListener("pointermove", wake);
      el.removeEventListener("pointerdown", wake);
      el.removeEventListener("focusin", wake);
    };
  }, [auto]);

  useEsc(menu, () => setMenu(false));

  // a cut is a short moment of black, like in a real film
  const go = useCallback((f: (x: Film) => void) => {
    setMenu(false);
    setCut(true);
    window.setTimeout(() => {
      if (film.current) f(film.current);
      window.setTimeout(() => setCut(false), 260);
    }, 240);
  }, []);

  const toggle = () => {
    sfx.tap();
    film.current?.play(!film.current.auto);
  };
  const begun = scene !== "title" || auto;

  return (
    <>
      <div className={`st-scroll ${ready ? "in" : ""}`} ref={scroller} tabIndex={0} role="group" aria-label="Our Story. Scroll to play the film">
        <div style={{ height: `${(END + 1) * 100}%` }}>
          <div className="st-stage" ref={stage} style={{ height: `${100 / (END + 1)}%` }}>
            <Scenes play={toggle} again={() => go((f) => (f.jump(0), f.open()))} />
            <div className={`st-ctl ${begun ? "on" : ""} ${quiet ? "quiet" : ""}`} data-ctl inert={!begun}>
              <button onClick={toggle} aria-label={auto ? "Pause the film" : "Play the film by itself"}>
                <G n={auto ? "pause" : "play"} />
              </button>
              <div className="st-bar" ref={bar}>
                <span className="st-line" aria-hidden>
                  <i />
                  {S.scenes.map((s) => (
                    <b key={s.id} style={{ left: `${(CUT[s.id as SceneId][0] / END) * 100}%` }} />
                  ))}
                </span>
                <input
                  ref={range}
                  type="range"
                  min={0}
                  max={1000}
                  defaultValue={0}
                  aria-label="Where in the film"
                  aria-valuetext={S.scenes.find((s) => s.id === scene)?.name ?? "Opening"}
                  onPointerDown={() => {
                    drag.current = true;
                    film.current?.play(false);
                  }}
                  onPointerUp={() => (drag.current = false)}
                  onPointerCancel={() => (drag.current = false)}
                  onChange={(e) => {
                    const el = scroller.current!;
                    film.current?.play(false);
                    el.scrollTop = (Number(e.target.value) / 1000) * END * el.clientHeight;
                  }}
                />
              </div>
              <button
                onClick={() => {
                  sfx.tap();
                  film.current?.play(false);
                  setMenu(true);
                }}
                aria-label="Scenes"
                aria-expanded={menu}
              >
                <G n="film" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className={`st-cut ${cut || !ready ? "on" : ""}`} aria-hidden />
      {menu && (
        <div className="st-menu" role="dialog" aria-label="Scenes" onClick={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div className="st-pick">
            <header>
              <h2>Scenes</h2>
              <button onClick={() => setMenu(false)} aria-label="Close scenes" autoFocus>
                <G n="close" />
              </button>
            </header>
            <ol>
              {S.scenes.map((s) => (
                <li key={s.id}>
                  <button className={scene === s.id ? "on" : ""} aria-current={scene === s.id || undefined} onClick={() => (sfx.tap(), go((f) => f.jumpTo(s.id as SceneId)))}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(s.pic)} alt="" style={{ objectPosition: facePos(s.pic, 1.4) }} />
                    <span>{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

const STRIKES = ["M2 9C40 3 96 14 198 7", "M3 6c52 7 120-4 194 4", "M1 10C60 2 130 12 199 5", "M4 7c60-5 124 8 193 1"];

function Scenes({ play, again }: { play: () => void; again: () => void }) {
  return (
    <>
      <section className="fs fs-title" data-scene="title" aria-label="Our Story">
        <p className="fs-by">{S.by}</p>
        <h1 className="fs-h1" aria-label="Our Story">
          <span className="ln" aria-hidden>
            <i>O</i>
            <i>u</i>
            <i>r</i>
          </span>
          <span className="ln" aria-hidden>
            <i>S</i>
            <i>t</i>
            <b className="fs-o" />
            <i>r</i>
            <i>y</i>
          </span>
        </h1>
        <p className="fs-star">{S.starring}</p>
        <div className="fs-start" data-ctl>
          <button onClick={play}>
            <G n="play" />
            {S.auto}
          </button>
          <span>
            {S.hint}
            <svg viewBox="0 0 12 18" aria-hidden>
              <path d="M6 1v14M1.500 10.500L6 15.500l4.500-5" />
            </svg>
          </span>
        </div>
      </section>

      <section className="fs" data-scene="shoulder" aria-label={S.shoulder.note}>
        <Head {...S.shoulder} />
        <Note t={S.shoulder.note} />
      </section>

      <section className="fs wide fs-sofa" data-scene="sofa" aria-label={S.sofa.note}>
        <Head {...S.sofa} />
        <ul className="fs-list">
          {S.sofa.list.map((l, i) => (
            <li key={l}>
              {l}
              <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden>
                <path d={STRIKES[i % 4]} />
              </svg>
            </li>
          ))}
        </ul>
        <Note t={S.sofa.note} />
      </section>

      <section className="fs wide fs-drive" data-scene="drive" aria-label={S.drive.note}>
        <Head {...S.drive} />
        <div className="fs-charm" aria-hidden>
          <svg viewBox="0 0 40 84">
            <path className="str" d="M20 0v50" />
            <path className="hrt" d="M20 78S7 69.500 7 60.500A7 7 0 0 1 20 57a7 7 0 0 1 13 3.500C33 69.500 20 78 20 78z" />
            <path className="str" d="M20 78v6" />
          </svg>
        </div>
        <div className="fs-dash">
          <span className="fs-vent" aria-hidden />
          <div className="fs-radio">
            <span className="eq on" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <b>Jiya Dhadak Dhadak</b>
          </div>
          <p className="fs-sticky hand">{S.drive.note}</p>
          <span className="fs-vent" aria-hidden />
        </div>
      </section>

      <section className="fs fs-garba" data-scene="garba" aria-label="Garba night">
        <Head {...S.garba} />
        {S.garba.notes.map((n) => (
          <Note key={n} t={n} />
        ))}
      </section>

      <section className="fs fs-lives" data-scene="lives" aria-label={S.lives.last}>
        <Head {...S.lives} />
        {S.lives.notes.map((n) => (
          <Note key={n} t={n} />
        ))}
        <p className="fs-note fs-last">{S.lives.last}</p>
      </section>

      <section className="fs fs-selfies" data-scene="selfies" aria-label={S.selfies.last}>
        <Head {...S.selfies} />
        <div className="fs-finder" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>
        {S.selfies.notes.map((n) => (
          <p key={n} className="fs-note hand">
            {n}
          </p>
        ))}
        <p className="fs-sheet">{S.selfies.last}</p>
      </section>

      <section className="fs fs-flip" data-scene="flip" aria-label={S.flip.note}>
        <div className="fs-over">
          <Head {...S.flip} />
          <Note t={S.flip.note} />
        </div>
      </section>

      <section className="fs wide fs-night" data-scene="night" aria-label={S.night.notes[0]}>
        <Head slug={S.night.slug} act={S.night.act} led />
        {S.night.notes.map((n) => (
          <Note key={n} t={n} />
        ))}
      </section>

      <section className="fs fs-letter" data-scene="letter" aria-label="A handwritten note to her, with photos of the two of them">
        <Head slug={S.letter.slug} act={S.letter.act} />
        <Note t={S.letter.note} />
      </section>

      <section className="fs fs-credits" data-scene="credits" aria-label="Credits">
        <div className="fs-roll">
          <p className="fs-end">Our Story</p>
          <dl>
            {S.credits.map((c) => (
              <div key={c.k}>
                <dt>{c.k}</dt>
                <dd>{c.v}</dd>
              </div>
            ))}
          </dl>
          <p className="fs-harm">{S.harmed}</p>
        </div>
        <Next again={again} />
      </section>
    </>
  );
}

/** the last frame is empty, until they take the next one in the booth */
function Next({ again }: { again: () => void }) {
  const os = useOS();
  const [pic, setPic] = useState<{ url: string; tall: boolean } | null>(null);
  useEffect(() => {
    let url = "";
    let on = true;
    const read = async () => {
      const all = await listShots();
      const s = all.filter((x) => x.kind === "polaroid").sort((a, b) => b.created - a.created)[0];
      if (!on) return;
      if (url) URL.revokeObjectURL(url);
      url = s ? URL.createObjectURL(s.blob) : "";
      setPic(s ? { url, tall: true } : null);
    };
    void read();
    window.addEventListener(CHANGED, read);
    return () => {
      on = false;
      window.removeEventListener(CHANGED, read);
      if (url) URL.revokeObjectURL(url);
    };
  }, []);
  const N = S.next;
  // on a computer the film fills the screen, so it steps aside for the camera window
  const take = (from: Element) => {
    sfx.tap();
    const wide = os.mode === "desktop";
    if (wide) os.close("story");
    os.open("camera", undefined, wide ? undefined : from);
  };
  return (
    <div className="fs-next" data-ctl>
      <h2>{N.title}</h2>
      {pic ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="fs-new" src={pic.url} alt={N.newest} />
      ) : (
        <button className="fs-empty" onClick={(e) => take(e.currentTarget)} aria-label={`${N.empty}. ${N.take}`}>
          <span>
            <G n="plus" />
          </span>
          <em className="hand">{N.empty}</em>
        </button>
      )}
      <div className="fs-do">
        <button className="main" onClick={(e) => take(e.currentTarget)}>
          {N.take}
        </button>
        <button onClick={again}>{N.again}</button>
      </div>
    </div>
  );
}

/* ── the storyboard ── */

function Board() {
  const rows: { slug: string; act: string; pics: string[]; note: string }[] = [
    { ...S.shoulder, pics: ["014"] },
    { slug: S.sofa.slug, act: `${S.sofa.act} ${S.sofa.list.join(", ")}. None of it, in the end.`, pics: ["049"], note: S.sofa.note },
    { slug: S.drive.slug, act: S.drive.act, pics: ["044"], note: S.drive.note },
    { slug: S.garba.slug, act: S.garba.act, pics: S.garba.pics, note: S.garba.notes[1] },
    { slug: S.lives.slug, act: S.lives.act, pics: S.lives.pics, note: S.lives.last },
    { slug: S.selfies.slug, act: S.selfies.act, pics: S.selfies.pics, note: S.selfies.last },
    { ...S.flip, pics: ["046"] },
    { slug: S.night.slug, act: S.night.act, pics: ["038", "039"], note: S.night.notes[0] },
    { slug: S.letter.slug, act: S.letter.act, pics: ["055"], note: S.letter.note },
  ];
  return (
    <div className="st-board">
      <header>
        <p>{S.by}</p>
        <h1>Our Story</h1>
        <p>{S.starring}</p>
      </header>
      {rows.map((r) => (
        <figure key={r.slug}>
          <figcaption>
            <h2 className="fs-slug">{r.slug}</h2>
            <p className="fs-act">{r.act}</p>
          </figcaption>
          <div className="sb-row">
            {r.pics.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p} src={full(p)} alt={captions[p] ?? S.lives.notes[2]} loading="lazy" style={r.pics.length > 1 ? { aspectRatio: 0.7, objectFit: "cover", objectPosition: facePos(p, 0.7) } : { aspectRatio: ratio(p) }} />
            ))}
          </div>
          <p className="fs-note hand">{r.note}</p>
        </figure>
      ))}
      <dl className="fs-roll still">
        {S.credits.map((c) => (
          <div key={c.k}>
            <dt>{c.k}</dt>
            <dd>{c.v}</dd>
          </div>
        ))}
      </dl>
      <p className="fs-harm">{S.harmed}</p>
      <Next again={() => document.querySelector(".st-board")?.scrollTo({ top: 0 })} />
    </div>
  );
}
