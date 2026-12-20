"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { sayit, us } from "../content";
import { burst } from "../lib/burst";
import { detect, norm } from "../lib/detect";
import { gsap } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import { Kicker, Tape } from "./ui";

/* Her turn. She writes it back on a note, in any language she likes: all 117
   are recognised, and so are the ways people really type them ("hu tane prem
   karu chu"). Every language she uses gets a stamp, kept on this device. */

type Said = { langs: string[]; times: number };
type Reply = { kind: "idle" } | { kind: "hit"; langs: string[]; text: string; close: boolean; msg: string } | { kind: "heart"; msg: string } | { kind: "unknown"; typed: string };

const KEY = "us-said";
const TOP = { idle: "waiting for you…", hit: "you said it in…", close: "close enough! that’s…", heart: "you sent…", unknown: "hmm…" };
const ALL = us.languages;
const fmt = (n: number) => n.toLocaleString("en-US");

function list(a: string[]) {
  try {
    return new Intl.ListFormat("en", { type: "conjunction" }).format(a);
  } catch {
    return a.join(", ");
  }
}

const MILESTONES: [number, string][] = [
  [1, "the first one. I’m keeping it forever."],
  [3, "three languages. now you’re just showing off ♡"],
  [10, "ten?! okay, you win. (you don’t. I said it 22,000 times.)"],
  [22, "22 languages: one for every thousand of mine."],
  [50, "fifty. I’m framing this."],
  [100, "a hundred languages. who even are you?! ♡"],
  [ALL, "all 117. every single one. okay, now I’m crying ♡"],
];
const AGAIN = [
  "again? I’ll never get tired of it ♡",
  "okay, that one’s my favourite now.",
  "say it one more time. for luck.",
  "I heard you the first time. I just wanted to hear it again ♡",
];

function message(fresh: string[], n: number, times: number) {
  if (!fresh.length) return AGAIN[times % AGAIN.length];
  // the biggest milestone this answer crossed (two languages at once can skip one)
  const m = [...MILESTONES].reverse().find(([k]) => n - fresh.length < k && k <= n);
  const two = fresh.length > 1 ? `that counts for ${list(fresh)}. ` : "";
  return two + (m ? m[1] : `a new one! that’s ${n} of ${ALL}.`);
}

