import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { air, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, say, shiver } from "../app/state";
import { buzz } from "../lib/haptic";
import { copyText, shareLink } from "../lib/share";
import { ease } from "../story/track";
import type { Hour } from "../world/garden";
import type { Box, Pane } from "../world/pane";
import { whenIs, type When } from "../home/when";
import { Hours } from "./Hours";
import { Window, type Free } from "./parts";
import { LIT, look as watch, returned } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, type Draft, type Piece } from "./yours/draft";
import { love, smooth, worded } from "./yours/print";
import { HOURS, MOST, pack, picBlob, short, siteLink, tuneOf } from "./yours/site";
import { Sample } from "./yours/view";
import { REASONS } from "./yours/words";

/* Here somebody sets up the same garden for somebody else, in four small steps. One looks through a wiped place in the window
   and sees at once what one does: the dew writes the name, the photo is in the drop, the sentence stands in the sky. In the end
   the glass is misted again, and a finger writes the name on it. That is where the other one will begin. */
const STEPS = ["Names", "Drops", "Letter", "Send"], A = "Rohan", B = "Priya", hourOf = (n: number): Hour => `leaf-${HOURS[n] ?? whenIs()}`;
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}
/** what is in a drop: the photo as it will arrive, or the words a finger writes */
const inside = async (d: Draft, i: number) => { const f = d.moments[i], p = f.src && (await small(d))[i]; return p ? smooth(picBlob(p), 640) : worded(f.title.trim() || " ", LIT[i], 3 + i); };
/** what the window shows where nothing can be filmed */
function Flat({ d, step, i, name }: { d: Draft; step: number; i: number; name: string }) {
  const el = useRef<HTMLDivElement>(null), f = d.moments[i]; useEffect(() => { let here = true; const t = setTimeout(async () => { const c = step === 1 ? await inside(d, i) : await worded(name, (HOURS[d.hour] ?? whenIs()) as When, 9); if (here) el.current?.replaceChildren(c); }, 90); return () => { here = false; clearTimeout(t); }; }, [step === 1, name, d.hour, f.src, f.title]);
  return <div class="yr-w" ref={el} />;
}

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(() => (returned() ? 3 : 0)), [i, setI] = useState(0), [crop, setCrop] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [sure, setSure] = useState(false), [ready, setReady] = useState(false);
  const V = useRef<Sample | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLUListElement>(null), now = useRef({ d, step, name: "" }), L = useRef({ open: 0, wrote: 0, free: [0, 0, 0, 0] as Free, hole: null as Box | null, on: "" as string, seen: -1 }).current;
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), tune = tuneOf(d.tune), her = short(b), pet = d.pet.trim() || her || B, r = REASONS[d.why]; now.current = { d, step, name: pet };
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);

  /** which place of the window has been wiped */
  const place = (): Box => { const [t, l, x, y] = L.free, m = innerWidth < 700 ? 12 : 26; return { x: x + m, y: t + 2, w: innerWidth - x - y - 2 * m, h: innerHeight - t - l - 12 }; };
  /** the finger that writes the name in the end */
  const write = (p: Pane, k: number) => { const q = place(), n = now.current.name, g = document.createElement("canvas").getContext("2d")!; g.font = "100px Line"; const wide = Math.max(1, g.measureText(n).width) / 100, px = Math.min((q.w * .78) / wide, q.h * .48, 190); p.words(n, "Line", px, q.x + (q.w - wide * px) / 2, q.y + q.h / 2 + px * .30, k); return [q.x + (q.w - wide * px) / 2, q.x + (q.w + wide * px) / 2, q.y + q.h / 2 - px * .5, q.y + q.h / 2 + px * .62]; };
  const make = () => {
    const S = V.current ?? (home.value ? new Sample(air, film, home.value, now.current.name, hourOf(now.current.d.hour)) : null); V.current = S; setReady(true); if (import.meta.env.DEV) Object.assign(window, { __yr: { S, L } });
    return {
      lay: (p: Pane, free: Free) => { L.free = free; const q = (L.hole = place()); if (S) S.box = [q.x / innerWidth, q.y / innerHeight, (q.x + q.w) / innerWidth, (q.y + q.h) / innerHeight]; if (L.wrote > 0) { p.mistIn({ x: q.x - 40, y: q.y, w: q.w + 80, h: q.h }); L.wrote = .001; } },
      tick: (p: Pane, _t: number, dt: number, q: number) => {
        // another view needs the mist for a moment; in the end it stays
        const { step: s, d: e } = now.current, want = s === 3 ? "" : s === 2 && REASONS[e.why].ring ? "ring" : "leaf", slow = calm.value; if (L.on !== want && L.open <= .001) { L.on = want; if (S) S.ring = want === "ring"; p.u.uClear.value.y = 1 + q * 1.7; } const go = q > .7 && L.on === want && want && L.wrote <= 0 ? 1 : 0; L.open = Math.min(1, Math.max(0, L.open + (go ? dt / (slow ? .3 : .95) : -dt / (slow ? .2 : .42)))); if (S) S.what = s === 1 ? "drop" : s === 2 ? "last" : "name";
        const h = L.hole; p.dry(h, L.open >= 1 ? 1 : L.open * L.open * (3 - 2 * L.open)); if (!h) return;
        if (s === 3 && L.open <= 0) { if (L.wrote < 1 && document.fonts.check("40px Line")) { if (L.wrote <= 0) play("wipe", .5); L.wrote = Math.min(1, L.wrote + dt / (slow ? .2 : .85)); const [x0, x1, y0, y1] = write(p, ease.both(L.wrote) * .5 + L.wrote * .5); if (L.wrote >= 1 && !slow) for (const [x, y] of p.low(x0, x1, y0, y1, 5)) p.run(x, y + 1, 2.2 + Math.random() * 1.6, .2 + Math.random(), 14 + Math.random() * h.h * .22); } }
        else if (s !== 3 && L.wrote > 0) { p.mistIn({ x: h.x - 40, y: h.y, w: h.w + 80, h: h.h + 20 }); p.runs = []; L.wrote = 0; }
      },
      scene: (t: number, dt: number) => (S && (L.open > 0 || now.current.step !== 3) ? S.at(t, dt) : null), end: () => { V.current?.close(); V.current = null; },
    };
  };
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => { keepTable(now.current.d); }, []);
  // what one sees follows what one writes
  useEffect(() => { const t = setTimeout(() => V.current?.name(pet), 240); return () => clearTimeout(t); }, [ready, pet]); useEffect(() => { V.current?.hour(hourOf(d.hour)); }, [ready, d.hour]);
  useEffect(() => { if (!ready || flat.value) return; let here = true; const t = setTimeout(async () => { const c = await inside(d, i); if (here) V.current?.show(c); }, L.seen === i ? 260 : 10); L.seen = i; return () => { here = false; clearTimeout(t); }; }, [ready, i, f.src, f.src ? pics : 0, f.src ? "" : f.title]);
  useEffect(() => { if (!ready || flat.value || !r.ring) return; let here = true; void (async () => { const p = (await small(d)).find((q) => q), c = p ? await smooth(picBlob(p), 640) : await love("rise"); if (here) V.current?.sky(c); })(); return () => { here = false; }; }, [ready, r, d.moments.map((q) => q.src.length).join()]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d, tune)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n > step ? "wipe" : "tap", .7); setStep(n); setSure(false); top.current?.closest(".wn-p")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("in"); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const q = await shareLink(`${a} wrote your name on a misted window, ${b}. Wipe it clear:`, link); if (q !== "none") say(q === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${her}.`); };
  const copy = async () => { if (!link) return; play("tap"); kept(); say((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); L.seen = -1; to(n); }, choose = () => pick.current?.click();
  const touch = () => { (document.activeElement as HTMLElement | null)?.blur?.(); if (step === 1) { V.current?.tap(); play("plink", .8); if (shiver.value) buzz(8); } };

  return <>
    <Window name="Make yours" class={`yr s${step}${r.ring ? " ring" : ""}`} make={make} over={<>{flat.value ? <Flat d={d} step={step} i={i} name={pet} /> : <div class="yr-t" onPointerDown={touch} />}{step === 2 && <p class="yr-o" key={`${d.why}`}>{d.last.trim() || r.last}</p>}</>}>
      <ul class="stp" ref={top}>{STEPS.map((s, k) => <li key={s} class={k === step ? "now" : k < step ? "past" : ""}><button type="button" aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button></li>)}</ul>
      <div class="yr-s" key={step}>
        {step === 0 && <>
          <h2>Who is it for?</h2><p>Two names are enough. Everything else has a good first version already.</p>
          <div class="yr-2"><label class="fld"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={A} onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>Your person's name</span><input value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={B} onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <label class="fld"><span>What the dew should write</span><input value={d.pet} maxLength={MOST.pet} autocomplete="off" autocapitalize="words" placeholder={`${her || B}, or what you call them`} onInput={(e) => set({ pet: e.currentTarget.value })} /></label>
          <div class="cps yr-y" role="group" aria-label="What it is for">{REASONS.map((q, k) => <button key={q.label} type="button" aria-pressed={d.why === k} onClick={() => { if (d.why === k) return; play("tap"); setD(reason(d, k)); }}>{q.label}</button>)}</div>
          <p class="yr-l" key={d.why}>{r.line}.</p>
          <Hours label="In their garden it is" now={HOURS[d.hour]} pick={(w) => set({ hour: Math.max(0, HOURS.indexOf(w)) })} />
        </>}
        {step === 1 && <>
          <h2>Five drops for the web</h2><p>{pics ? "The photos travel inside the link. Nothing is uploaded anywhere." : "Up to three can hold a photo. The others hold what a finger writes."}</p>
          <div class="yr-r" role="radiogroup" aria-label="Which drop">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Drop ${k + 1}: ${q.src ? "a photo" : q.title.trim() || r.moments[k][0]}`} class={LIT[k]} onClick={() => { if (i === k) return; play("plink", .7); setI(k); }}>{q.src ? <img src={q.src} alt="" /> : <span>{k + 1}</span>}</button>)}</div>
          <div class="duo">{f.src ? <><button class="bt" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="bt" type="button" onClick={choose}><I n="image" s={20} />Swap it</button></> : <button class="bt" type="button" disabled={pics >= MOST.pics} onClick={choose}><I n="image" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Put a photo in it"}</button>}</div>
          {!f.src && <label class="fld"><span>What the finger writes</span><input value={f.title} maxLength={MOST.title} placeholder={r.moments[i][0]} onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>}
          <label class="fld"><span>What you say about it</span><input value={f.text} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
          <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
        </>}
        {step === 2 && <>
          <label class="fld"><span>{r.ring ? "What stands under the ring in the sky" : "The last thing you say, when the sun is up"}</span><input value={d.last} maxLength={MOST.last} placeholder={r.last} onInput={(e) => set({ last: e.currentTarget.value }, "last")} /></label>
          <div class="tg yr-p"><p>Dear {pet},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="lt-s">{a || A}</p></div>
          <label class="fld"><span>Your song</span><input value={d.tune} maxLength={200} autocomplete="off" autocapitalize="off" spellcheck={false} inputMode="url" placeholder="Paste a YouTube link" onInput={(e) => set({ tune: e.currentTarget.value })} /></label>
          <p class="yr-f" role="status">{!d.tune.trim() ? "Without one, a small music box plays." : tune ? "Got it. It plays all the way." : "That's not a YouTube link yet."}</p>
        </>}
        {step === 3 && (ok ? <>
          <h2>This is what {her} sees first</h2>
          <p>{link ? "Watch it once yourself, then send it. The names, the words and the photos are all inside the link." : code ? "Put this website online first, then it can travel as a link. You can already watch it here." : "Breathing on the glass\u2026"}</p>
          <button class={`bt w${link ? "" : " go"}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
          {link && <button class="bt w go" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {her}</button>}
          {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
          {qr && codes && <Code text={link!} label={`A code that opens it for ${b}`} />}
        </> : <><h2>Almost there</h2><p>The glass still needs {!a && !b ? "your names" : !a ? "your name" : "the name of your person"}.</p><button class="bt w go" type="button" onClick={() => to(0)}>Write it down</button></>)}
      </div>
      {step === 3 && <div class="lns">{sure ? <><button class="ln" type="button" onClick={() => take(start())}>Yes, wipe everything</button><button class="ln" type="button" onClick={() => setSure(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setSure(true); }}>Start a new one</button>}</div>}
      {(step === 0 || step === 3) && list.length > 0 && <div class="yr-m"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" class="bt" onClick={() => take(q, 3)}><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="dr" type="button" aria-label={`Forget the one for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      {step < 3 && <div class={step ? "duo yr-n" : "yr-n"}>{step > 0 && <button class="bt" type="button" onClick={() => to(step - 1)}>Back</button>}<button class={`bt go${step ? "" : " w"}`} type="button" onClick={() => to(step + 1)}>{["The five drops", "The letter", "Finish it"][step]}<I n="next" s={20} /></button></div>}
    </Window>
    {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
  </>;
}
