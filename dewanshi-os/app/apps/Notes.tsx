"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { bucket, letter, littleNotes, reasons, thumb, us } from "../content";
import { load, save } from "../lib/store";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { useLocal } from "./ui";

type NoteId = "letter" | "reasons" | "bucket" | "little" | "count";
const NOTES: { id: NoteId; title: string; preview: string; pinned?: boolean }[] = [
  { id: "letter", title: "A letter for you", preview: letter.body[0], pinned: true },
  { id: "reasons", title: "Reasons I love you", preview: reasons.map((r) => r.text).join(" · ") },
  { id: "bucket", title: "Our bucket list", preview: bucket.slice(0, 3).join(" · ") },
  { id: "little", title: "Little notes", preview: littleNotes[0] },
  { id: "count", title: "22,000", preview: "how many times? not enough." },
];
const isNote = (v: unknown): v is NoteId => NOTES.some((n) => n.id === v);

export default function Notes({ params, nonce }: AppProps) {
  const os = useOS();
  const wide = os.mode === "desktop";
  const [sel, setSel] = useState<NoteId | null>(wide ? "letter" : null);
  const [done] = useLocal<number[]>("dos-bucket", []);

  useEffect(() => {
    if (isNote(params?.note)) setSel(params.note);
  }, [nonce, params?.note]);

  const list = (
    <ul className="nt-list" role="list">
      {NOTES.map((n) => (
        <li key={n.id}>
          <button
            className={`nt-item ${sel === n.id ? "on" : ""}`}
            onClick={() => {
              sfx.tap();
              setSel(n.id);
            }}
            aria-current={sel === n.id}
          >
            <b>
              {n.pinned && <G n="pin" />}
              {n.title}
            </b>
            <span>
              <em>{n.id === "bucket" ? `${done.length}/${bucket.length}` : "Today"}</em> {n.preview}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );

  if (wide)
    return (
      <div className="app nt-app wide">
        <aside className="nt-side">
          <h1 className="nt-side-title">Notes</h1>
          <p className="nt-side-sub">from {us.from}, for you</p>
          {list}
        </aside>
        <main className="nt-main">{sel && <Note id={sel} key={sel} />}</main>
      </div>
    );

  return (
    <div className="app nt-app">
      {sel ? (
        <>
          <header className="app-head small">
            <button className="back" onClick={() => setSel(null)} aria-label="Back to Notes">
              <G n="back" />
              <span>Notes</span>
            </button>
          </header>
          <div className="app-body nt-main">
            <Note id={sel} key={sel} />
          </div>
        </>
      ) : (
        <>
          <header className="app-head">
            <div className="head-txt">
              <h1 className="app-title">Notes</h1>
              <p className="app-sub">
                {NOTES.length} notes from {us.from}
              </p>
            </div>
          </header>
          <div className="app-body">{list}</div>
        </>
      )}
    </div>
  );
}

function Note({ id }: { id: NoteId }) {
  if (id === "letter") return <Letter />;
  if (id === "reasons") return <Reasons />;
  if (id === "bucket") return <Bucket />;
  if (id === "little") return <Little />;
  return <Count />;
}

function Stamp({ title }: { title: string }) {
  return (
    <div className="nt-meta">
      <h2>{title}</h2>
      <small>
        written by {us.from} · for {us.her} only
      </small>
    </div>
  );
}

/* the letter writes itself the first time she opens it */
function Letter() {
  const os = useOS();
  const [seen] = useState(() => load<boolean>("dos-letter-read", false));
  useEffect(() => save("dos-letter-read", true), []);
  const lines = [letter.greeting, ...letter.body];
  return (
    <article className={`nt-letter ${seen ? "seen" : "fresh"}`}>
      <div className="nt-pola" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(letter.photo)} alt="" />
      </div>
      {lines.map((l, k) => (
        <p key={k} className={k === 0 ? "nt-hi hand" : "nt-p"} style={{ "--k": k } as React.CSSProperties}>
          {l}
        </p>
      ))}
      <p className="nt-sign hand" style={{ "--k": lines.length } as React.CSSProperties}>
        {letter.signoff}
        <br />
        <span>{us.from}</span>
      </p>
      <div className="nt-actions" style={{ "--k": lines.length + 1 } as React.CSSProperties}>
        <button className="btn tint" onClick={(e) => os.open("messages", { draft: "I read your letter 🥹 " }, e.currentTarget)}>
          <G n="send" /> Reply to {us.from}
        </button>
      </div>
    </article>
  );
}

function Reasons() {
  const os = useOS();
  return (
    <article className="nt-reasons">
      <Stamp title="Reasons I love you" />
      <ol>
        {reasons.map((r, k) => (
          <li key={r.text} style={{ "--k": k } as React.CSSProperties}>
            <span className="nt-n">{k + 1}</span>
            <span className="nt-r">{r.text}</span>
            <button className="nt-thumb" onClick={(e) => os.open("photos", { photo: r.id }, e.currentTarget)} aria-label="See the photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(r.id)} alt="" />
            </button>
          </li>
        ))}
      </ol>
      <p className="nt-foot hand">…and about 21,992 more. I&apos;ll tell you the rest in person.</p>
    </article>
  );
}

function Bucket() {
  const [done, setDone] = useLocal<number[]>("dos-bucket", []);
  const flip = (k: number, el: HTMLElement) => {
    const on = !done.includes(k);
    setDone(on ? [...done, k] : done.filter((x) => x !== k));
    if (on) {
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { n: 12, size: [9, 16], speed: [120, 280] });
      sfx.pop();
    }
  };
  return (
    <article className="nt-bucket">
      <Stamp title="Our bucket list" />
      <ul role="list">
        {bucket.map((b, k) => {
          const on = done.includes(k);
          return (
            <li key={b}>
              <button className={`nt-check ${on ? "on" : ""}`} role="checkbox" aria-checked={on} onClick={(e) => flip(k, e.currentTarget)}>
                <span className="nt-box" aria-hidden>
                  <G n="check" />
                </span>
                <span>{b}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="nt-foot hand">
        {done.length === bucket.length ? "all done?! okay, writing a new list tonight ♥" : `${done.length} of ${bucket.length} done. the rest, together.`}
      </p>
    </article>
  );
}

function Little() {
  return (
    <article>
      <Stamp title="Little notes" />
      <div className="nt-stickies">
        {littleNotes.map((n, k) => (
          <p key={n} className={`nt-sticky hand s${k % 4}`} style={{ "--k": k } as React.CSSProperties}>
            {n}
          </p>
        ))}
      </div>
    </article>
  );
}

function Count() {
  const os = useOS();
  const [extra, setExtra] = useState(() => load<number>("dos-count-extra", 0));
  const tick = useRef(0);
  useEffect(() => {
    tick.current = window.setInterval(() => setExtra(load<number>("dos-count-extra", 0)), 2000);
    return () => clearInterval(tick.current);
  }, []);
  return (
    <article className="nt-count">
      <Stamp title="22,000" />
      <p className="nt-big">{(us.total + extra).toLocaleString("en-US")}</p>
      <p className="nt-p">
        That&apos;s how many times I&apos;ve written &ldquo;I love you&rdquo;, in {us.languages} languages. It still wasn&apos;t enough, so I made you a whole phone.
      </p>
      <p className="nt-p">The number keeps going up while this phone is on. So does the feeling.</p>
      <button className="btn tint" onClick={(e) => os.open("translate", undefined, e.currentTarget)}>
        Hear it in {us.languages} languages
      </button>
    </article>
  );
}
