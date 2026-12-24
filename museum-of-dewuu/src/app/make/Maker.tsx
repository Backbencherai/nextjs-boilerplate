import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { url } from "../../engine/assets";
import { copyText, shareLink } from "../../lib/share";
import { Code, CODE_MOST } from "../Code";
import { I } from "../icons";
import { Scr } from "../Scr";
import { play } from "../sound";
import { written } from "./become";
import { Crop } from "./Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, wordOf, type Draft, type Piece } from "./draft";
import { KIND, painting, wordArt } from "./paint";
import { letters, LOOKS, MOST, pack, picBlob, siteLink } from "./site";
import { REASONS } from "./words";
import { device } from "../state";

/* The workshop: two names, one occasion, a colour, six frames and a letter. Everything has a good
   first version already, and the wall shows what it will look like. */

/** which of the four kinds of word pictures a frame gets */
const kindOf = (f: Piece[], i: number) => f.slice(0, i).filter((q) => !q.src && q.title.trim()).length % 4;

/** one frame, small */
function Little({ d, i }: { d: Draft; i: number }) {
  const el = useRef<HTMLSpanElement>(null), f = d.frames[i], kind = kindOf(d.frames, i);
  useEffect(() => { if (f.src) return; let here = true; const t = setTimeout(() => void wordArt(f.title, d.look, kind, 150).then((c) => { if (here) el.current?.replaceChildren(c); }), 90); return () => { here = false; clearTimeout(t); }; }, [f.src, f.title, d.look, kind]);
  return f.src ? <span class="li" key="p"><img src={f.src} alt="" /></span> : <span class={`li ${f.title.trim() ? "" : "out"}`} key="w" ref={el} />;
}

/** the frame on the wall of the hall, as it will hang there */
function Hung({ d, i }: { d: Draft; i: number }) {
  const el = useRef<HTMLDivElement>(null), [wall, setWall] = useState(""), [busy, setBusy] = useState(false), f = d.frames[i], kind = kindOf(d.frames, i), of = photosIn(d);
  useEffect(() => { let here = true; void url(`/art/wall-${d.look}.webp`).then((u) => here && setWall(u)); return () => { here = false; }; }, [d.look]);
  useEffect(() => {
    let here = true; const show = (c: HTMLCanvasElement) => { if (!here || !el.current) return; el.current.replaceChildren(c); setBusy(false); };
    const t = setTimeout(async () => { if (!f.src) { show(await wordArt(f.title, d.look, kind, 700)); return; } setBusy(true); const b = await small(f.src, of); if (b && here) show(await painting(picBlob(b), i + 3)); }, f.src ? 20 : 120);
    return () => { here = false; clearTimeout(t); };
  }, [f.src, f.title, d.look, kind, i, f.src ? of : 0]);
  return <div class="mk-wall"><img src={wall || undefined} alt="" class={wall ? "on" : ""} /><div class={`mk-pic ${busy ? "busy" : ""}`} ref={el} role="img" aria-label={f.src ? `A painting: ${f.title}` : f.title} /></div>;
}

function Ticket({ d }: { d: Draft }) {
  const w = written(wordOf(d)) || "…";
  return (
    <div class="mk-tk" data-look={d.look} aria-hidden="true"><div class="tk-in">
      <p class="tk-row"><span>Admit one</span><span>No. 1 of 1</span></p><div class="tk-eng foil" /><p class="tk-the">The Museum of</p>
      <p class="mk-n foil" style={{ fontSize: `${Math.min(5.55, 26 / Math.max(4, w.length)).toFixed(2)}em` }}>{w}</p><p class="tk-for">{`Built for ${d.b.trim() || "somebody"}, by ${d.a.trim() || "you"}`}</p>
    </div></div>
  );
}
const Part = ({ title, note, children, id }: { title: string; note?: string; children: ComponentChildren; id?: string }) => <section class="mk-s" id={id}><h2>{title}</h2>{note && <p class="mk-p">{note}</p>}{children}</section>;

