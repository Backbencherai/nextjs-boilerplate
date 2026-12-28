import { useEffect, useRef, useState } from "preact/hooks";
import * as camera from "../app/camera";
import { Code, CODE_MOST } from "../app/Code";
import { air, flat, home, way } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { device, say } from "../app/state";
import { Bench, type What } from "../home/bench";
import { url } from "../engine/assets";
import { copyText, shareLink } from "../lib/share";
import { Balloon, Window } from "./parts";
import { look as watch, short } from "./yours/become";
import { Crop } from "./yours/Crop";
import { built, dropBuilt, finish, keepBuilt, keepTable, photosIn, reason, small, start, table, type Draft, type Piece } from "./yours/draft";
import { MIXES, WALLS } from "./yours/look";
import { pair, printed, worded } from "./yours/print";
import { MOST, pack, picBlob, siteLink, tuneOf } from "./yours/site";
import { REASONS } from "./yours/words";

/* Here somebody makes a palace for somebody else, in five small steps. Everything has a good first version already, and what
   one does can be seen at once: on the door, on the walls, or on the photo that hangs in the sky. */
const STEPS = ["Names", "Colour", "Photos", "Words", "Send"], WHAT: What[] = ["door", "house", "card", "open", "house"];
const Dot = ({ c, children }: { c?: string; children?: string }) => <svg viewBox="0 0 30 40" aria-hidden="true"><path class="s" d="M15 32v8" /><path d="M15 2c8 0 12.500 6 12.500 12.500 0 8-6.500 14.500-11 17.500l1.500 2.500h-6l1.500-2.500c-4.500-3-11-9.500-11-17.500C2.500 8 7 2 15 2z" style={c ? { fill: c, stroke: c } : undefined} />{children && <text x="15" y="20.500" text-anchor="middle">{children}</text>}</svg>;
/** a small palace in the colours of the big one */
const Mini = ({ k }: { k: number }) => { const w = WALLS[k], p = w.paint, wall = p.wall ?? "#e88f80", door = p.door ?? "#157f86", L = { fill: "none", stroke: "#14306e", "stroke-width": 1.7, "stroke-linejoin": "round", "stroke-linecap": "round" } as const; return <svg viewBox="0 0 48 44" aria-hidden="true"><path d="M5 22h38v17H5z" fill={wall} /><path d="M15 22c0-6.500 9-7 9-13 0 6 9 6.500 9 13z" fill={p.dome ?? "#fff1e4"} /><path d="M6.500 22c0-3.500 3.500-4 3.500-7 0 3 3.500 3.500 3.500 7zM34.500 22c0-3.500 3.500-4 3.500-7 0 3 3.500 3.500 3.500 7z" fill={p.dome ?? "#fff1e4"} /><path d="M19.500 39v-7a4.500 4.500 0 019 0v7z" fill={door} /><path d="M9 27h4v5H9zM35 27h4v5h-4z" fill="#ffe9a8" /><path d="M24 9V5.500M15 22c0-6.500 9-7 9-13 0 6 9 6.500 9 13M6.500 22c0-3.500 3.500-4 3.500-7 0 3 3.500 3.500 3.500 7M34.500 22c0-3.500 3.500-4 3.500-7 0 3 3.500 3.500 3.500 7M5 22h38v17H5zM19.500 39v-7a4.500 4.500 0 019 0v7M3 39h42" {...L} /></svg>; };
/** seven balloons on one knot */
const Few = ({ k }: { k: number }) => { const m = MIXES[k].mix, at = [[24, 8.500], [14.500, 12], [33.500, 12], [19, 19], [29, 19], [10, 21], [38, 21]]; return <svg viewBox="0 0 48 44" aria-hidden="true">{at.map(([x, y]) => <path key={`${x}`} d={`M${x} ${y + 6}Q${(x + 24) / 2} ${y + 18} 24 42`} fill="none" stroke="#14306e" stroke-opacity=".45" stroke-width=".9" />)}{at.map(([x, y], i) => { const c = m[i % m.length][0]; return <g key={i}><ellipse cx={x} cy={y} rx="6.200" ry="7.300" fill={c} stroke="#14306e" stroke-opacity=".28" stroke-width=".8" /><ellipse cx={x - 2} cy={y - 2.700} rx="1.300" ry="2" fill="#fff" fill-opacity=".75" transform={`rotate(24 ${x - 2} ${y - 2.700})`} /></g>; })}</svg>; };
/** what the window shows where there is no 3D */
function Flat({ d, step, f, first }: { d: Draft; step: number; f: Piece; first: string }) {
  const [src, set] = useState(""), card = step === 2 ? f.src : step === 3 ? first : ""; useEffect(() => { void url("/art/house.webp").then(set); }, []);
  return <div class="yr-w">{step === 0 ? <div><span class="en">{d.a.trim() || "Rohan"}</span><span class="en">{d.b.trim() || "Priya"}</span></div> : card ? <figure><img src={card} alt="" />{step === 2 && <figcaption class="nt">{f.text}</figcaption>}</figure> : step === 2 ? <span class="wd-f"><Balloon c="#E4173A" h={330} /><b>{f.title}</b></span> : src && <img src={src} alt="" />}</div>;
}
/** a text field that is as high as its text */
function Grow({ value, most, name, set }: { value: string; most: number; name: string; set: (v: string) => void }) {
  const el = useRef<HTMLTextAreaElement>(null); useEffect(() => { const t = el.current; if (!t) return; const fit = () => { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }; fit(); addEventListener("resize", fit); return () => removeEventListener("resize", fit); }, [value]);
  return <textarea ref={el} value={value} rows={1} maxLength={most} aria-label={name} onInput={(e) => set(e.currentTarget.value)} />;
}

