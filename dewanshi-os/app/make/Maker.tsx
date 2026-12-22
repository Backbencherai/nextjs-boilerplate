"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { useBack, useEsc, useToast, when } from "../apps/ui";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { copyText, shareLink } from "../lib/share";
import { home } from "../lib/paper";
import { keepTitle } from "../lib/title";
import Code, { CODE_MOST } from "../paper/Code";
import Made, { type Part } from "./Made";
import Crop from "./Crop";
import { COLOR, INFO, dress } from "./looks";
import { LIMIT, LOOKS, callName, dropMine, fromMine, keepMine, mine, pack, picUrl, siteLink, tidy, type Look, type Mine, type Site } from "./made";
import { ASKS, OCCASIONS, WHYS, some } from "./words";

/* ──────────────────────────────────────────────────────────────
   Make one for your partner: pick a free template, fill in two names,
   change the words, send the link. On a phone it is one step after the
   other; where there is room, the site being made stands beside it.
   ────────────────────────────────────────────────────────────── */

type Step = "pick" | "names" | "words" | "looks" | "send";
const STEPS: { id: Exclude<Step, "pick">; name: string }[] = [
  { id: "names", name: "Names" },
  { id: "words", name: "Words" },
  { id: "looks", name: "Look" },
  { id: "send", name: "Send" },
];
const NICKS = ["my love", "sunshine", "jaan", "baby", "cutie"];

const start = (look: Look): Site => tidy({ look, color: INFO[look].color, head: OCCASIONS[0].head[0], text: OCCASIONS[0].text[0], why: some(WHYS, 4, 0.31), ask: OCCASIONS[0].ask, paper: true });
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const next = <T,>(all: readonly T[], now: T) => all[(all.indexOf(now) + 1) % all.length];

