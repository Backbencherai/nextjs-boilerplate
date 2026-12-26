import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { flat, gallery, heart } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device } from "../app/state";
import { ENAMELS, now as mine, tint } from "../enamel";
import { FlatBench } from "../flat/bench";
import { Slot } from "../flat/Flat";
import { Bench } from "../home/bench";
import { copyText, shareLink } from "../lib/share";
import { Live, useShow } from "./parts";
import { look as watch, short, told } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, sheet, small, start, table, type Draft, type Piece } from "./yours/draft";
import { engraved, lid, plate } from "./yours/paint";
import { MOST, pack, picBlob, siteLink } from "./yours/site";
import { REASONS } from "./yours/words";

/* Here somebody makes a heart for somebody else, in five small steps. Everything has a good first version already,
   and what one does can be seen at once: on the heart itself, or in the golden frame. */
const STEPS = ["Names", "Colour", "Photos", "Words", "Send"];
/** which of the six patterns the plate of a moment without a photo gets */
const kindOf = (f: Piece[], i: number) => f.slice(0, i).filter((q) => !q.src && q.title.trim()).length % 6;
/** one moment, small */
function Little({ d, i }: { d: Draft; i: number }) {
  const el = useRef<HTMLSpanElement>(null), f = d.moments[i], kind = kindOf(d.moments, i), hue = d.look;
  useEffect(() => { if (f.src) return; let here = true; const t = setTimeout(() => void plate(f.title, hue, kind, 190).then((c) => { if (here) el.current?.replaceChildren(c); }), 60 + i * 30); return () => { here = false; clearTimeout(t); }; }, [f.src, f.title, hue, kind]);
  return f.src ? <span key="p"><img src={f.src} alt="" /></span> : <span class={f.title.trim() ? "" : "out"} key="w" ref={el} />;
}
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(0), [i, setI] = useState(0), [crop, setCrop] = useState(""), [note, setNote] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [fresh, setFresh] = useState(false);
  const room = useRef({ x: 0, y: 0, w: innerWidth, h: innerHeight * .36 }).current, B = useRef<Bench | FlatBench | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLElement>(null), now = useRef(d), at = useRef({ step: 0, i: -1 }).current, x = useRef<number | null>(null), [ready, setReady] = useState(false);
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), first = d.moments.find((q) => q.src)?.src ?? ""; now.current = d;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);
  useShow(() => { const m = (B.current = flat.value ? new FlatBench(now.current.look) : new Bench(heart)); m.look = now.current.look; setReady(true); return { show: (t, dt) => m.play(t, dt, room, calm.value, gallery.value?.leaning), end: () => { m.close(); B.current = null; } }; });
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => keepTable(now.current), []);
  useEffect(() => tint(d.look), [d.look]); useEffect(() => () => tint(mine.i), []);
  // what is seen above: with two names the heart opens, then it is painted, then the frame comes down
  useEffect(() => { const m = B.current; if (!m) return; m.pour(d.look); m.what = step === 2 ? "frame" : (step === 0 || step === 4) && ok ? "open" : "heart"; }, [ready, step, ok, d.look]);
  useEffect(() => { let here = true; const t = setTimeout(async () => { const c = await lid(first ? await engraved(picBlob((await small(first, pics))!), 768) : null, a || "?", b || "?", d.look).catch(() => null); if (here && c) B.current?.middle(c); }, 140); return () => { here = false; clearTimeout(t); }; }, [ready, first, pics, a, b, d.look]);
  useEffect(() => { if (step !== 2) return; let here = true; const again = at.i === i; const t = setTimeout(async () => { const p = f.src && (await small(f.src, pics)), c = p ? await engraved(picBlob(p)) : f.src ? await sheet(f.src) : await plate(f.title, d.look, kindOf(d.moments, i)); if (here) { B.current?.hang(c, again); at.i = i; } }, again ? 160 : 20); return () => { here = false; clearTimeout(t); }; }, [ready, step, i, f.src, f.title, d.look, f.src ? pics : 0]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setNote(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n > step ? "page" : "tap"); setStep(n); at.step = n; if (n !== 2) at.i = -1; top.current?.closest(".lv-c")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("fly"); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const r = await shareLink(`${a} made a heart for you, ${b}. It only starts when you hold it:`, link); setNote(r === "shared" ? "It's on its way." : r === "copied" ? `Copied. Paste it into your chat with ${b}.` : ""); };
  const copy = async () => { if (!link) return; play("tap"); kept(); setNote((await copyText(link)) ? "The link is copied." : "This phone won't let me copy it, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); at.i = -1; to(n); };
  const turn = { onPointerDown: (e: PointerEvent) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); x.current = e.clientX; }, onPointerMove: (e: PointerEvent) => { if (x.current === null) return; B.current?.turn((e.clientX - x.current) / innerWidth); x.current = e.clientX; }, onPointerUp: () => { x.current = null; B.current?.drop(); }, onPointerCancel: () => { x.current = null; B.current?.drop(); } };

  return (
    <>
      <Live name="Make yours" room={room} class={`yr s${step}`} over={flat.value ? <Slot of={(B.current as FlatBench | null)?.el ?? null} /> : <div class="bt-h" {...turn} />}>
        <nav class="yr-w" aria-label="Steps" ref={top}>{STEPS.map((s, k) => <button key={s} type="button" class={k === step ? "on" : k < step ? "past" : ""} aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button>)}</nav>
        <div class="yr-s" key={step}>
          {step === 0 && <>
            <h2>Who is this heart for?</h2><p>It's finished already. It only needs two names.</p>
            <div class="yr-2"><label class="fld"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder="Rohan" onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>Your person's name</span><input value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder="Priya" onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          </>}
          {step === 1 && <>
            <h2>Which colour, and why?</h2>
            <div class="yr-e" role="radiogroup" aria-label="The enamel">{ENAMELS.map((e, k) => <button key={e.name} type="button" role="radio" aria-checked={d.look === k} class={d.look === k ? "on" : ""} onClick={() => { play("chime", k * 2); set({ look: k }); }}><i style={{ "--c": e.css[4] }} aria-hidden="true" />{e.name}</button>)}</div>
            <div class="chips" role="radiogroup" aria-label="The occasion">{REASONS.map((r, k) => <button key={r.label} type="button" role="radio" aria-checked={d.why === k} class={d.why === k ? "on" : ""} onClick={() => { play("pop"); setD(reason(d, k)); }}>{r.label}</button>)}</div>
            <p key={d.why} class="yr-l">{REASONS[d.why].line}. All the words for it are in there already, and you can change every one.</p>
          </>}
          {step === 2 && <>
            <h2>Six moments</h2><p>Up to three can be photos. The others become plates of enamel.</p>
            <div class="yr-r" role="radiogroup" aria-label="Which moment">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Moment ${k + 1}: ${q.title || "empty"}`} class={i === k ? "on" : ""} onClick={() => { play("tap"); setI(k); }}><Little d={d} i={k} /></button>)}</div>
            <div class="duo">{f.src ? <><button class="go two" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="go two" type="button" onClick={() => pick.current?.click()}><I n="image" s={20} />Another one</button></> : <button class="go two" type="button" disabled={pics >= MOST.pics} onClick={() => pick.current?.click()}><I n="image" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Put a photo in here"}</button>}</div>
            <label class="fld"><span>Its title</span><input value={f.title} maxLength={MOST.title} placeholder="Leave it empty to skip this one" onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>
            <label class="fld"><span>What you say about it</span><textarea value={f.text} rows={2} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
            <p class="yr-f">{pics ? "Photos are engraved in heart-shaped lines, like on a banknote. That makes them small enough to travel inside a link." : `Your photos never leave this ${device}, except inside the link you send.`}</p>
            <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
          </>}
          {step === 3 && <>
            <h2>The words</h2><p>In the last chamber a machine writes this by itself, letter by letter.</p>
            <div class="yr-p"><p>{short(b) || "Priya"},</p><Grow value={d.before} most={MOST.before} name="What it writes before the name" set={(v) => set({ before: v }, "before")} /><p class="nm">{[0, 1, 2].map((k) => <span key={k}>{short(b) || "Priya"}</span>)}</p><Grow value={d.after} most={MOST.after} name="What it writes after the name" set={(v) => set({ after: v }, "after")} /><p class="sig">{a || "Rohan"}</p></div>
            {((d.before.trim() && !told(d.before)) || (d.after.trim() && !told(d.after))) && <p role="status" class="yr-lat">The golden pen only knows Latin letters. It will use words of its own there. The letter below can be in any language.</p>}
            <p>And this is the long letter. It waits in an envelope at the end.</p>
            <div class="yr-p"><p>Dear {b || "Priya"},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="sig">{a || "Rohan"}</p></div>
          </>}
          {step === 4 && (ok ? <>
            <h2>Ready for {b}</h2>
            <p role="status" key={note} class="yr-n">{note || (link ? "Watch it once yourself, then send it. Nothing is uploaded: the names, the words and the photos are inside the link." : code ? "Put this website online first, then a heart can travel as a link. You can already watch it here." : "Closing every petal\u2026")}</p>
            <button class={`go wide${link ? " two" : ""}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
            {link && <button class="go wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {b}</button>}
            {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
            {qr && codes && <Code text={link!} label={`A code that opens the heart for ${b}`} />}
          </> : <><h2>Almost there</h2><p>It still needs {!a && !b ? "two names" : !a ? "your name" : "the name of the person it's for"}.</p><button class="go wide" type="button" onClick={() => to(0)}>Write it down</button></>)}
        </div>
        {step < 4 && <div class="duo">{step > 0 && <button class="go two" type="button" onClick={() => to(step - 1)}>Back</button>}<button class="go" type="button" onClick={() => to(step + 1)}>{["Pick a colour", "The photos", "The words", "Finish it"][step]}<I n="next" s={20} /></button></div>}
        {step === 4 && <div class="lns">{fresh ? <><button class="ln" type="button" onClick={() => { setFresh(false); take(start()); }}>Yes, clear everything</button><button class="ln" type="button" onClick={() => setFresh(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setFresh(true); }}>Start a new one</button>}</div>}
        {(step === 0 || step === 4) && list.length > 0 && <div class="yr-o"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" onClick={() => take(q, 4)}><i style={{ "--c": ENAMELS[q.look]?.css[4] }} aria-hidden="true" /><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="yr-x" type="button" aria-label={`Forget the heart for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      </Live>
      {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
    </>
  );
}
