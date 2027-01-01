import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { device, say, shiver } from "../app/state";
import { decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { copyText, shareLink } from "../lib/share";
import { Words } from "../story/Screen";
import { without } from "../world/lettering";
import { PAINTS, repaint } from "../world/wood";
import { canvas } from "./draw";
import { Window } from "./parts";
import { guest, look as watch, returned } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, type Draft, type Piece } from "./yours/draft";
import { smooth } from "./yours/print";
import { MOST, pack, picBlob, short, siteLink, tuneOf } from "./yours/site";
import { Sample, type What } from "./yours/table";
import { DOLLS, KINDS, painted, shot, type Kind, type Pair } from "./yours/toys";
import { REASONS } from "./yours/words";

/* Here somebody sets the same table for somebody else, in four small steps, and sees at once what they do: the name is sawn out of
   wood, two dolls step onto the stage, and everything that is still missing is played by toys. */
const STEPS = ["Names", "Pictures", "Letter", "Send"], LOOK: What[] = ["name", "pics", "last", "first"], A = "Kabir", B = "Anvi";
/** which dot will be missing in this name */
const DOT = { bindu: "There's a bindu in it. Perfect: that will be the piece that's missing.", i: "The dot on its i will be the piece that's missing.", stop: "No dot in it? Then it's the full stop behind it." };
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}
/** the two dolls in one of their scenes. after: what stood on the table has to come back */
async function toys(kind: Kind, pair: Pair, after?: () => void): Promise<HTMLCanvasElement> { const b = flat.value ? null : await shot(kind, pair, after).catch(() => null); if (!b) return painted(kind, pair); const im = await decode(b), [c, g] = canvas(im.width, im.height); g.drawImage(im, 0, 0); if ("close" in im) im.close(); return c; }
/** the photo as it will arrive, or the two dolls */
const inside = async (d: Draft, i: number, after?: () => void) => { const f = d.moments[i], p = f.src && (await small(d))[i]; return p ? smooth(picBlob(p), 640) : toys(f.kind, d.pair, after); };
const tiny = (c: HTMLCanvasElement) => { const [q, g] = canvas(150, 200); g.drawImage(c, 0, 0, 150, 200); return q.toDataURL("image/jpeg", .8); };
/** what the window shows where nothing can be built */
function Flat({ make, of }: { make: () => Promise<HTMLCanvasElement>; of: string }) { const el = useRef<HTMLDivElement>(null); useEffect(() => { let here = true; const t = setTimeout(async () => { const c = await make(); if (here) el.current?.replaceChildren(c); }, 120); return () => { here = false; clearTimeout(t); }; }, [of]); return <div class="yr-w" ref={el} />; }

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(() => (returned() ? 3 : 0)), [i, setI] = useState(0), [crop, setCrop] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [sure, setSure] = useState(false), [mini, setMini] = useState(["", "", "", "", ""]);
  const V = useRef<Sample | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLUListElement>(null), said = useRef<HTMLDivElement>(null), now = useRef(d), down = useRef<[number, number] | null>(null), L = useRef({ done: ["", "", "", "", ""], end: "" }).current; now.current = d;
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), tune = tuneOf(d.tune), her = short(b), pet = d.pet.trim() || her || B, sign = d.sign.trim() || pet, r = REASONS[d.why], last = d.last.trim() || r.last;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);

  const make = () => { if (!home.value) return null; const S = (V.current = new Sample(d.pair, guest?.site.paint ?? 0)); S.heard = play; S.what = LOOK[step]; S.i = i; repaint(d.paint); S.write(sign); if (import.meta.env.DEV) Object.assign(window, { __yr: S }); return S; };
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => { keepTable(now.current); repaint(guest?.site.paint ?? 0); }, []);
  // what one sees follows what one writes
  const first = useRef(true); useEffect(() => { if (first.current) return; const t = setTimeout(() => V.current?.write(sign), 260); return () => clearTimeout(t); }, [sign]); useEffect(() => { if (first.current) return; if (V.current) V.current.box(d.paint); else repaint(d.paint); }, [d.paint]); useEffect(() => { if (!first.current) V.current?.swap(d.pair); first.current = false; }, [d.pair]);
  useEffect(() => { const S = V.current; if (S) { S.what = LOOK[step]; S.i = i; } }, [step, i]);
  useLayoutEffect(() => { const e = said.current, S = V.current; if (!S) return; if (!e) { S.words = 0; return; } const look = () => { S.words = e.offsetTop + e.offsetHeight + 4; }; look(); const o = new ResizeObserver(look); o.observe(e); return () => o.disconnect(); }, [step]);
  // the pictures are taken one after the other, the one that is looked at first
  const of = (k: number) => { const q = d.moments[k]; return q.src ? `${pics} ${q.src.length} ${q.src.slice(-30)}` : `${q.kind} ${d.pair} ${d.paint}`; }, signs = d.moments.map((_, k) => of(k)), one = d.moments.findIndex((q) => q.src), end = one >= 0 ? signs[one] : `${d.why === 5 ? d.moments[4].kind : "both"} ${d.pair} ${d.paint}`, notes = d.moments.map((q) => q.text.trim());
  useEffect(() => { if (step !== 1) return; let here = true; const t = setTimeout(async () => { for (const k of [i, 0, 1, 2, 3, 4]) { const key = `${signs[k]} ${notes[k]}`; if (L.done[k] === key) continue; const c = await inside(d, k, V.current?.again); if (!here) return; L.done[k] = key; V.current?.show(k, c, notes[k]); if (!d.moments[k].src) { const s = tiny(c); setMini((m) => (m[k] === s ? m : m.map((q, n) => (n === k ? s : q)))); } await new Promise((q) => setTimeout(q, 40)); if (!here) return; } }, L.done[i] ? 260 : 30); return () => { here = false; clearTimeout(t); }; }, [step === 1, i, signs.join("|"), notes.join("|")]);
  useEffect(() => { if (step !== 2 || L.end === end) return; let here = true; const t = setTimeout(async () => { const c = one >= 0 ? await inside(d, one) : await toys(d.why === 5 ? d.moments[4].kind : "both", d.pair, V.current?.again); if (here) { L.end = end; V.current?.end_(c); } }, 20); return () => { here = false; clearTimeout(t); }; }, [step === 2, end]);
  // while somebody is still thinking about the names, the first two scenes are already photographed
  useEffect(() => { if (step !== 0 || flat.value) return; const t = setTimeout(async () => { for (const q of d.moments.slice(0, 2)) if (!q.src) await shot(q.kind, d.pair, V.current?.again).catch(() => null); }, 1500); return () => clearTimeout(t); }, [step, d.pair, d.paint, d.why]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d, tune)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play("page", .7); setStep(n); setSure(false); (document.activeElement as HTMLElement | null)?.blur?.(); top.current?.closest(".wn-p")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("whole"); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const q = await shareLink(`I left you a dot, ${b}. Find out where it belongs:`, link); if (q !== "none") say(q === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${her}.`); };
  const copy = async () => { if (!link) return; play("tap"); kept(); say((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); to(n); }, choose = () => pick.current?.click();
  const doll = (w: 0 | 1) => { if (shiver.value) buzz(6); set({ pair: d.pair.map((n, k) => (k === w ? (n + 1) % DOLLS.length : n)) as Pair }); }, scene = () => { play("switch"); const q = KINDS.indexOf(f.kind); let n = (q + 1) % KINDS.length; for (let k = 0; k < KINDS.length && d.moments.some((m, j) => j !== i && !m.src && m.kind === KINDS[n]); k++) n = (n + 1) % KINDS.length; piece({ kind: KINDS[n] }, `k${i}`); };
  const up = (e: PointerEvent) => { const s = down.current; down.current = null; if (!s) return; const el = document.activeElement as HTMLElement | null; if (el?.matches("input,textarea")) el.blur(); const dx = e.clientX - s[0]; if (step === 1 && Math.abs(dx) > 34) { const n = Math.max(0, Math.min(4, i - Math.sign(dx))); if (n !== i) { play("tap", .7); setI(n); } return; } if (Math.hypot(dx, e.clientY - s[1]) > 14) return; const hit = V.current?.tap((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); if (!hit) return; if ("doll" in hit) doll(hit.doll); else { play("tap", .7); setI(hit.pic); } };
  const words = step === 2 ? last : step === 3 ? `${pet}, it's just a dot` : "";

  return <>
    <Window name="Make yours" class={`yr s${step}`} make={make} over={<>{flat.value ? <Flat make={() => (step === 1 ? inside(d, i) : step === 2 && one >= 0 ? inside(d, one) : toys(step === 2 && d.why === 5 ? d.moments[4].kind : "both", d.pair))} of={`${step} ${step === 1 ? signs[i] : end}`} /> : <div class="yr-t" onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }} onPointerUp={up} onPointerCancel={() => { down.current = null; }} />}{words && <div class="yr-o say" ref={said} key={step === 3 ? "f" : `l${d.why}`}><p dir="auto">{step === 3 ? words : <Words text={words} />}</p>{step === 3 && <small>{a || A} left it here for you</small>}</div>}</>}>
      <ul class="stp" ref={top}>{STEPS.map((s, k) => <li key={s} class={k === step ? "now" : k < step ? "past" : ""}><button type="button" aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><i />{s}</button></li>)}</ul>
      <div class="yr-s" key={step}>
        {step === 0 && <>
          <h2>Who is it for?</h2><p>Two names are enough. Everything else already has a good first version.</p>
          <div class="yr-2"><label class="fld"><span>Your name</span><input class="in" value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={A} onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>Your person's name</span><input class="in" value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder={B} onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <div class="duo yr-d"><button class="bt" type="button" aria-label={`Another doll for ${her || B}. Now: ${DOLLS[d.pair[0]].name}`} onClick={() => doll(0)}><I n="again" s={19} />{her || B}'s doll</button><button class="bt" type="button" aria-label={`Another doll for you. Now: ${DOLLS[d.pair[1]].name}`} onClick={() => doll(1)}><I n="again" s={19} />Your doll</button></div>
          <div class="yr-2"><label class="fld"><span>What you call them</span><input class="in" value={d.pet} maxLength={MOST.pet} autocomplete="off" autocapitalize="words" placeholder={her || B} onInput={(e) => set({ pet: e.currentTarget.value })} /></label><label class="fld"><span>In wooden letters</span><input class="in" value={d.sign} maxLength={MOST.sign} autocomplete="off" autocapitalize="words" placeholder={pet} onInput={(e) => set({ sign: e.currentTarget.value })} /></label></div>
          <p class="yr-f" role="status">{DOT[without(sign).kind]} Any script works.</p>
          <div class="yr-b" role="radiogroup" aria-label="Which box of paint">{PAINTS.map((q, k) => <button key={q.name} type="button" role="radio" aria-checked={d.paint === k} onClick={() => { if (d.paint === k) return; play("switch"); set({ paint: k }); }}><i>{[10, 0, 6, 4].map((n) => <u key={n} style={{ "--c": `#${q.sticks[n]}` }} />)}</i><b>{q.name}</b></button>)}</div>
          <div class="cps yr-y" role="group" aria-label="What it is for">{REASONS.map((q, k) => <button key={q.label} type="button" aria-pressed={d.why === k} onClick={() => { if (d.why === k) return; play("tap"); setD(reason(d, k)); }}>{q.label}</button>)}</div>
          <p class="yr-l" key={d.why}>{r.line}.</p>
        </>}
        {step === 1 && <>
          <h2>Five pictures on the way</h2><p>{pics ? "The photos travel inside the link. Nothing is uploaded anywhere." : "Up to three can be photos of you two. In the others, your dolls stand in for you."}</p>
          <div class="yr-r" role="radiogroup" aria-label="Which picture">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Picture ${k + 1}: ${q.src ? "a photo" : "your dolls"}`} onClick={() => { if (i === k) return; play("tap", .7); setI(k); }}>{q.src || mini[k] ? <img src={q.src || mini[k]} alt="" /> : <span>{k + 1}</span>}</button>)}</div>
          <div class="duo">{f.src ? <><button class="bt" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="bt" type="button" onClick={choose}><I n="image" s={20} />Swap it</button></> : <><button class="bt" type="button" onClick={scene}><I n="again" s={19} />Other scene</button><button class="bt" type="button" disabled={pics >= MOST.pics} onClick={choose}><I n="image" s={20} />{pics >= MOST.pics ? "Three are in" : "Your photo"}</button></>}</div>
          <label class="fld"><span>What you write below it</span><input class="in yr-h" value={f.text} maxLength={MOST.text} placeholder={r.moments[i][1]} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
          <input ref={pick} class="unseen" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
        </>}
        {step === 2 && <>
          <label class="fld"><span>What it says at the very end</span><input class="in" value={d.last} maxLength={MOST.last} placeholder={r.last} onInput={(e) => set({ last: e.currentTarget.value }, "last")} /></label>
          <div class="yr-p"><p>{b || B},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="by">{a || A}</p></div><p class="yr-f">It waits in an envelope that only a dot keeps shut. Six more letters come along.</p>
          <label class="fld"><span>Your song</span><input class="in" value={d.tune} maxLength={200} autocomplete="off" autocapitalize="off" spellcheck={false} inputMode="url" placeholder="Paste a YouTube link" onInput={(e) => set({ tune: e.currentTarget.value })} /></label>
          <p class="yr-f" role="status">{!d.tune.trim() ? "Without one, a small music box plays." : tune ? "Got it. It plays all the way." : "That's not a YouTube link yet."}</p>
        </>}
        {step === 3 && (ok ? <>
          <h2>This is what {her} sees first</h2>
          <p>{link ? "Watch it once yourself, then send it. The names, the words and the photos are all inside the link." : code ? "Put this website online first, then it can travel as a link. You can already watch it here." : "Letting the paint dry\u2026"}</p>
          <button class={`bt w${link ? "" : " go"}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
          {link && <button class="bt w go" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {her}</button>}
          {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
          {qr && codes && <Code text={link!} label={`A code that opens it for ${b}`} />}
        </> : <><h2>Almost there</h2><p>The carpenter still needs {!a && !b ? "your names" : !a ? "your name" : "the name of your person"}.</p><button class="bt w go" type="button" onClick={() => to(0)}>Write it down</button></>)}
      </div>
      {step === 3 && <div class="lns">{sure ? <><button class="ln" type="button" onClick={() => take(start())}>Yes, start over</button><button class="ln" type="button" onClick={() => setSure(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setSure(true); }}>Start a new one</button>}</div>}
      {(step === 0 || step === 3) && list.length > 0 && <div class="yr-m"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" class="bt" onClick={() => take(q, 3)}><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="kn" type="button" aria-label={`Forget the one for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
      {step < 3 && <div class={step ? "duo yr-n" : "yr-n"}>{step > 0 && <button class="bt" type="button" onClick={() => to(step - 1)}>Back</button>}<button class={`bt go${step ? "" : " w"}`} type="button" onClick={() => to(step + 1)}>{["The five pictures", "The letter", "Finish it"][step]}<I n="next" s={20} /></button></div>}
    </Window>
    {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
  </>;
}
