import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { home as sky } from "../app/director";
import { shade } from "../engine/hue";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { device } from "../app/state";
import { copyText, shareLink } from "../lib/share";
import { Ground } from "./parts";
import { flyThrough } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, wordOf, type Draft, type Piece } from "./yours/draft";
import { starlight, wordArt } from "./yours/paint";
import { letters, LOOKS, MOST, nameOf, pack, picBlob, siteLink } from "./yours/site";
import { REASONS } from "./yours/words";

/* The last world is still warm: here somebody makes a universe for somebody else, in five small steps.
   Everything has a good first version already, and with every step the planet above gets more finished. */
const STEPS = ["Names", "Reason", "Moments", "Letter", "Send"];

/** the ring of light of the first page, small */
const ring = (look: number) => ({ "--a": shade("#fff3e0", look), "--b": shade("#ff8a5c", look), "--c": shade("#c23b8f", look), "--d": shade("#4a1a72a0", look) }) as never;
/** which of the six kinds of word pictures a moment gets */
const kindOf = (f: Piece[], i: number) => f.slice(0, i).filter((q) => !q.src && q.title.trim()).length % 6;
/** one moment, small */
function Little({ d, i }: { d: Draft; i: number }) {
  const el = useRef<HTMLSpanElement>(null), f = d.frames[i], kind = kindOf(d.frames, i), hue = d.look;
  useEffect(() => { if (f.src) return; let here = true; const t = setTimeout(() => void wordArt(f.title, hue, kind, 180).then((c) => { if (here) el.current?.replaceChildren(c); }), 60 + i * 30); return () => { here = false; clearTimeout(t); }; }, [f.src, f.title, hue, kind]);
  return f.src ? <span key="p"><img src={f.src} alt="" /></span> : <span class={f.title.trim() ? "" : "out"} key="w" ref={el} />;
}
/** the same moment the way it will hang in the halls of light */
function Seen({ d, i }: { d: Draft; i: number }) {
  const el = useRef<HTMLDivElement>(null), [busy, setBusy] = useState(false), f = d.frames[i], kind = kindOf(d.frames, i), hue = d.look, of = photosIn(d);
  useEffect(() => {
    let here = true; const show = (c: HTMLCanvasElement) => { if (!here || !el.current) return; el.current.replaceChildren(c); setBusy(false); };
    const t = setTimeout(async () => { if (!f.src) { show(await wordArt(f.title, hue, kind, 520)); return; } setBusy(true); const b = await small(f.src, of); if (b && here) show(await starlight(picBlob(b), i + 3)); }, f.src ? 20 : 120);
    return () => { here = false; clearTimeout(t); };
  }, [f.src, f.title, hue, kind, i, f.src ? of : 0]);
  return <div class={`mk-pic${busy ? " busy" : ""}`} ref={el} role="img" aria-label={f.src ? `A photo made of light: ${f.title}` : f.title} />;
}
/** what the other person sees first */
function First({ d, edit }: { d: Draft; edit?: (v: string) => void }) {
  const w = wordOf(d), n = Math.max(5, Array.from(w || "PRIYA").length), size = { "--n": n } as never;
  return (
    <div class="mk-sky" style={ring(d.look)}>
      <i class="mk-ring" aria-hidden="true" /><p>A universe for {d.b.trim() || "somebody"}, made by {d.a.trim() || "you"}</p>
      {edit ? <label class="mk-word" style={size}><span class="sr">The name of the universe</span><input value={w} maxLength={MOST.word * 2} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="PRIYA" onInput={(e) => { const v = letters(e.currentTarget.value, false); e.currentTarget.value = v; edit(v); }} /><b aria-hidden="true">VERSE</b></label> : <p class="mk-word" style={size}><b>{w || "PRIYA"}</b><b>VERSE</b></p>}
    </div>
  );
}

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(0), [i, setI] = useState(0), [crop, setCrop] = useState(""), [note, setNote] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [fresh, setFresh] = useState(false);
  const pick = useRef<HTMLInputElement>(null), top = useRef<HTMLDivElement>(null), now = useRef(d), word = wordOf(d), ok = !!(d.a.trim() && d.b.trim() && word.trim()), f = d.frames[i], pics = photosIn(d), name = nameOf(word || "your"); now.current = d;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own }));
  const piece = (part: Partial<Piece>, own?: string) => set({ frames: d.frames.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]);
  useEffect(() => () => { keepTable(now.current); if (sky.value) sky.value.sys.made = .6; }, []);
  // the planet above gets its skin while one is working on it
  useEffect(() => { if (sky.value) sky.value.sys.made = ok ? [.72, .79, .86, .93, 1][step] : .62; }, [step, ok]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setNote(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n > step ? "page" : "tap"); setStep(n); const g = top.current?.closest(".gr"), m = top.current; if (g && m) { const y = m.getBoundingClientRect().top - g.getBoundingClientRect().top + g.scrollTop - 86; if (g.scrollTop > y) g.scrollTo({ top: Math.max(0, y) }); } top.current?.closest(".gr-g")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const fly = () => { if (!code) return; play("fly"); keepBuilt(d); keepTable(d); flyThrough(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const r = await shareLink(`${d.a.trim()} made a universe for you, ${d.b.trim()}. Press and hold to start it:`, link); setNote(r === "shared" ? "It is on its way." : r === "copied" ? `Copied. Paste it in your chat with ${d.b.trim()}.` : ""); };
  const copy = async () => { if (!link) return; play("tap"); kept(); setNote((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, at = 0) => { setD(q); setI(0); to(at); };

  return (
    <Ground name="Make a universe" tone="t-yours" low>
      <div class="mk" ref={top}>
        <nav class="mk-way" aria-label="Steps" style={{ "--k": step }}>{STEPS.map((s, k) => <button key={s} type="button" class={k === step ? "on" : k < step ? "past" : ""} aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button>)}</nav>
        <div class="mk-s" key={step}>
          {step === 0 && <>
            <h2>Who is it for?</h2><p>The sky is ready. All it needs is two names.</p>
            <div class="mk-2"><label class="fld"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" placeholder="Rohan" onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>The name of your person</span><input value={d.b} maxLength={MOST.name} autocomplete="off" placeholder="Priya" onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
            <First d={d} edit={(v) => set({ word: v }, "word")} /><p class="fine">Touch the big name to change it. A nickname is even better.</p>
          </>}
          {step === 1 && <>
            <h2>What is it for?</h2><p>All templates are free and already full of words. You can change every single one.</p>
            <div class="mk-why" role="radiogroup" aria-label="What is it for">{REASONS.map((r, k) => <button key={r.label} type="button" role="radio" aria-checked={d.why === k} class={d.why === k ? "on" : ""} onClick={() => { play("pop"); setD(reason(d, k)); }}><i class={r.ball[3] ? "ring" : ""} style={{ "--a": r.ball[0], "--b": r.ball[1], "--c": r.ball[2] }} aria-hidden="true" /><span><b>{r.label}</b>{r.line}</span></button>)}</div>
            <h3>The colour of its first light</h3>
            <div class="mk-col" role="radiogroup" aria-label="The colour of its first light">{LOOKS.map((l, k) => <button key={l} type="button" role="radio" aria-checked={d.look === k} class={d.look === k ? "on" : ""} onClick={() => { play("tap"); set({ look: k }); }}><i class="mk-ring" style={ring(k)} />{l}</button>)}</div>
          </>}
          {step === 2 && <>
            <h2>Six moments</h2><p>They hang in the halls of light. Up to three can be photos, the others show their title.</p>
            <div class="mk-row" role="radiogroup" aria-label="Which moment">{d.frames.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Moment ${k + 1}: ${q.title || "empty"}`} class={i === k ? "on" : ""} onClick={() => { play("tap"); setI(k); }}><Little d={d} i={k} /></button>)}</div>
            <div class="mk-ed"><Seen d={d} i={i} /><div class="mk-f">
              <label class="fld"><span>Its title</span><input value={f.title} maxLength={MOST.title} placeholder="Leave it empty to skip this one" onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>
              <label class="fld"><span>What you say about it</span><textarea value={f.text} rows={3} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label></div></div>
            <div class="duo">{f.src ? <><button class="go two" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="go two" type="button" onClick={() => pick.current?.click()}><I n="camera" s={20} />Another one</button></> : <button class="go two" type="button" disabled={pics >= MOST.pics} onClick={() => pick.current?.click()}><I n="camera" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Put a photo in here"}</button>}</div>
            <p class="fine">{pics ? "Photos are drawn again with points of light. That makes them small enough to travel inside a link." : "Your photos never leave this " + device + ", except inside the link you send."}</p>
            <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
          </>}
          {step === 3 && <>
            <h2>Your letter</h2><p>It waits on a world of its own.</p>
            <div class="mk-let"><p>Dear {d.b.trim() || "you"},</p><textarea value={d.letter} rows={11} maxLength={MOST.letter} aria-label="Your letter" onInput={(e) => set({ letter: e.currentTarget.value }, "letter")} /><p class="mk-sig">{d.a.trim() || "Your name"}</p></div>
          </>}
          {step === 4 && (ok ? <>
            <h2>{name} is ready</h2><First d={d} />
            <p role="status" class="mk-note">{note || (link ? "Fly through it once yourself, then send it. Nothing is uploaded anywhere: the names, the words and the pictures are inside the link." : code ? "Put this website online first, then a universe can travel as a link. You can already fly through it here." : "Putting every star in its place…")}</p>
            <button class="go wide" type="button" disabled={!code} onClick={fly}><I n="orbit" s={21} />Fly through it</button>
            {link && <button class="go two wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {d.b.trim()}</button>}
            {link && <div class="also"><button type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
            {qr && codes && <Code text={link!} label={`A code that opens the universe for ${d.b.trim()}`} />}
          </> : <><h2>Almost there</h2><p>It still needs {!d.a.trim() && !d.b.trim() ? "two names" : !d.a.trim() ? "your name" : !d.b.trim() ? "the name of the person it is for" : "a name for the universe"}.</p><button class="go wide" type="button" onClick={() => to(0)}>Write it down</button></>)}
        </div>
        {step < 4 && <div class="duo mk-go">{step > 0 && <button class="go two" type="button" onClick={() => to(step - 1)}>Back</button>}<button class="go" type="button" onClick={() => to(step + 1)}>{["What is it for", "The moments", "The letter", "Finish it"][step]}<I n="next" s={20} /></button></div>}
        {step === 4 && <div class="also mk-new">{fresh ? <><span>Clear everything?</span><button type="button" onClick={() => { setFresh(false); take(start()); }}>Yes, start again</button><button type="button" onClick={() => setFresh(false)}>No</button></> : <button type="button" onClick={() => { play("tap"); setFresh(true); }}>Start a new one</button>}</div>}
        {(step === 0 || step === 4) && list.length > 0 && <div class="mk-old"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" onClick={() => take(q, 4)}><i class="mk-ring" style={ring(q.look)} aria-hidden="true" /><span><b>{nameOf(wordOf(q))}</b>for {q.b.trim()}, by {q.a.trim()}</span></button><button class="mk-x" type="button" aria-label={`Forget the universe for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      </div>
      {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
    </Ground>
  );
}
