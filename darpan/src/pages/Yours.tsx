import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { eye, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { device, say, shiver } from "../app/state";
import { buzz } from "../lib/haptic";
import { copyText, shareLink } from "../lib/share";
import { Words } from "../story/Screen";
import { HALLS } from "../world/lacquer";
import { Window, type Free } from "./parts";
import { guest, look as watch, returned } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, type Draft, type Piece } from "./yours/draft";
import { love, pair, smooth, worded } from "./yours/print";
import { MOST, pack, picBlob, short, siteLink, tuneOf } from "./yours/site";
import { Sample } from "./yours/view";
import { REASONS } from "./yours/words";

/* Here somebody sets up the same hall for somebody else, in four small steps, and sees at once what they do: the light writes the
   name into the glass, the photos hang between the two mirrors, the sentence stands in the morning sun. In the end it is dark,
   and there is only a flame. That is where the other one will begin. */
const STEPS = ["Names", "Pictures", "Letter", "Send"], A = "Rohan", B = "Priya";
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}
/** what hangs there: the photo as it will arrive, or the words that somebody writes with a light */
const inside = async (d: Draft, i: number) => { const f = d.moments[i], p = f.src && (await small(d))[i]; return p ? smooth(picBlob(p), 640) : worded(f.title.trim() || " ", d.hall, 3 + i); };
/** what the window shows where nothing can be filmed */
function Flat({ make, of }: { make: () => Promise<HTMLCanvasElement>; of: string }) { const el = useRef<HTMLDivElement>(null); useEffect(() => { let here = true; const t = setTimeout(async () => { const c = await make(); if (here) el.current?.replaceChildren(c); }, 120); return () => { here = false; clearTimeout(t); }; }, [of]); return <div class="yr-w" ref={el} />; }

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(() => (returned() ? 3 : 0)), [i, setI] = useState(0), [crop, setCrop] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [sure, setSure] = useState(false), [ready, setReady] = useState(false);
  const V = useRef<Sample | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLUListElement>(null), now = useRef({ d, step, i, ring: false }), L = useRef({ done: ["", "", "", "", ""], arch: "", sky: "" }).current;
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), tune = tuneOf(d.tune), her = short(b), pet = d.pet.trim() || her || B, r = REASONS[d.why], last = d.last.trim() || r.last; now.current = { d, step, i, ring: !!r.ring };
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);

  const make = () => {
    const S = V.current ?? (home.value ? new Sample(eye, film, guest?.site.hall ?? 0) : null); V.current = S; if (!S) return null; if (import.meta.env.DEV) Object.assign(window, { __yr: { S, L } }); S.passed = () => { play("pass", now.current.i); if (shiver.value) buzz(6); }; setReady(true);
    return {
      lay: ([t, l, x, y]: Free) => { const m = innerWidth < 700 ? 8 : 22; S.box = [(x + m) / innerWidth, (t + 4) / innerHeight, 1 - (y + m) / innerWidth, 1 - (l + 8) / innerHeight]; },
      tick: (t: number, dt: number) => { const { step: s, i: n, ring } = now.current; S.what = s === 0 ? "name" : s === 1 ? "pics" : s === 2 ? (ring ? "ask" : "last") : "dark"; S.i = n; return S.at(t, dt); }, end: () => { V.current?.close(); V.current = null; },
    };
  };
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => { keepTable(now.current.d); }, []);
  // what one sees follows what one writes
  useEffect(() => { const t = setTimeout(() => void V.current?.name(pet), 240); return () => clearTimeout(t); }, [ready, pet]); useEffect(() => { V.current?.colour(d.hall); }, [ready, d.hall]);
  const sign = (k: number) => { const q = d.moments[k]; return q.src ? `${pics} ${q.src.length} ${q.src.slice(-30)}` : `${d.hall} ${q.title}`; }, signs = d.moments.map((_, k) => sign(k)), first = d.moments.findIndex((q) => q.src), arch = first < 0 ? `${d.hall} ${short(a) || A} ${her || B}` : signs[first], sky = `${d.hall} ${last}`;
  useEffect(() => { if (!ready) return; let here = true; const t = setTimeout(async () => { for (const k of [i, 0, 1, 2, 3, 4]) { if (step !== 1 && k !== i) break; if (L.done[k] === signs[k]) continue; const c = await inside(d, k); if (!here) return; L.done[k] = signs[k]; V.current?.show(k, c); await new Promise((q) => setTimeout(q, 40)); if (!here) return; } }, L.done[i] ? 240 : 10); return () => { here = false; clearTimeout(t); }; }, [ready, step === 1, i, signs.join("|")]);
  useEffect(() => { if (!ready || L.arch === arch) return; let here = true; const t = setTimeout(async () => { const c = first < 0 ? await pair(short(a) || A, her || B, d.hall) : await inside(d, first); if (here) { L.arch = arch; V.current?.arch(c); } }, L.arch ? 260 : 20); return () => { here = false; clearTimeout(t); }; }, [ready, arch]);
  useEffect(() => { if (!ready || !r.ring || L.sky === sky) return; let here = true; const t = setTimeout(async () => { const c = await worded(last, d.hall, 12); if (here) { L.sky = sky; V.current?.sky(c); } }, L.sky ? 260 : 10); return () => { here = false; clearTimeout(t); }; }, [ready, r.ring, sky]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d, tune)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n === 3 ? "puff" : "swing", .7); setStep(n); setSure(false); top.current?.closest(".wn-p")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("in"); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const q = await shareLink(`${a} left you a match, ${b}. It's dark in there:`, link); if (q !== "none") say(q === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${her}.`); };
  const copy = async () => { if (!link) return; play("tap"); kept(); say((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); to(n); }, choose = () => pick.current?.click();
  const touch = () => { const el = document.activeElement as HTMLElement | null; if (el?.matches("input,textarea")) { el.blur(); return; } if (step === 1) { play("ting", .4); setI((i + 1) % 5); } };
  const words = step === 2 ? (r.ring ? "" : last) : step === 3 ? `${pet}, it's dark in here.` : "";

  return <>
    <Window name="Make yours" class={`yr s${step}${r.ring ? " ring" : ""}`} make={make} over={<>{flat.value ? <Flat make={() => (step === 1 ? inside(d, i) : step === 2 ? (r.ring ? worded(last, d.hall, 12) : first < 0 ? love(d.hall) : inside(d, first)) : worded(pet, d.hall, 9))} of={`${step} ${pet} ${step === 1 ? signs[i] : step === 2 ? sky : d.hall}`} /> : <div class="yr-t" onClick={touch} />}{words && <div class={`yr-o say${step === 3 ? " up" : ""}`} key={step === 3 ? "d" : `l${d.why}`}><p dir="auto">{step === 3 ? words : <Words text={words} />}</p>{step === 3 && <small>{a || A} left you a match.</small>}</div>}</>}>
      <ul class="stp" ref={top}>{STEPS.map((s, k) => <li key={s} class={k === step ? "now" : k < step ? "past" : ""}><button type="button" aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button></li>)}</ul>
      <div class="yr-s" key={step}>
        {step === 0 && <>
          <h2>Who is it for?</h2><p>Two names are enough. Everything else already has a good first version.</p>
          <div class="yr-2"><label class="fld"><span>Your name</span><input class="in" value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={A} onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>Your person's name</span><input class="in" value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={B} onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <label class="fld"><span>What shines in the mirror</span><input class="in" value={d.pet} maxLength={MOST.pet} autocomplete="off" autocapitalize="words" placeholder={`${her || B}, or what you call them`} onInput={(e) => set({ pet: e.currentTarget.value })} /></label>
          <div class="yr-h" role="radiogroup" aria-label="Which hall">{HALLS.map((h, k) => <button key={h.name} type="button" role="radio" aria-checked={d.hall === k} onClick={() => { if (d.hall === k) return; play("turn", .6); set({ hall: k }); }}><i class={h.name.toLowerCase()} /><b>{h.name}</b></button>)}</div>
          <div class="cps yr-y" role="group" aria-label="What it is for">{REASONS.map((q, k) => <button key={q.label} type="button" aria-pressed={d.why === k} onClick={() => { if (d.why === k) return; play("tap"); setD(reason(d, k)); }}>{q.label}</button>)}</div>
          <p class="yr-l" key={d.why}>{r.line}.</p>
        </>}
        {step === 1 && <>
          <h2>Five pictures between two mirrors</h2><p>{pics ? "The photos travel inside the link. Nothing is uploaded anywhere." : "Up to three can be photos. The others are written with light."}</p>
          <div class="yr-r" role="radiogroup" aria-label="Which picture">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Picture ${k + 1}: ${q.src ? "a photo" : q.title.trim() || r.moments[k][0]}`} onClick={() => { if (i === k) return; play("ting", .5); setI(k); }}>{q.src ? <img src={q.src} alt="" /> : <span>{k + 1}</span>}</button>)}</div>
          <div class="duo">{f.src ? <><button class="bt" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="bt" type="button" onClick={choose}><I n="image" s={20} />Swap it</button></> : <button class="bt" type="button" disabled={pics >= MOST.pics} onClick={choose}><I n="image" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Hang a photo here"}</button>}</div>
          {!f.src && <label class="fld"><span>What the light writes</span><input class="in" value={f.title} maxLength={MOST.title} placeholder={r.moments[i][0]} onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>}
          <label class="fld"><span>What you say about it</span><input class="in" value={f.text} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
          <input ref={pick} class="unseen" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
        </>}
        {step === 2 && <>
          <label class="fld"><span>{r.ring ? "What stands between the mirrors, without an end" : "The last thing you say, when the sun comes in"}</span><input class="in" value={d.last} maxLength={MOST.last} placeholder={r.last} onInput={(e) => set({ last: e.currentTarget.value }, "last")} /></label>
          <div class="yr-p"><p>{b || B},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="by">{a || A}</p></div><p class="yr-f">It arrives in mirror writing, with a silver mirror to read it.</p>
          <label class="fld"><span>Your song</span><input class="in" value={d.tune} maxLength={200} autocomplete="off" autocapitalize="off" spellcheck={false} inputMode="url" placeholder="Paste a YouTube link" onInput={(e) => set({ tune: e.currentTarget.value })} /></label>
          <p class="yr-f" role="status">{!d.tune.trim() ? "Without one, a small music box plays." : tune ? "Got it. It plays all the way." : "That's not a YouTube link yet."}</p>
        </>}
        {step === 3 && (ok ? <>
          <h2>This is what {her} sees first</h2>
          <p>{link ? "Watch it once yourself, then send it. The names, the words and the photos are all inside the link." : code ? "Put this website online first, then it can travel as a link. You can already watch it here." : "Hanging up the mirrors\u2026"}</p>
          <button class={`bt w${link ? "" : " go"}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
          {link && <button class="bt w go" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {her}</button>}
          {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
          {qr && codes && <Code text={link!} label={`A code that opens it for ${b}`} />}
        </> : <><h2>Almost there</h2><p>The mirror still needs {!a && !b ? "your names" : !a ? "your name" : "the name of your person"}.</p><button class="bt w go" type="button" onClick={() => to(0)}>Write it down</button></>)}
      </div>
      {step === 3 && <div class="lns">{sure ? <><button class="ln" type="button" onClick={() => take(start())}>Yes, start over</button><button class="ln" type="button" onClick={() => setSure(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setSure(true); }}>Start a new one</button>}</div>}
      {(step === 0 || step === 3) && list.length > 0 && <div class="yr-m"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" class="bt" onClick={() => take(q, 3)}><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="mi" type="button" aria-label={`Forget the one for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      {step < 3 && <div class={step ? "duo yr-n" : "yr-n"}>{step > 0 && <button class="bt" type="button" onClick={() => to(step - 1)}>Back</button>}<button class={`bt go${step ? "" : " w"}`} type="button" onClick={() => to(step + 1)}>{["The five pictures", "The letter", "Finish it"][step]}<I n="next" s={20} /></button></div>}
    </Window>
    {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
  </>;
}