export default function SayIt() {
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const send = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState("");
  const [said, setSaid] = useState<Said>({ langs: [], times: 0 });
  const [reply, setReply] = useState<Reply>({ kind: "idle" });
  const [seq, setSeq] = useState(0);
  const [shared, setShared] = useState<"" | "shared" | "copied">("");
  const [fresh, setFresh] = useState<string[]>([]);

  useEffect(() => {
    const s = load<Said>(KEY, { langs: [], times: 0 });
    if (Array.isArray(s?.langs) && typeof s.times === "number") setSaid(s);
    const ctx = gsap.context(() => {
      gsap.from(".si-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".si-note", { y: 80, rotation: -9, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: ".si-desk", start: "top 78%" } });
      gsap.from(".si-reply", { y: 80, rotation: 8, opacity: 0, duration: 1.1, delay: 0.12, ease: "power3.out", scrollTrigger: { trigger: ".si-desk", start: "top 78%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  // each answer lands like a reply slip, and gets postmarked
  useEffect(() => {
    if (!seq) return;
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".si-r-in > *", { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.55, ease: "power3.out" });
      gsap.fromTo(
        ".si-postmark",
        { scale: 2.4, rotation: -40, opacity: 0 },
        { scale: 1, rotation: -14, opacity: 1, duration: 0.42, delay: 0.25, ease: "power4.in", onComplete: () => buzz(18) },
      );
      gsap.fromTo(".si-chip.new", { scale: 0, rotation: -20 }, { scale: 1, rotation: 0, duration: 0.6, delay: 0.3, stagger: 0.08, ease: "back.out(2.2)" });
    }, el);
    return () => ctx.revert();
  }, [seq]);

  const say = (raw: string) => {
    const typed = raw.trim();
    if (!typed) {
      gsap.fromTo(input.current, { x: -10 }, { x: 0, duration: 0.7, ease: "elastic.out(1, 0.25)" });
      input.current?.focus();
      return;
    }
    const b = send.current?.getBoundingClientRect();
    const from = () => b && burst(b.left + b.width / 2, b.top, { n: 26, speed: [260, 620], size: [12, 26] });
    setShared("");
    const found = detect(typed);
    if (found) {
      const add = found.langs.filter((l) => !said.langs.includes(l));
      const next = { langs: [...add, ...said.langs], times: said.times + 1 };
      setSaid(next);
      save(KEY, next);
      setFresh(add);
      setReply({ kind: "hit", langs: found.langs, text: found.text, close: found.close, msg: message(add, next.langs.length, next.times) });
      from();
      if (add.length) sfx.chime();
      else sfx.pop();
    } else if (!norm(typed) && /\p{Extended_Pictographic}|♥|♡|<3/u.test(typed)) {
      // a heart on its own counts in every language
      const next = { ...said, times: said.times + 1 };
      setSaid(next);
      save(KEY, next);
      setFresh([]);
      setReply({ kind: "heart", msg: "a heart counts in every language ♡" });
      from();
      sfx.pop();
    } else {
      setFresh([]);
      setReply({ kind: "unknown", typed });
      sfx.tick();
    }
    setSeq((s) => s + 1);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    say(value);
  };

  const tell = async () => {
    const text = reply.kind === "hit" ? `I love you too, ${us.him} ♡ (in ${reply.langs[0]}: ${reply.text})` : `${value.trim() || "♥"} (I love you too, ${us.him})`;
    const r = await shareText(text);
    if (r !== "none") setShared(r);
  };

  const n = said.langs.length;
  const said1 = reply.kind === "hit" || reply.kind === "heart";

  return (
    <section className="sayit" id="sayit" ref={root}>
      <div className="si-head">
        <Kicker>chapter eight</Kicker>
        <h2 className="display">
          your <em>turn</em>
        </h2>
        <p className="si-sub">
          I said it {fmt(us.total)} times, in {ALL} languages. say it back once? any language you like: I know all {ALL}.
        </p>
      </div>

      <div className="si-desk">
        <div className="si-left">
          <form className="si-note" onSubmit={submit}>
            <Tape kind={0} />
            <p className="si-dear hand">dear {us.him},</p>
            <label className="si-line">
              <span className="sr-only">say it back, in any language</span>
              {/* two ruled lines, so a long one wraps instead of being cut off; Enter sends */}
              <textarea
                ref={input}
                className="si-input hand"
                value={value}
                rows={2}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    say(value);
                  }
                }}
                placeholder={sayit.prompt}
                maxLength={64}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="send"
              />
            </label>
            <p className="si-sign hand">
              — {us.her} <span aria-hidden>♡</span>
            </p>
            <button ref={send} className="si-send" type="submit" data-cursor="send">
              say it ♡
            </button>
          </form>
          <div className="si-try">
            <span className="hand">or try one:</span>
            {sayit.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                className="si-ex"
                onClick={() => {
                  setValue(ex);
                  say(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <div className={`si-reply is-${reply.kind}`} aria-live="polite">
          <div className="si-r-in" key={seq}>
            <div className="si-r-row">
              <p className="si-r-top hand">{TOP[reply.kind === "hit" && reply.close ? "close" : reply.kind]}</p>
              {said1 && (
                <span className="si-postmark" aria-hidden>
                  <b>said ♡</b>
                  <i>{new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</i>
                  <i className="si-pm-year">{new Date().getFullYear()}</i>
                </span>
              )}
            </div>
            {reply.kind === "idle" && (
              <>
                <p className="si-r-beat" aria-hidden>
                  ♡
                </p>
                <p className="si-r-msg">write it on the note: any language, any spelling. I’ll know.</p>
              </>
            )}
            {reply.kind === "hit" && (
              <>
                <p className="si-r-lang display">{reply.langs[0]}!</p>
                {reply.langs.length > 1 && <p className="si-r-also hand">and {list(reply.langs.slice(1))}: same words</p>}
                <p className="si-r-text">{reply.text}</p>
                <p className="si-r-msg">{reply.msg}</p>
              </>
            )}
            {reply.kind === "heart" && (
              <>
                <p className="si-r-lang display">a heart!</p>
                <p className="si-r-text">♥</p>
                <p className="si-r-msg">{reply.msg}</p>
              </>
            )}
            {reply.kind === "unknown" && (
              <>
                <p className="si-r-lang display is-small">that’s not one of my {ALL}</p>
                <p className="si-r-text is-typed">“{reply.typed}”</p>
                <p className="si-r-msg">…but I felt it ♡ try “te amo”, “saranghae” or “hu tane prem karu chu”.</p>
              </>
            )}
          </div>
          <div className="si-r-foot">
            <p className="si-score">
              <span>
                <b>{fmt(us.total)}</b> me
              </span>
              <span className="si-vs hand">vs</span>
              <span>
                <b>{fmt(said.times)}</b> you
              </span>
            </p>
            {said1 && (
              <button type="button" className="si-tell" onClick={tell}>
                {shared === "shared" ? "sent ♡" : shared === "copied" ? "copied. paste it to him ♡" : `send it to ${us.him} ↗`}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="si-stamps">
        <p className="si-count">
          said back in <b>{n}</b> of {ALL} languages
          <span className="si-bar" aria-hidden>
            <i style={{ width: `${(n / ALL) * 100}%` }} />
          </span>
        </p>
        {n ? (
          <ul className="si-chips">
            {said.langs.map((l) => (
              <li key={l} className={`si-chip hand ${fresh.includes(l) ? "new" : ""}`}>
                {l}
              </li>
            ))}
          </ul>
        ) : (
          <p className="si-none hand">every language you say it in gets a stamp here.</p>
        )}
      </div>
    </section>
  );
}