export function YoursPage() {
  const [d, setD] = useState<Draft>(table), [step, setStep] = useState(0), [i, setI] = useState(0), [crop, setCrop] = useState(""), [code, setCode] = useState(""), [list, setList] = useState(built), [qr, setQr] = useState(false), [sure, setSure] = useState(false), [ready, setReady] = useState(false);
  const B = useRef<Bench | null>(null), pick = useRef<HTMLInputElement>(null), top = useRef<HTMLElement>(null), now = useRef(d), x = useRef<[number, number] | null>(null), box = useRef<[number, number, number, number]>([70, 400, 0, 0]), seen = useRef({ i: -1, wall: 0, mix: 0 }).current;
  const a = d.a.trim(), b = d.b.trim(), ok = !!(a && b), f = d.moments[i], pics = photosIn(d), first = d.moments.find((q) => q.src)?.src ?? "", tune = tuneOf(d.tune), her = short(b); now.current = d;
  const set = (part: Partial<Draft>, own?: string) => setD((q) => ({ ...q, ...part, own: own && !q.own.includes(own) ? [...q.own, own] : q.own })), piece = (part: Partial<Piece>, own?: string) => set({ moments: d.moments.map((q, k) => (k === i ? { ...q, ...part } : q)) }, own);
  const free = () => { const m = B.current, q = box.current; if (m) m.free = [q[0] + (m.what === "house" ? 18 : 0), q[1] + (m.what === "open" ? 58 : 0), q[2], q[3]]; };
  const make = () => { if (flat.value || !home.value || !way.value) return null; const m = (B.current = new Bench(air, way.value.flight, home.value)), hour = home.value.hour.value; m.name(now.current.a, now.current.b); setReady(true); return { show: (t: number, dt: number) => m.at(t, dt), look: (q: [number, number, number, number]) => { box.current = q; free(); }, end: () => { B.current = null; if (m.close()) camera.again(); if (home.value) home.value.hour.value = hour; } }; };
  useEffect(() => { const t = setTimeout(() => keepTable(d), 250); return () => clearTimeout(t); }, [d]); useEffect(() => () => { keepTable(now.current); }, []);
  // what is seen above: the door with their names, the palace, a photo in the sky, somebody behind the door
  useEffect(() => { const m = B.current; if (!m) return; m.what = WHAT[step]; free(); if (step !== 2) { m.clear(); seen.i = -1; } const h = home.value; if (h) h.hour.value = step === 4 ? 18.1 : 13; }, [ready, step]);
  useEffect(() => { const t = setTimeout(() => B.current?.name(a, b), 90); return () => clearTimeout(t); }, [a, b]);
  useEffect(() => { const m = B.current; if (!m) return; if (seen.wall !== d.wall) { seen.wall = d.wall; m.paint(WALLS[d.wall].paint); } if (seen.mix !== d.mix) { seen.mix = d.mix; m.tie(MIXES[d.mix].mix); } }, [ready, d.wall, d.mix]);
  useEffect(() => { if (!ready || step !== 2) return; let here = true; const same = seen.i === i, t = setTimeout(async () => { const p = f.src && (await small(f.src, pics)), c = p ? await printed(picBlob(p), 520) : await worded(f.title, i, 520); if (!here || !B.current) return; B.current.hang(c, f.text || f.title, same); seen.i = i; }, same ? 170 : 20); return () => { here = false; clearTimeout(t); }; }, [ready, step, i, f.src, f.title, f.text, f.src ? pics : 0]);
  useEffect(() => { if (!ready || step < 2) return; let here = true; const t = setTimeout(async () => { const p = first && (await small(first, pics)), c = p ? await printed(picBlob(p), 640) : await pair(a || "Me", b || "You", 640); if (here) B.current?.behind(c); }, 260); return () => { here = false; clearTimeout(t); }; }, [ready, step > 1, first, pics, first ? "" : a, first ? "" : b]);
  // the link is ready before anybody asks for it
  useEffect(() => { setCode(""); setQr(false); if (!ok) return; let here = true; const t = setTimeout(async () => { const c = await pack(await finish(d, tune)); if (here) setCode(c); }, 420); return () => { here = false; clearTimeout(t); }; }, [d]);

  const to = (n: number) => { play(n > step ? "page" : "tap"); setStep(n); setSure(false); top.current?.closest(".wn-p")?.scrollTo({ top: 0 }); };
  const link = code && siteLink(code), codes = !!link && link.length < CODE_MOST, kept = () => { keepBuilt(d); setList(built()); };
  const see = () => { if (!code) return; play("lift", .7); keepBuilt(d); keepTable(d); watch(code); };
  const send = async () => { if (!link) return; play("tap"); kept(); const r = await shareLink(`${a} built a castle in the air for you, ${b}. It starts with one balloon:`, link); if (r !== "none") say(r === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${her}.`); };
  const copy = async () => { if (!link) return; play("tap"); kept(); say((await copyText(link)) ? "The link is copied." : "Could not copy it here, sorry."); };
  const shut = () => { URL.revokeObjectURL(crop); setCrop(""); }, take = (q: Draft, n = 0) => { setD(q); setI(0); seen.i = -1; to(n); }, choose = () => pick.current?.click();
  const spot = (e: PointerEvent): [number, number] => [e.clientX, e.clientY], drop = () => { x.current = null; home.value?.hold(false); };
  const turn = { onPointerDown: (e: PointerEvent) => { try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } x.current = spot(e); if (step === 1 || step === 4) home.value?.hold(true); }, onPointerMove: (e: PointerEvent) => { const p = x.current; if (!p) return; B.current?.turn((e.clientX - p[0]) / Math.min(innerWidth, innerHeight), (e.clientY - p[1]) / innerHeight); x.current = spot(e); }, onPointerUp: drop, onPointerCancel: drop };

  return <>
    <Window name="Make yours" hue={WALLS[d.wall].hue} class={`yr yr-s${step}`} make={make} over={<>{flat.value ? <Flat d={d} step={step} f={f} first={first} /> : <div class="yr-t" {...turn} />}{step === 3 && <p class="nt yr-o" key={d.last}>{d.last.trim() || REASONS[d.why].last}</p>}</>}>
      <nav class="stp5" aria-label="Steps" ref={top}>{STEPS.map((s, k) => <button key={s} type="button" class={k === step ? "now" : k < step ? "past" : ""} aria-current={k === step ? "step" : undefined} onClick={() => k !== step && to(k)}><Dot />{s}</button>)}</nav>
      <div class="yr-s" key={step}>
        {step === 0 && <>
          <h2>Whose palace is it?</h2><p>It's finished already. It only needs two names on the door.</p>
          <div class="yr-2"><label class="fld"><span>Your name</span><input value={d.a} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder="Rohan" onInput={(e) => set({ a: e.currentTarget.value })} /></label><label class="fld"><span>Your person's name</span><input value={d.b} maxLength={MOST.name} autocomplete="off" autocapitalize="words" placeholder="Priya" onInput={(e) => set({ b: e.currentTarget.value })} /></label></div>
          <div class="chips" role="radiogroup" aria-label="What it is for">{REASONS.map((r, k) => <button key={r.label} type="button" role="radio" aria-checked={d.why === k} class={d.why === k ? "on" : ""} onClick={() => { play("pop", .6); setD(reason(d, k)); }}>{r.label}</button>)}</div>
          <p key={d.why} class="yr-l">{REASONS[d.why].line}. All the words for it are in there, and you can change every one.</p>
        </>}
        {step === 1 && <>
          <h2>Which colours?</h2>
          <div class="yr-e" role="radiogroup" aria-label="The palace">{WALLS.map((w, k) => <button key={w.name} type="button" role="radio" aria-checked={d.wall === k} class={d.wall === k ? "on" : ""} onClick={() => { if (d.wall === k) return; play("build", .8); set({ wall: k }); }}><Mini k={k} />{w.name}</button>)}</div>
          <div class="yr-e six" role="radiogroup" aria-label="The balloons">{MIXES.map((m, k) => <button key={m.name} type="button" role="radio" aria-checked={d.mix === k} class={d.mix === k ? "on" : ""} onClick={() => { if (d.mix === k) return; play("inflate", .9); set({ mix: k }); }}><Few k={k} />{m.name}</button>)}</div>
          <p key={`${d.wall}${d.mix}`} class="yr-l">{WALLS[d.wall].name} {WALLS[d.wall].like}, {MIXES[d.mix].say}.</p>
        </>}
        {step === 2 && <>
          <h2>Six things in the sky</h2><p>{pics ? "Photos are printed in fine dots, like stamps. That makes them small enough to travel inside a link." : `Up to three can be photos. They never leave this ${device}, except inside the link you send.`}</p>
          <div class="yr-r" role="radiogroup" aria-label="Which one">{d.moments.map((q, k) => <button key={k} type="button" role="radio" aria-checked={i === k} aria-label={`Number ${k + 1}: ${q.src ? "a photo" : q.title.trim() || "empty"}`} class={`${i === k ? "on" : ""}${!q.src && !q.title.trim() ? " out" : ""}`} onClick={() => { play("tap"); setI(k); }}>{q.src ? <img src={q.src} alt="" /> : <Dot c={["#e4173a", "#2f86e4", "#ff7322", "#8a63d6", "#f7468a", "#12a39c"][k]}>{String(k + 1)}</Dot>}</button>)}</div>
          <div class="duo">{f.src ? <><button class="go two" type="button" onClick={() => { play("tap"); piece({ src: "" }); }}><I n="trash" s={19} />Take it out</button><button class="go two" type="button" onClick={choose}><I n="image" s={20} />Swap it</button></> : <button class="go two" type="button" disabled={pics >= MOST.pics} onClick={choose}><I n="image" s={20} />{pics >= MOST.pics ? "Three photos are in already" : "Hang a photo here"}</button>}</div>
          {!f.src && <label class="fld"><span>Written on the balloon</span><input value={f.title} maxLength={MOST.title} placeholder="Leave it empty to skip this one" onInput={(e) => piece({ title: e.currentTarget.value }, `t${i}`)} /></label>}
          <label class="fld"><span>What you say about it</span><input value={f.text} maxLength={MOST.text} onInput={(e) => piece({ text: e.currentTarget.value }, `x${i}`)} /></label>
          <input ref={pick} class="sr" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={(e) => { const p = e.currentTarget.files?.[0]; if (p) setCrop(URL.createObjectURL(p)); e.currentTarget.value = ""; }} />
        </>}
        {step === 3 && <>
          <label class="fld"><span>What you say when the door opens</span><input value={d.last} maxLength={MOST.last} onInput={(e) => set({ last: e.currentTarget.value }, "last")} /></label>
          <div class="lt-p yr-p"><p>Dear {b || "Priya"},</p><Grow value={d.letter} most={MOST.letter} name="Your letter" set={(v) => set({ letter: v }, "letter")} /><p class="lt-s">{a || "Rohan"}</p></div>
          <label class="fld"><span>Your song</span><input value={d.tune} maxLength={200} autocomplete="off" autocapitalize="off" spellcheck={false} inputMode="url" placeholder="Paste a YouTube link" onInput={(e) => set({ tune: e.currentTarget.value })} /></label>
          <p class="yr-f" role="status">{!d.tune.trim() ? "Without one, a small music box plays." : tune ? "Got it. It plays all the way up." : "That's not a YouTube link yet."}</p>
        </>}
        {step === 4 && (ok ? <>
          <h2>Ready for {her}</h2>
          <p>{link ? "Watch it once yourself, then send it. The names, the words and the photos are all inside the link." : code ? "Put this website online first, then a palace can travel as a link. You can already watch it here." : "Blowing up the last balloons\u2026"}</p>
          <button class={`go wide${link ? " two" : ""}`} type="button" disabled={!code} onClick={see}><I n="play" s={20} />Watch it first</button>
          {link && <button class="go wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {her}</button>}
          {link && <div class="lns"><button class="ln" type="button" onClick={() => void copy()}>Copy the link</button>{codes && <button class="ln" type="button" onClick={() => { play("tap"); setQr(!qr); }}>{qr ? "Hide the code" : "Show a code"}</button>}</div>}
          {qr && codes && <Code text={link!} label={`A code that opens the palace for ${b}`} />}
        </> : <><h2>Almost there</h2><p>The door still needs {!a && !b ? "two names" : !a ? "your name" : "the name of your person"}.</p><button class="go wide" type="button" onClick={() => to(0)}>Write it down</button></>)}
      </div>
      {step < 4 && <div class="duo">{step > 0 && <button class="go two" type="button" onClick={() => to(step - 1)}>Back</button>}<button class="go" type="button" onClick={() => to(step + 1)}>{["Paint it", "The photos", "The words", "Finish it"][step]}<I n="next" s={20} /></button></div>}
      {step === 4 && <div class="lns">{sure ? <><button class="ln" type="button" onClick={() => take(start())}>Yes, clear everything</button><button class="ln" type="button" onClick={() => setSure(false)}>No, keep it</button></> : <button class="ln" type="button" onClick={() => { play("tap"); setSure(true); }}>Start a new one</button>}</div>}
      {(step === 0 || step === 4) && list.length > 0 && <div class="yr-m"><h3>Made on this {device}</h3><ul>{list.map((q) => <li key={q.id}><button type="button" onClick={() => take(q, 4)}><Mini k={q.wall in WALLS ? q.wall : 0} /><span><b>For {q.b.trim()}</b>from {q.a.trim()}</span></button><button class="rd" type="button" aria-label={`Forget the palace for ${q.b}`} onClick={() => { play("tap"); dropBuilt(q.id); setList(built()); }}><I n="trash" s={20} /></button></li>)}</ul></div>}
    </Window>
    {crop && <Crop src={crop} no={shut} done={(src) => { shut(); piece({ src }); }} />}
  </>;
}