export function Maker() {
  const [d, setD] = useState<Draft>(table), [i, setI] = useState(0), [crop, setCrop] = useState(""), [note, setNote] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [fresh, setFresh] = useState(false);
  const pick = useRef<HTMLInputElement>(null), now = useRef(d), word = wordOf(d), ok = !!(d.a.trim() && d.b.trim() && word.trim()), f = d.frames[i], pics = photosIn(d); now.current = d;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own }));
  const piece = (part: Partial<Piece>, own?: string) => set({ frames: d.frames.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]);
  useEffect(() => () => keepTable(now.current), []);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setNote(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST;
  const walk = () => { if (!code) return; play("page"); keepBuilt(d); keepTable(d); try { sessionStorage.setItem("mu-builder", code); } catch { /* then without the last page */ } location.hash = `for=${code}`; };
  const send = async () => { if (!link) return; play("tap"); keepBuilt(d); setList(built()); const r = await shareLink(`${d.a.trim()} built a museum for you, ${d.b.trim()}. It is open tonight:`, link); setNote(r === "shared" ? "It is on its way." : r === "copied" ? `Copied. Paste it in your chat with ${d.b.trim()}.` : ""); };
  const copy = async () => { if (!link) return; play("tap"); keepBuilt(d); setList(built()); setNote((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const photo = (file?: File) => { if (!file) return; setCrop(URL.createObjectURL(file)); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); };
  const take = (q: Draft) => { play("page"); setD(q); setI(0); document.querySelector(".t-make .scr-b")?.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <Scr title="The workshop" tone="t-make">
      <div class="mk">
        <div class="mk-top"><Ticket d={d} /><div><h2>Build a museum for your person</h2><p>The palace is ready. It only needs to know who it is for. Everything below is already written, and you can change every word.</p></div></div>

        <Part title="The two names" id="mk-names">
          <div class="mk-2"><label class="fld"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" placeholder="Rohan" onInput={(e) => set({ a: e.currentTarget.value })} /></label>
            <label class="fld"><span>Who is it for?</span><input value={d.b} maxLength={MOST.name} autocomplete="off" placeholder="Priya" onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <label class="fld"><span>In golden letters, as big as a person</span><input class="mk-word" value={word} maxLength={MOST.word} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="PRIYA" onInput={(e) => { const v = letters(e.currentTarget.value, false); e.currentTarget.value = v; set({ word: v }, "word"); }} /><small>A to Z, up to nine letters. A nickname is even better.</small></label>
        </Part>

        <Part title="What is it for?"><div class="mk-why" role="radiogroup" aria-label="What is it for">{REASONS.map((r, k) => <button key={r.label} type="button" role="radio" aria-checked={d.why === k} class={d.why === k ? "on" : ""} onClick={() => { play("tap"); setD(reason(d, k)); }}>{r.label}</button>)}</div></Part>

        <Part title="The colour of the hall"><div class="mk-col" role="radiogroup" aria-label="The colour of the hall">{LOOKS.map(([name, light, dark], k) => <button key={name} type="button" role="radio" aria-checked={d.look === k} class={d.look === k ? "on" : ""} onClick={() => { play("tap"); set({ look: k }); }}><i style={{ background: `radial-gradient(circle at 34% 28%, ${light}, ${dark})` }} />{name}</button>)}</div></Part>

        <section class="mk-hall">
          <div class="mk-see mk-s"><h2>On the walls</h2>
          <Hung d={d} i={i} />
          <div class="mk-row" role="radiogroup" aria-label="Which frame">{d.frames.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Frame ${k + 1}: ${q.title || "empty"}`} class={i === k ? "on" : ""} onClick={() => { play("tap"); setI(k); }}><Little d={d} i={k} /></button>)}</div></div>
          <div class="mk-ed mk-s"><h2>What it says next to it</h2>
          <div class="mk-lab">
            <input value={f.title} maxLength={MOST.title} aria-label="Title" placeholder="A title" onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} />
            <p>{f.src ? "Oil on canvas, painted after a photo" : f.title.trim() ? KIND[kindOf(d.frames, i)] : "Without a title or a photo this frame is left out"}</p>
            <textarea value={f.text} rows={3} maxLength={MOST.text} aria-label="What it says next to it" placeholder="What it says next to it" onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} />
          </div>
          <div class="two">{f.src ? <><button class="btn line" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="btn line" type="button" onClick={() => pick.current?.click()}><I n="camera" s={20} />Another photo</button></> : <button class="btn gold" type="button" disabled={pics >= MOST.pics} onClick={() => pick.current?.click()}><I n="camera" s={20} />{pics >= MOST.pics ? "Three photos are hanging already" : "Put a photo in this frame"}</button>}</div>
          <p class="mk-p">{pics ? "The museum paints it by hand, so it is small enough to travel inside a link." : "Up to three photos. The other frames show their title, in gold or in marigolds."}</p>
          <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { photo(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} /></div>
        </section>

        <Part title="Your letter"><div class="mk-let"><p>Dear {d.b.trim() || "you"},</p><textarea value={d.letter} rows={9} maxLength={MOST.letter} aria-label="Your letter" onInput={(e) => set({ letter: e.currentTarget.value }, "letter")} /><p class="mk-sig">{d.a.trim() || "Your name"}</p></div></Part>

        <section class="mk-s mk-end">
          <h2>{ok ? `Open it for ${d.b.trim()}` : "Almost there"}</h2>
          {ok ? <>
            <p class="mk-p" role="status">{note || (link ? "Walk through it once yourself, then send the link. Nothing is uploaded: names, words and pictures are inside the link." : code ? "Put the website online first, then the museum can travel as a link. You can already walk through it here." : "Putting everything in its place…")}</p>
            <button class="btn gold wide" type="button" disabled={!code} onClick={walk}><I n="door" s={20} />Walk through it</button>
            {link && <button class="btn white wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {d.b.trim()}</button>}
            {link && <div class="also"><button type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
            {qr && codes && <Code text={link!} label={`A code that opens the museum for ${d.b.trim()}`} />}
          </> : <><p class="mk-p">It still needs {!d.a.trim() && !d.b.trim() ? "two names" : !d.a.trim() ? "your name" : !d.b.trim() ? "the name of the person it is for" : "one word in golden letters"}.</p><button class="btn gold wide" type="button" onClick={() => { play("tap"); const s = document.getElementById("mk-names"); s?.scrollIntoView({ behavior: "smooth", block: "start" }); (([...(s?.querySelectorAll("input") ?? [])] as HTMLInputElement[]).find((q) => !q.value.trim()))?.focus({ preventScroll: true }); }}>Write it down</button></>}
          <div class="also">{fresh ? <><span>Clear everything?</span><button type="button" onClick={() => { setFresh(false); take(start()); }}>Yes, start again</button><button type="button" onClick={() => setFresh(false)}>No</button></> : <button type="button" onClick={() => { play("tap"); setFresh(true); }}>Start a new one</button>}</div>
        </section>

        {list.length > 0 && <Part title={`Built on this ${device}`}><ul class="mk-old">{list.map((q) => <li key={q.id}><button type="button" onClick={() => take(q)}><b class="foil">{written(wordOf(q))}</b><small>for {q.b.trim()}, by {q.a.trim()}</small></button><button class="round" type="button" aria-label={`Forget the museum for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></Part>}
      </div>
      {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
    </Scr>
  );
}