export default function Maker({ visible = true, alone }: Partial<AppProps> & { alone?: boolean }) {
  const [step, setStep] = useState<Step>("pick");
  const [site, setSite] = useState<Site>(() => start("hearts"));
  const [id, setId] = useState(0);
  const [mineNow, setMine] = useState<Mine[]>([]);
  const [part, setPart] = useState<Part>("gate");
  const [again, setAgain] = useState(0);
  const [full, setFull] = useState(false);
  const [why, setWhy] = useState("just");
  /** words somebody wrote, before a tap replaced them */
  const [lost, setLost] = useState<Pick<Site, "head" | "text" | "ask"> | null>(null);
  const wrote = useRef(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [toast, say] = useToast();
  const body = useRef<HTMLDivElement>(null);
  const pickFile = useRef<HTMLInputElement>(null);
  const named = !!site.a.trim() && !!site.b.trim();
  const at = STEPS.findIndex((s) => s.id === step);

  const set = useCallback((p: Partial<Site>, own = false) => {
    if (own) wrote.current = true;
    setSite((s) => ({ ...s, ...p }));
  }, []);

  useEffect(() => {
    setMine(mine());
    if (!alone) return;
    document.documentElement.dataset.theme = "light";
    (window as unknown as { __usSfx?: boolean }).__usSfx = true;
    return keepTitle("Make one for your partner ♥");
  }, [alone]);
  // what is being made is kept here, so nobody has to finish it in one go
  useEffect(() => {
    if (!id || !named) return;
    const t = window.setTimeout(() => {
      keepMine(id, tidy(site));
      setMine(mine());
    }, 500);
    return () => clearTimeout(t);
  }, [id, site, named]);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [step]);
  // the back button of a phone goes back one step
  useEsc(step !== "pick", () => go(at > 0 ? STEPS[at - 1].id : "pick"));
  useBack(!!alone && step !== "pick");
  useEsc(full, () => setFull(false));
  const done = () => {
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(null);
  };
  useEsc(!!photo, done);

  const choose = (look: Look) => {
    sfx.pop();
    buzz(8);
    if (!id) {
      setSite((s) => ({ ...start(look), a: s.a, b: s.b, nick: s.nick, since: s.since }));
      setId(Date.now());
      wrote.current = false;
      setWhy("just");
      setLost(null);
    } else set({ look, color: INFO[look].color });
    setPart("gate");
    setStep("names");
  };
  const open = (m: Mine, to: Step) => {
    setSite(fromMine(m));
    setId(m.id);
    wrote.current = true;
    setLost(null);
    setPart("gate");
    setStep(to);
  };
  const fresh = () => {
    setSite(start("hearts"));
    setId(0);
    setStep("pick");
  };
  const go = (to: Step) => {
    if (to !== "names" && to !== "pick" && !named) return say("First both of your names");
    sfx.tick();
    // going back to the templates keeps everything that was typed
    setStep(to);
    setPart(to === "names" || to === "send" ? "gate" : to === "words" ? "hero" : part);
  };
  const occasion = (o: (typeof OCCASIONS)[number]) => {
    sfx.tick();
    if (wrote.current) setLost({ head: site.head, text: site.text, ask: site.ask });
    wrote.current = false;
    setWhy(o.id);
    set({ head: o.head[0], text: o.text[0], ask: o.ask });
    setPart("text");
  };
  const now = OCCASIONS.find((o) => o.id === why) ?? OCCASIONS[0];
  const preview = useMemo(() => {
    // while the fields are empty the site already says something
    const s = tidy(site);
    return { ...s, a: s.a || "You", b: s.b || "your love" };
  }, [site]);

  if (step === "pick")
    return (
      <div className="app mk mk-pick">
        <div className="app-body mk-all" ref={body}>
          <header className="mk-hi">
            <h1>Make one for your partner</h1>
            <p>A little website with both your names on it. Pick a template, they are all free.</p>
          </header>
          {!!id && (
            <p className="mk-now">
              <span>{site.a.trim() || site.b.trim() ? `Pick another look for ${tidy(site).b || "your love"}, your words stay.` : "Pick another look, your words stay."}</span>
              <button className="link" onClick={() => (sfx.tap(), fresh())}>
                Start a new one
              </button>
            </p>
          )}
          <ul className="mk-grid">
            {LOOKS.map((l) => (
              <li key={l}>
                <div className="mk-card">
                  <div className="mk-poster" aria-hidden inert>
                    {visible && <Made site={{ ...start(l), a: site.a || "You", b: site.b || "your love" }} preview="small" still />}
                  </div>
                  <button onClick={() => choose(l)}>
                    <b>{INFO[l].name}</b>
                    <small>{INFO[l].line}</small>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {mineNow.length > 0 && (
            <section className="mk-mine">
              <h2>Yours so far</h2>
              <ul>
                {mineNow.map((m) => (
                  <Kept key={m.id} m={m} edit={() => open(m, "names")} send={() => open(m, "send")} drop={() => (dropMine(m.id), setMine(mine()), say("Deleted"))} />
                ))}
              </ul>
            </section>
          )}
          <ol className="mk-how">
            <li>
              <b>Two names</b>
              <span>yours and theirs, and what you call them</span>
            </li>
            <li>
              <b>Your words</b>
              <span>there is something written already, change what you like</span>
            </li>
            <li>
              <b>One link</b>
              <span>send it in any chat. No account, nothing to install</span>
            </li>
          </ol>
        </div>
        {toast}
      </div>
    );

  return (
    <div className="app mk" style={dress(COLOR[site.color])}>
      <div className="mk-form">
        <header className="mk-head">
          <button className="ibtn" onClick={() => go(at === 0 ? "pick" : STEPS[at - 1].id)} aria-label={at === 0 ? "Back to the templates" : `Back to ${STEPS[at - 1].name}`}>
            <G n="back" />
          </button>
          <nav aria-label="Steps">
            {STEPS.map((s, i) => (
              <button key={s.id} className={i === at ? "on" : i < at ? "did" : ""} aria-current={i === at ? "step" : undefined} onClick={() => go(s.id)}>
                <span>{s.name}</span>
              </button>
            ))}
          </nav>
          <button className="ibtn mk-eye" onClick={() => setFull(true)} aria-label="See it the way they will">
            <G n="eye" />
          </button>
        </header>

        <div className="mk-body" ref={body}>
          {step === "names" && (
            <>
              <h2>Who is it for?</h2>
              <div className="mk-names">
                <label>
                  <span>Your name</span>
                  <input value={site.a} maxLength={LIMIT.name} onChange={(e) => set({ a: e.target.value })} onFocus={() => setPart("gate")} placeholder="You" autoComplete="off" autoCapitalize="words" enterKeyHint="next" />
                </label>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M12 20.5s-8-4.900-8-10.600A4.600 4.600 0 0 1 12 7.300a4.600 4.600 0 0 1 8 2.600c0 5.700-8 10.600-8 10.600z" fill="currentColor" />
                </svg>
                <label>
                  <span>Their name</span>
                  <input value={site.b} maxLength={LIMIT.name} onChange={(e) => set({ b: e.target.value })} onFocus={() => setPart("gate")} placeholder="Your love" autoComplete="off" autoCapitalize="words" enterKeyHint="next" />
                </label>
              </div>
              <label className="mk-field">
                <span>
                  What do you call them? <i>if you like</i>
                </span>
                <input value={site.nick} maxLength={LIMIT.name} onChange={(e) => set({ nick: e.target.value })} onFocus={() => setPart("gate")} placeholder={site.b || "sunshine"} autoComplete="off" enterKeyHint="next" />
              </label>
              <div className="mk-chips">
                {NICKS.map((n) => (
                  <button key={n} aria-pressed={site.nick === n} onClick={() => (sfx.tick(), set({ nick: site.nick === n ? "" : n }), setPart("gate"))}>
                    {n}
                  </button>
                ))}
              </div>
              <label className="mk-field">
                <span>
                  Together since <i>if you like: it counts the days</i>
                </span>
                <input
                  type="date"
                  value={site.since}
                  max={today()}
                  onChange={(e) => {
                    const v = e.target.value;
                    set({ since: v && v > today() ? today() : v });
                    if (v) setPart("days");
                  }}
                />
              </label>
            </>
          )}

          {step === "words" && (
            <>
              <h2>What do you want to say?</h2>
              <div className="mk-chips" role="group" aria-label="What is it for">
                {OCCASIONS.map((o) => (
                  <button key={o.id} aria-pressed={why === o.id} onClick={() => occasion(o)}>
                    {o.label}
                  </button>
                ))}
              </div>
              {lost && (
                <p className="mk-lost" role="status">
                  Your own words were replaced.
                  <button
                    className="link"
                    onClick={() => {
                      set(lost, true);
                      setLost(null);
                    }}
                  >
                    Bring them back
                  </button>
                </p>
              )}
              <div className="mk-field">
                <label htmlFor="mk-head">The first line</label>
                <div className="mk-with">
                  <Line id="mk-head" value={site.head} most={LIMIT.head} set={(v) => set({ head: v }, true)} onFocus={() => setPart("hero")} />
                  <button className="ibtn filled" onClick={() => (sfx.tick(), set({ head: next(now.head, site.head) }), setPart("hero"))} aria-label="Another first line">
                    <G n="shuffle" />
                  </button>
                </div>
              </div>
              <div className="mk-field">
                <label htmlFor="mk-text">Your letter</label>
                <textarea id="mk-text" value={site.text} maxLength={LIMIT.text} rows={8} onChange={(e) => set({ text: e.target.value }, true)} onFocus={() => setPart("text")} />
                <p className="mk-under">
                  <button className="link" onClick={() => (sfx.tick(), set({ text: next(now.text, site.text) }), setPart("text"))} disabled={now.text.length < 2}>
                    {now.text.length > 1 ? "Another one" : ""}
                  </button>
                  <span>
                    {Array.from(site.text).length} of {LIMIT.text}
                  </span>
                </p>
              </div>
              <div className="mk-field">
                <span id="mk-why">Reasons</span>
                <ul className="mk-whys" aria-labelledby="mk-why">
                  {site.why.map((w, i) => (
                    <li key={i}>
                      <Line value={w} most={LIMIT.why} label={`Reason ${i + 1}`} set={(v) => set({ why: site.why.map((x, j) => (j === i ? v : x)) })} onFocus={() => setPart("why")} placeholder="because…" />
                      <button className="ibtn" onClick={() => (sfx.tick(), set({ why: site.why.filter((_, j) => j !== i) }))} aria-label={`Remove reason ${i + 1}`}>
                        <G n="close" />
                      </button>
                    </li>
                  ))}
                </ul>
                {site.why.length < LIMIT.whys && (
                  <div className="mk-chips">
                    <button className="add" onClick={() => (sfx.tick(), set({ why: [...site.why, ""] }), setPart("why"))}>
                      Write one
                    </button>
                    {WHYS.filter((w) => !site.why.includes(w))
                      .slice(0, 3)
                      .map((w) => (
                        <button key={w} className="add" onClick={() => (sfx.tick(), set({ why: [...site.why.filter((x) => x.trim()), w] }), setPart("why"))}>
                          {w}
                        </button>
                      ))}
                  </div>
                )}
              </div>
              <div className="mk-field">
                <label htmlFor="mk-ask">
                  A question at the end <i>empty means no question</i>
                </label>
                <div className="mk-with">
                  <Line id="mk-ask" value={site.ask} most={LIMIT.ask} set={(v) => set({ ask: v }, true)} onFocus={() => setPart("ask")} placeholder="Will you…" />
                  <button className="ibtn filled" onClick={() => (sfx.tick(), set({ ask: next(ASKS, site.ask) }), setPart("ask"))} aria-label="Another question">
                    <G n="shuffle" />
                  </button>
                </div>
              </div>
            </>
          )}

          {step === "looks" && (
            <>
              <h2>How should it look?</h2>
              <div className="mk-field">
                <span id="mk-look">Template</span>
                <div className="mk-looks" role="radiogroup" aria-labelledby="mk-look">
                  {LOOKS.map((l) => (
                    <button key={l} role="radio" aria-checked={site.look === l} onClick={() => (sfx.tick(), set({ look: l, color: INFO[l].color }), setPart("gate"))}>
                      <Sign look={l} />
                      {INFO[l].name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mk-field">
                <span id="mk-color">Colours</span>
                <div className="mk-colors" role="radiogroup" aria-labelledby="mk-color">
                  {COLOR.map((c, i) => (
                    <button key={c.name} role="radio" aria-checked={site.color === i} onClick={() => (sfx.tick(), set({ color: i }))} style={{ "--a": c.main, "--b": c.light, "--c": c.night[0] } as React.CSSProperties}>
                      <i aria-hidden />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mk-field">
                <span>
                  A photo of you two <i>if you like</i>
                </span>
                <div className="mk-pic">
                  {site.pic && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={picUrl(site.pic)} alt="The photo in your site" />
                  )}
                  <div>
                    <p>{site.pic ? "It gets written in I love yous. Tap it on the page to see the photo." : "It gets written in I love yous, letter by letter. It is made small and travels inside the link: nobody else ever gets it."}</p>
                    <div className="mk-btns">
                      <button className="btn soft sm" onClick={() => pickFile.current?.click()}>
                        <G n="image" /> {site.pic ? "Another one" : "Choose a photo"}
                      </button>
                      {site.pic && (
                        <button className="btn soft sm" onClick={() => (sfx.tick(), set({ pic: null }), setPart("gate"))}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={pickFile}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) setPhoto(URL.createObjectURL(f));
                    }}
                  />
                </div>
              </div>
              <div className="mk-line">
                <span>
                  <b>The Forever paper</b>
                  <small>You both sign it, each on your own phone</small>
                </span>
                <button className="switch" role="switch" aria-checked={site.paper} aria-label="The Forever paper" onClick={() => (sfx.tick(), set({ paper: !site.paper }), setPart(site.paper ? "gate" : "paper"))} />
              </div>
            </>
          )}

          {step === "send" && <Send site={site} say={say} seeIt={() => setFull(true)} another={fresh} />}
        </div>

        {step !== "send" && (
          <footer className="mk-foot">
            <button className="btn soft mk-see" onClick={() => setFull(true)}>
              <G n="play" /> See it
            </button>
            <button className="btn" onClick={() => go(STEPS[at + 1].id)} aria-disabled={!named}>
              {step === "looks" ? "Get the link" : "Next"}
            </button>
          </footer>
        )}
      </div>

      <aside className="mk-stage" aria-label="How it looks">
        <div className="mk-phone">
          {visible && !full && <Made key={`${id}-${site.look}-${again}-${part === "gate" ? 0 : 1}`} site={preview} preview="small" part={part} />}
        </div>
        <div className="mk-under-phone">
          <button className="btn soft sm" onClick={() => (sfx.tick(), setPart("gate"), setAgain((v) => v + 1))}>
            <G n="replay" /> From the start
          </button>
          <button className="btn soft sm" onClick={() => setFull(true)}>
            <G n="full" /> Full screen
          </button>
        </div>
      </aside>

      {full && (
        <div className="mk-full" role="dialog" aria-modal="true" aria-label="Your site, the way they will see it">
          <Made site={preview} preview="full" />
          <button className="mk-x" onClick={() => setFull(false)}>
            <G n="close" /> Close
          </button>
        </div>
      )}
      {photo && (
        <Crop
          src={photo}
          no={done}
          yes={(pic) => {
            done();
            set({ pic });
            setPart(site.look === "letter" ? "hero" : "pic");
            sfx.success();
          }}
          bad={() => {
            done();
            say("This photo can’t be read. Try another one");
          }}
        />
      )}
      {toast}
    </div>
  );
}

/* one line of text that shows all of itself, however long it gets */
function Line({ id, value, most, label, placeholder, set, onFocus }: { id?: string; value: string; most: number; label?: string; placeholder?: string; set: (v: string) => void; onFocus: () => void }) {
  const el = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const t = el.current;
    if (!t) return;
    const fit = () => {
      t.style.height = "0";
      t.style.height = `${t.scrollHeight}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(t.parentElement!);
    return () => ro.disconnect();
  }, [value]);
  return (
    <textarea
      ref={el}
      id={id}
      className="one"
      rows={1}
      value={value}
      maxLength={most}
      aria-label={label}
      placeholder={placeholder}
      enterKeyHint="done"
      onChange={(e) => set(e.target.value.replace(/\n/g, " "))}
      onFocus={onFocus}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
    />
  );
}

/* one that was made before */
function Kept({ m, edit, send, drop }: { m: Mine; edit: () => void; send: () => void; drop: () => void }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = window.setTimeout(() => setSure(false), 3500);
    return () => clearTimeout(t);
  }, [sure]);
  return (
    <li style={dress(COLOR[m.site.color] ?? COLOR[0])}>
      <button className="mk-kept" onClick={edit}>
        <Sign look={m.site.look} />
        <span>
          <b>
            {m.site.a} ♥ {m.site.b}
          </b>
          <small>
            {INFO[m.site.look]?.name}, {when(m.at)}
          </small>
        </span>
      </button>
      <button className="btn soft sm" onClick={send}>
        Send
      </button>
      <button className={`btn soft sm ${sure ? "sure" : ""}`} onClick={() => (sure ? drop() : setSure(true))} aria-label={sure ? "Yes, delete it" : `Delete ${m.site.a} and ${m.site.b}`}>
        {sure ? "Sure?" : <G n="trash" />}
      </button>
    </li>
  );
}

/* the link, and every way to send it */
function Send({ site, say, seeIt, another }: { site: Site; say: (t: string) => void; seeIt: () => void; another: () => void }) {
  const [link, setLink] = useState<string | null>(null);
  const [code, setCode] = useState(false);
  const [far, setFar] = useState(false);
  const here = home();
  useEffect(() => {
    let dead = false;
    void pack(site).then((c) => !dead && setLink(siteLink(c)));
    return () => void (dead = true);
  }, [site]);
  useEffect(() => setFar(typeof navigator.share === "function"), []);
  // with a photo in it the link is too long to be a code a camera can read
  const codes = !link || link.length < CODE_MOST;
  const note = `${callName(tidy(site))}, I made you something ♥`;
  const send = async () => {
    if (!link) return;
    const r = await shareLink(note, link);
    if (r === "copied") say("Copied. Paste it in your chat");
    if (r !== "none") sfx.success();
  };
  const copy = async () => {
    if (!link) return;
    const ok = await copyText(link);
    say(ok ? "Link copied" : "Copying isn’t allowed here. Hold the link to copy it");
    if (ok) sfx.success();
  };
  if (!here)
    return (
      <div className="mk-send">
        <h2>Almost there</h2>
        <p>This page is still a file on your computer, so there is no address to send. Put it online first (drop the file on vercel.com/drop), open it there, and make the link again. What you made here can’t move along by itself, so do it there from the start.</p>
        <button className="btn" onClick={seeIt}>
          <G n="play" /> See how it looks
        </button>
      </div>
    );
  return (
    <div className="mk-send">
      <h2>It’s ready for {callName(tidy(site)) || "them"}</h2>
      <p>The whole site is inside this link. No account, and nothing is stored anywhere else.</p>
      <button className="mk-link" onClick={() => void copy()} aria-label="Copy the link">
        <span>{link ? link.replace(/^https?:\/\//, "") : "making the link…"}</span>
        <G n="copy" />
      </button>
      <div className="mk-ways">
        <button className="btn" onClick={() => void send()} disabled={!link}>
          <G n="send" /> {far ? "Send it" : "Copy message"}
        </button>
        <a className="btn wa" href={link ? `https://wa.me/?text=${encodeURIComponent(`${note}\n${link}`)}` : undefined} target="_blank" rel="noreferrer">
          <G n="chat" /> WhatsApp
        </a>
        <button className={`btn soft ${codes ? "" : "wide"}`} onClick={() => void copy()} disabled={!link}>
          <G n="copy" /> Copy link
        </button>
        {codes && (
          <button className="btn soft" onClick={() => setCode((v) => !v)} aria-expanded={code} disabled={!link}>
            <G n="code" /> {code ? "Hide the code" : "Show a code"}
          </button>
        )}
      </div>
      {code && link && codes && (
        <div className="mk-code">
          <Code text={link} label="A code with the link to your site" />
        </div>
      )}
      <ul className="mk-notes">
        {link && link.length > 1000 && <li>It is a long link{site.pic ? " because of the photo" : ""}: WhatsApp and Telegram keep it whole, Instagram messages may cut it.</li>}
        <li>Change something later and you get a new link. The old one keeps working as it was.</li>
        {site.paper && <li>When {tidy(site).b || "your love"} signs the Forever paper, it comes back to you as a link too, and you sign it on your phone.</li>}
      </ul>
      <button className="link mk-more" onClick={another}>
        Make another one
      </button>
    </div>
  );
}

/* a small drawing for each template */
function Sign({ look }: { look: Look }) {
  const heart = "M20 30s-10-6.200-10-13.300A5.700 5.700 0 0 1 20 13.400a5.700 5.700 0 0 1 10 3.300C30 23.800 20 30 20 30z";
  return (
    <svg className="mk-sign" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill={INFO[look]?.night ? "var(--n0)" : "var(--d2)"} />
      {look === "hearts" && <path d={heart} fill="var(--light)" />}
      {look === "letter" && (
        <>
          <path d="M8 12.500h24v16H8z" fill="#fff" />
          <path d="M8 12.500l12 9.500 12-9.500" fill="none" stroke="var(--main)" strokeWidth="1.600" />
          <circle cx="20" cy="22" r="3.600" fill="var(--main)" />
        </>
      )}
      {look === "stars" && (
        <>
          <path d="M10 25l7-9 8 5 6-9" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" />
          {[
            [10, 25, 2],
            [17, 16, 2.6],
            [25, 21, 1.9],
            [31, 12, 2.8],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill="#fff" />
          ))}
        </>
      )}
      {look === "ask" && (
        <>
          <path d="M10 18h20v12H10z" fill="var(--main)" />
          <path d="M9 14.500h22V18H9z" fill="var(--deep)" />
          <path d="M18.200 14.500h3.600V30h-3.600z" fill="#fff" />
          <path d="M20 14.500c-3-5-8-4-7-1.500.6 1.500 4 1.700 7 1.500zm0 0c3-5 8-4 7-1.500-.6 1.500-4 1.700-7 1.500z" fill="#fff" />
        </>
      )}
      {look === "movie" && (
        <>
          <path d="M7 14h26v4.200a2.300 2.300 0 0 0 0 4.600V27H7v-4.200a2.300 2.300 0 0 0 0-4.600z" fill="#ffdfae" />
          <path d="M25 14.500v12" stroke="#a0582c" strokeWidth="1.200" strokeDasharray="2 1.600" />
          <path d="M16 24s-4-2.400-4-5a2.200 2.200 0 0 1 4-1.300A2.200 2.200 0 0 1 20 19c0 2.600-4 5-4 5z" fill="var(--main)" />
        </>
      )}
      {look === "tape" && (
        <>
          <rect x="7" y="12" width="26" height="17" rx="3" fill="#2b2026" />
          <rect x="10" y="14.500" width="20" height="9" rx="1.500" fill="#fff" />
          <path d="M10 19h20v2.200H10z" fill="var(--main)" />
          <circle cx="16" cy="19.500" r="2.200" fill="#2b2026" />
          <circle cx="24" cy="19.500" r="2.200" fill="#2b2026" />
        </>
      )}
    </svg>
  );
}
