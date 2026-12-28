import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { air, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { device, say, shiver } from "../app/state";
import { Bench, type Suit, type What } from "../home/bench";
import { buzz } from "../lib/haptic";
import { copyText, shareLink } from "../lib/share";
import { lined } from "../world/chain";
import { domino } from "../world/faces";
import { glaze, paper, ready as fonts } from "./draw";
import { Window } from "./parts";
import { look as watch, short } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, type Draft, type Piece } from "./yours/draft";
import { coats, dyes, LOOKS, main, wears } from "./yours/look";
import { pair, smooth, tiled, worded } from "./yours/print";
import { MOST, pack, picBlob, said, siteLink, tuneOf } from "./yours/site";
import { REASONS } from "./yours/words";

/* Here somebody sets up the same desert for somebody else, in five small steps. Everything has a good first version already,
   and what one does can be seen at once: on the two tiles, on the thirteen, or in a picture out of 22,000. */
const STEPS = ["Names", "Words", "Photos", "Letter", "Send"], WHAT: What[] = ["names", "chain", "tiles", "held", "sun"], A = "Rohan", B = "Priya";
const SUITS = LOOKS.map((_, k): Suit => ({ wear: wears[k], dyes: dyes[k], coats: coats[k] }));
/** two that lean on each other, and the colours of everything around them */
const Mini = ({ k }: { k: number }) => { const i = k in LOOKS ? k : 0, w = wears[i]; return <svg class="yr-i" viewBox="0 0 60 50" aria-hidden="true"><rect x="-4.200" y="-33" width="8.400" height="33" rx="1.900" transform="translate(16.500 36.500) rotate(20.500)" fill={w.a} /><rect x="-4.200" y="-33" width="8.400" height="33" rx="1.900" transform="translate(43.500 36.500) rotate(-20.500)" fill={w.b} /><path d="M30 34.500s-5.600-3.500-5.600-7.100a3 3 0 015.600-1.700 3 3 0 015.600 1.700c0 3.600-5.600 7.100-5.600 7.100z" fill={w.gold} />{main(i).map((c, n) => <rect key={n} x={7.500 + n * 9.200} y="41" width="8" height="6.500" rx="1.200" fill={c} />)}</svg>; };
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}
/** what the tiles write when they lie: the photo, or the words */
const written = async (f: Piece, i: number, look: number, pics: number) => { const p = f.src && (await small(f.src, pics)); return p ? smooth(picBlob(p), 560) : worded(f.title.trim() || " ", i, { dyes: dyes[look], field: wears[look].field }); };
/** what the window shows where there is no 3D */
function Flat({ d, step, i, w }: { d: Draft; step: number; i: number; w: number }) {
  const el = useRef<HTMLDivElement>(null), a = d.a.trim() || A, b = d.b.trim() || B, f = d.moments[i], word = w ? d.chain[w - 1] : "hi";
  useEffect(() => { let here = true; const t = setTimeout(async () => { await fonts(); const s = wears[d.look]; let c: HTMLCanvasElement; if (step === 1) { const q = coats[d.look][w], [k, g] = paper(440, 440 / .52); glaze(g, 0, 0, k.width, k.height, 20, q.base); g.drawImage(domino(440, k.height, { lines: lined(word), ink: q.ink, n: w + 1, heart: w === 12 }), 0, 0); c = k; } else if (step === 2) c = tiled(await written(f, i, d.look, photosIn(d)), 760, f.src ? 125 : 49, f.src ? .42 : 0); else c = await pair({ a, b, c: [s.a, s.b], ink: s.gold }, 640); if (here) el.current?.replaceChildren(c); }, 90); return () => { here = false; clearTimeout(t); }; }, [step, a, b, d.look, word, w, f.src, f.title]);
  return <div class={`yr-w${step === 3 ? " up" : ""}`} ref={el} />;
}

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(0), [i, setI] = useState(0), [w, setW] = useState(1), [crop, setCrop] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [sure, setSure] = useState(false), [ready, setReady] = useState(false);
  const M = useRef<Bench | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLUListElement>(null), now = useRef(d), x = useRef<[number, number, number] | null>(null), box = useRef<[number, number, number, number]>([84, 380, 0, 0]), seen = useRef(-1);
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), tune = tuneOf(d.tune), her = short(b), r = REASONS[d.why]; now.current = d;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);
  const free = () => { const m = M.current, q = box.current; if (m) m.free = [q[0], q[1] + (m.what === "held" ? 62 : 0), q[2], q[3]]; };
  const make = () => {
    if (flat.value || !home.value) return null; const q = now.current, m = (M.current = new Bench(air, film, q.a.trim() || A, q.b.trim() || B, SUITS[q.look])); if (import.meta.env.DEV) Object.assign(window, { __bench: m }); m.say(["hi", ...q.chain]);
    m.told = (s) => { if (s === "fall") play("topple", .9); else if (s === "lies") { play("place", .8); if (shiver.value) buzz(12); } else if (s === "hold") { play("hold", .55); if (shiver.value) buzz([24, 40, 12]); } else play("light", .7); };
    setReady(true); return { show: (t: number, dt: number) => m.at(t, dt), look: (q: [number, number, number, number]) => { box.current = q; free(); }, end: () => { M.current = null; m.close(); } };
  };
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => { keepTable(now.current); }, []);
  // what stands up there: the two with their names, the thirteen, a picture, the two together, the sun
  useEffect(() => { const m = M.current; if (!m) return; m.what = WHAT[step]; free(); if (step !== 2) seen.current = -1; }, [ready, step]);
  useEffect(() => { const t = setTimeout(() => M.current?.name(a || A, b || B), 110); return () => clearTimeout(t); }, [a, b]);
  useEffect(() => { M.current?.wear(SUITS[d.look]); }, [ready, d.look]);
  useEffect(() => { const m = M.current; if (m) m.tile = w; }, [ready, w]); useEffect(() => { const t = setTimeout(() => M.current?.say(["hi", ...d.chain]), 130); return () => clearTimeout(t); }, [d.chain]);
  useEffect(() => { if (!ready || step !== 2) return; let here = true; const same = seen.current === i, t = setTimeout(async () => { const c = await written(f, i, d.look, pics); if (!here || !M.current) return; M.current.show(c, same && !f.src); seen.current = i; }, same ? 150 : 10); return () => { here = false; clearTimeout(t); }; }, [ready, step, i, f.src, f.title, d.look, f.src ? pics : 0]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d, tune)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n > step ? "topple" : "tap", .8); setStep(n); setSure(false); top.current?.closest(".wn-p")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("rise"); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const q = await shareLink(`${a} set up 22,000 dominoes for you, ${b}. Give the first one a little push:`, link); if (q !== "none") say(q === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${her}.`); };
  const copy = async () => { if (!link) return; play("tap"); kept(); say((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); setW(1); seen.current = -1; to(n); }, choose = () => pick.current?.click(), walk = (n: number) => { const k = Math.max(0, Math.min(12, w + n)); if (k !== w) { play("hit", k * .9); setW(k); } };
  const turn = { onPointerDown: (e: PointerEvent) => { try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } x.current = [e.clientX, e.clientY, e.clientX]; (document.activeElement as HTMLElement | null)?.blur?.(); }, onPointerMove: (e: PointerEvent) => { const p = x.current; if (!p) return; if (step === 1) { const n = e.clientX - p[2]; if (Math.abs(n) > 54) { walk(n < 0 ? 1 : -1); p[2] = e.clientX; } } else M.current?.turn((e.clientX - p[0]) / Math.min(innerWidth, innerHeight), (e.clientY - p[1]) / innerHeight); p[0] = e.clientX; p[1] = e.clientY; }, onPointerUp: () => (x.current = null), onPointerCancel: () => (x.current = null) };
  const next = step < 4 && <div class="duo yr-n">{step > 0 && <button class="tl bt" type="button" onClick={() => to(step - 1)}>Back</button>}<button class="tl bt red" type="button" onClick={() => to(step + 1)}>{["The words", "The photos", "The letter", "Finish it"][step]}<I n="next" s={20} /></button></div>;

  return <>
    <Window name="Make yours" hue="rust" class="yr" make={make} over={<>{flat.value ? <Flat d={d} step={step} i={i} w={w} /> : <div class="yr-t" {...turn} />}{step === 3 && <p class="yr-o" key={d.last}>{d.last.trim() || r.last}</p>}</>}>
      <ul class="stp five" ref={top}>{STEPS.map((s, k) => <li key={s} class={k === step ? "now" : k < step ? "past" : ""}><button type="button" aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button></li>)}</ul>
      <div class="yr-s" key={step}>
        {step === 0 && <>
          <h2>Who fell for whom?</h2><p>Two names are enough. Everything else has a good first version already.</p>
          <div class="yr-2"><label class="fld l"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={A} onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld l"><span>Your person's name</span><input value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={B} onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <div class="cps yr-y" role="radiogroup" aria-label="What it is for">{REASONS.map((q, k) => <button key={q.label} type="button" role="radio" aria-checked={d.why === k} class={`tl${d.why === k ? " red" : ""}`} onClick={() => { if (d.why === k) return; play("tap"); setD(reason(d, k)); }}>{q.label}</button>)}</div>
          <p class="yr-l" key={d.why}>{r.line}.</p>
          <div class="yr-e" role="radiogroup" aria-label="Colours">{LOOKS.map((q, k) => <button key={q.name} type="button" role="radio" aria-checked={d.look === k} class={`tl${d.look === k ? " on" : ""}`} onClick={() => { if (d.look === k) return; play("switch"); set({ look: k }); }}><Mini k={k} />{q.name}</button>)}</div>
        </>}
        {step === 1 && <>
          <h2>What did you two write?</h2><p>Every tile is almost twice as tall as the one before. The last one is a tower.</p>
          <div class="yr-c" role="radiogroup" aria-label="Which tile">{["hi", ...d.chain].map((q, k) => <button key={k} type="button" role="radio" aria-checked={w === k} aria-label={`Tile ${k + 1}: ${said(q)}`} class={w === k ? "on" : ""} onClick={() => walk(k - w)}><i style={{ background: coats[d.look][k].base, height: `${16 + 42 * (k / 12) ** 1.35}px` }} /></button>)}</div>
          <div class="trio yr-3"><button type="button" class="tl rd" aria-label="The tile before" disabled={w === 0} onClick={() => walk(-1)}><I n="prev" /></button><label class="fld"><span class="sr">What is on tile {w + 1}</span>{w === 0 ? <input value="hi" disabled /> : <input key={w} value={said(d.chain[w - 1])} maxLength={MOST.word} autocomplete="off" placeholder={said(r.chain[w - 1])} onInput={(e) => { const v = e.currentTarget.value; set({ chain: d.chain.map((q, k) => (k === w - 1 ? v : q)) }, `w${w - 1}`); }} onBlur={(e) => { if (!e.currentTarget.value.trim()) set({ chain: d.chain.map((q, k) => (k === w - 1 ? r.chain[k] : q)), own: d.own.filter((q) => q !== `w${w - 1}`) }); }} />}</label><button type="button" class="tl rd" aria-label="The next tile" disabled={w === 12} onClick={() => walk(1)}><I n="next" /></button></div>
          <p class="nn">{w === 0 ? "This one stays. Everything starts with hi." : `Tile ${w + 1} of 13`}</p>
        </>}
        {step === 2 && <>
          <h2>Five things that fall into place</h2><p>{pics ? "22,000 tiles paint your photo. That's why it fits inside a link." : `Up to three can be photos. They never leave this ${device}, except inside the link you send.`}</p>
          <div class="yr-r" role="radiogroup" aria-label="Which one">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Number ${k + 1}: ${q.src ? "a photo" : q.title.trim() || r.moments[k][0]}`} class={`tl${i === k ? " on" : ""}`} onClick={() => { if (i === k) return; play("tap"); setI(k); }}>{q.src ? <img src={q.src} alt="" /> : <span style={{ background: main(d.look)[k] }}>{k + 1}</span>}</button>)}</div>
          <div class="duo">{f.src ? <><button class="tl bt" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="tl bt" type="button" onClick={choose}><I n="image" s={20} />Swap it</button></> : <button class="tl bt" type="button" disabled={pics >= MOST.pics} onClick={choose}><I n="image" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Put a photo here"}</button>}</div>
          {!f.src && <label class="fld l"><span>What the tiles write</span><input value={f.title} maxLength={MOST.title} placeholder={r.moments[i][0]} onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>}
          <label class="fld l"><span>What you say about it</span><input value={f.text} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
          <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
        </>}
        {step === 3 && <>
          <label class="fld l"><span>The last thing you say, when they hold each other</span><input value={d.last} maxLength={MOST.last} placeholder={r.last} onInput={(e) => set({ last: e.currentTarget.value }, "last")} /></label>
          <div class="tg yr-p"><p>Dear {b || B},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="lt-s">{a || A}</p></div>
          <label class="fld l"><span>Your song</span><input value={d.tune} maxLength={200} autocomplete="off" autocapitalize="off" spellcheck={false} inputMode="url" placeholder="Paste a YouTube link" onInput={(e) => set({ tune: e.currentTarget.value })} /></label>
          <p class="yr-f" role="status">{!d.tune.trim() ? "Without one, a small music box plays." : tune ? "Got it. It plays all the way." : "That's not a YouTube link yet."}</p>
        </>}
        {step === 4 && (ok ? <>
          <h2>Even the sun knows {her}</h2>
          <p>{link ? "Watch it once yourself, then send it. The names, the words and the photos are all inside the link." : code ? "Put this website online first, then it can travel as a link. You can already watch it here." : "Standing up the last tiles\u2026"}</p>
          <button class={`tl bt w${link ? "" : " red"}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
          {link && <button class="tl bt w red" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {her}</button>}
          {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
          {qr && codes && <Code text={link!} label={`A code that opens it for ${b}`} />}
        </> : <><h2>Almost there</h2><p>The two tiles still need {!a && !b ? "their names" : !a ? "your name" : "the name of your person"}.</p><button class="tl bt w red" type="button" onClick={() => to(0)}>Write it down</button></>)}
      </div>
      {step === 4 && <div class="lns">{sure ? <><button class="ln" type="button" onClick={() => take(start())}>Yes, clear everything</button><button class="ln" type="button" onClick={() => setSure(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setSure(true); }}>Start a new one</button>}</div>}
      {(step === 0 || step === 4) && list.length > 0 && <div class="yr-m"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" class="tl" onClick={() => take(q, 4)}><Mini k={q.look} /><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="tl rd" type="button" aria-label={`Forget the one for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      {next}
    </Window>
    {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
  </>;
}
