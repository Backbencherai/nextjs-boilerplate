import { gsap } from "gsap";
import { useEffect, useRef, useState } from "preact/hooks";
import { buzz } from "../../lib/haptic";
import { PAD, inkLength, type Ink, type Signs, type Who } from "../../lib/ink";
import { canSendPictures, download, sendPicture } from "../../lib/savepic";
import { copyText, shareLink } from "../../lib/share";
import { Code, CODE_MOST } from "../Code";
import { I } from "../icons";
import { Scr } from "../Scr";
import { play } from "../sound";
import { calm, device, mouse } from "../state";
import { both, came, dayOf, holder, other, ours, signLink, signs as kept, type Came, type Paper } from "./keep";
import { drawInk, handName, PEN } from "./pen";
import { Sheet } from "./sheet";

type View = "pad" | "send" | "done";
type Props = { paper?: Paper; start?: Came; link?: (s: Signs) => string | null; onSign?: (s: Signs, by: Who) => void; museum?: string };

/** The deed of the museum. One signs and sends it; the other one's phone writes that name again,
    stroke by stroke, and waits for the second. When both are on it the seal comes down. */
export function Deed({ paper, start, link = signLink, onSign, museum = "our museum" }: Props) {
  const p = useRef(paper ?? ours()).current;
  const from = useRef<Came>(start ?? came.value ?? { signs: kept.value, fresh: [], me: holder.value, owe: false }).current;
  const sheet = useRef<HTMLCanvasElement>(null), pad = useRef<HTMLCanvasElement>(null), doc = useRef<Sheet | null>(null);
  const [signs, setSigns] = useState<Signs>(from.signs), me = from.me;
  const missing: Who | null = both(signs) ? null : signs.a ? "b" : signs.b ? "a" : null, none = !signs.a && !signs.b;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b"), [view, setView] = useState<View>(both(signs) ? "done" : none || me === missing ? "pad" : "send");
  const [big, setBig] = useState(false), [owe, setOwe] = useState(from.owe), [code, setCode] = useState(false), [note, setNote] = useState(""), [ready, setReady] = useState(false), [has, setHas] = useState<"nothing" | "some" | "enough">("nothing");
  const ink = useRef<Ink>([]), typed = useRef(false), raf = useRef(0), pen = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 }), live = useRef({ signs, turn, view }); live.current = { signs, turn, view };

  const seal = (d: Sheet, wait: number) => {
    const hit = () => { buzz([34, 50, 16]); play("stamp"); if (!calm.value && sheet.current) gsap.fromTo(sheet.current, { y: 0 }, { keyframes: { y: [0, 6, -3, 0] }, duration: 0.3, ease: "none" }); };
    if (calm.value) { d.seal = 1; d.draw(); hit(); return; }
    gsap.fromTo(d, { seal: 0.01 }, { seal: 1, duration: 0.34, delay: wait, ease: "power3.in", immediateRender: false, onUpdate: () => d.draw(), onComplete: hit });
  };
  useEffect(() => {
    const d = (doc.current = new Sheet(sheet.current!, p)); d.signs = { ...from.signs };
    const come = calm.value ? [] : from.fresh.filter((w) => from.signs[w]); for (const w of come) d.upto[w] = 0;
    d.seal = both(from.signs) && !come.length ? 1 : 0; let gone = false;
    void d.load().then(() => {
      if (gone) return; setReady(true); came.value = null;
      come.forEach((w, k) => gsap.to(d.upto, { [w]: 1, duration: 1.7, delay: 0.9 + k * 1.9, ease: "sine.inOut", onStart: () => play("page", 0.5), onUpdate: () => d.draw() }));
      if (come.length && both(from.signs)) seal(d, 1 + come.length * 1.9);
    });
    return () => { gone = true; cancelAnimationFrame(raf.current); gsap.killTweensOf([d, d.upto]); };
  }, []);

  // the pad and the paper show the same line at the same moment
  const draw = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => {
    const { signs: s, turn: w, view: v } = live.current, c = pad.current, g = c?.getContext("2d");
    if (c && g) { const k = Math.min(3, devicePixelRatio), a = Math.round(c.clientWidth * k), b = Math.round(c.clientHeight * k); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } g.clearRect(0, 0, a, b); if (typed.current) handName(g, p[w], 0, 0, a, PEN[w]); else drawInk(g, ink.current, 0, 0, a, PEN[w]); }
    const d = doc.current; if (!d || v !== "pad") return;
    d.signs = { ...s }; if (typed.current || ink.current.length) d.signs[w] = { ink: ink.current, typed: typed.current || undefined, at: 0 }; d.upto[w] = 1; d.draw();
  }); };
  useEffect(() => { const c = pad.current; if (!c) return; const o = new ResizeObserver(draw); o.observe(c); return () => o.disconnect(); }, [view]);

  const spot = (e: PointerEvent) => { const r = pad.current!.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1 / PAD, Math.max(0, (e.clientY - r.top) / r.width))] as const; };
  const down = (e: PointerEvent) => { if (e.button > 0 || pen.current.on) return; try { pad.current!.setPointerCapture(e.pointerId); } catch { /* fine */ } if (typed.current) { typed.current = false; ink.current = []; } const [x, y] = spot(e); pen.current = { on: true, x, y, t: e.timeStamp, w: 0.0105 }; ink.current = [...ink.current, [x, y, 0.0105]]; if (has === "nothing") setHas("some"); draw(); };
  const move = (e: PointerEvent) => {
    const a = pen.current; if (!a.on) return; const s = ink.current[ink.current.length - 1], all = e.getCoalescedEvents?.() ?? [];
    for (const q of all.length ? all : [e]) {
      const [x, y] = spot(q), d = Math.hypot(x - a.x, y - a.y); if (d < 0.006 || s.length > 3000) continue;
      // a quick hand draws a thin line, a slow one a thick line, like a real pen
      const v = d / Math.max(4, q.timeStamp - a.t); a.w += (Math.min(0.0135, Math.max(0.0048, 0.0145 - v * 4.2)) - a.w) * 0.35;
      s.push(+x.toFixed(4), +y.toFixed(4), +a.w.toFixed(5)); a.x = x; a.y = y; a.t = q.timeStamp;
    }
    draw();
  };
  const up = () => { if (!pen.current.on) return; pen.current.on = false; setHas(inkLength(ink.current) > 0.3 ? "enough" : "some"); };
  const empty = () => { ink.current = []; typed.current = false; setHas("nothing"); };
  const pick = (w: Who) => { if (w === turn) return; play("tap"); empty(); setTurn(w); live.current.turn = w; draw(); };

  const finish = async () => {
    const d = doc.current; if (!d || has !== "enough" || view !== "pad") return;
    const now: Signs = { ...signs, [turn]: { ink: ink.current, typed: typed.current || undefined, at: Date.now() } }, day = dayOf(signs, 0);
    if (onSign) onSign(now, turn); else { kept.value = now; if (!holder.value) holder.value = turn; }
    setSigns(now); live.current = { signs: now, turn, view: "send" }; d.signs = now; d.upto = { a: 1, b: 1 }; setNote("");
    if (both(now)) { setOwe(me === turn); setView("done"); if (new Date(day).toDateString() !== new Date().toDateString()) d.draw(); else d.draw(); seal(d, 0.5); }
    else { setView("send"); play("page"); buzz(14); d.draw(); }
    empty();
  };
  const mine: Who = missing ? other(missing) : (me ?? turn), to = p[missing ?? other(mine)];
  // one that went wrong is written again; the old one is kept until there is a new one
  const again = () => { const d = doc.current; if (!d) return; play("tap"); const left: Signs = { ...signs, [mine]: undefined }; setSigns(left); setTurn(mine); setOwe(false); setNote(""); setView("pad"); live.current = { signs: left, turn: mine, view: "pad" }; gsap.killTweensOf([d, d.upto]); d.signs = { ...left }; d.upto = { a: 1, b: 1 }; d.seal = 0; d.draw(); };
  const here = () => { if (!missing) return; play("tap"); setTurn(missing); live.current.turn = missing; setNote(""); setView("pad"); };

  const url = link(signs), codes = !!url && url.length < CODE_MOST, shown = code && codes;
  const send = async () => { if (!url) return; play("tap"); const r = await shareLink(both(signs) ? `Both names are on the deed of ${museum}. It is official.` : `${p[mine]} signed the deed of ${museum}. It still needs your name:`, url); setNote(r === "shared" ? "It is on its way." : r === "copied" ? `Copied. Paste it in your chat with ${to}.` : ""); };
  const copy = async () => { if (!url) return; play("tap"); setNote((await copyText(url)) ? "The link is copied." : "Could not copy it here. Use the code instead."); };
  const keep = async () => { const b = await doc.current?.blob(); if (!b) { setNote("Could not save it, sorry."); return; } download(b, "deed-of-the-museum.jpg"); setNote("Saved to your pictures."); };
  const picture = async () => { const b = await doc.current?.blob(); if (b && (await sendPicture(b, "deed-of-the-museum.jpg")) === "saved") setNote("Saved to your pictures."); };
  const Links = () => shown ? <><Code text={url!} label={`A code that opens the deed on the phone of ${to}`} /><button class="btn line wide" type="button" onClick={() => setCode(false)}>Hide the code</button></> : null;

  return (
    <Scr title="The deed" tone="t-wine">
      <div class={`deed on-${view}`}>
        <div class={`deed-p ${ready ? "in" : ""} ${big ? "big" : ""}`} onClick={() => { if (view === "pad") { play("page", 0.5); setBig(!big); } }}><canvas ref={sheet} role="img" aria-label={`${p.top}. ${p.text} Signed by ${both(signs) ? `${p.a} and ${p.b}` : signs.a ? p.a : signs.b ? p.b : "nobody yet"}.`} /></div>
        <div class="deed-c">
          {view === "pad" && <>
            {missing ? <><h2>{p[other(missing)]} has signed. Your turn, {p[missing]}.</h2><p>Write your name next to it and the building is yours, both of you.</p></> : <><h2>{mouse ? "Who is sitting here?" : "Who is holding this phone?"}</h2><p>Sign for yourself. The other half signs on their own phone.</p>
              <div class="pick" role="radiogroup" aria-label="Who is signing">{(["b", "a"] as const).map((w) => <button key={w} type="button" role="radio" aria-checked={turn === w} class={turn === w ? "on" : ""} onClick={() => pick(w)}>{p[w]}</button>)}</div></>}
            <div class="pad"><canvas ref={pad} style={{ aspectRatio: String(PAD) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place for ${p[turn]} to sign`} />{has === "nothing" && <span aria-hidden="true">Sign here</span>}</div>
            <div class="two">{has === "nothing" ? <button class="btn line" type="button" onClick={() => { play("tap"); ink.current = []; typed.current = true; setHas("enough"); draw(); }}>Write it for me</button> : <button class="btn line" type="button" onClick={() => { play("tap"); empty(); draw(); }}>Start over</button>}<button class="btn gold" type="button" disabled={has !== "enough" || !ready} onClick={() => void finish()}>{missing ? "Make it official" : "Sign"}</button></div>
          </>}
          {view === "send" && missing && <>
            <h2>Now it needs {to}</h2>
            <p role="status">{note || (url ? `Send the deed. It opens on the other phone with ${p[mine]} already on it, ${to} signs, and it comes back to you.` : `Put the website online first, then the deed can travel as a link. Until then you can both sign it on this ${device}.`)}</p>
            {shown ? <Links /> : <>{url && <><button class="btn gold wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it to {to}</button><div class="two"><button class="btn line" type="button" onClick={() => void copy()}><I n="link" s={19} />Copy link</button>{codes && <button class="btn line" type="button" onClick={() => setCode(true)}><I n="grid" s={19} />Show a code</button>}</div></>}
              <div class="also">{url ? <button type="button" onClick={here}>{to} is right here</button> : <button class="btn gold wide" type="button" onClick={here}>{to} signs here</button>}<button type="button" onClick={again}>Sign again</button></div></>}
          </>}
          {view === "done" && <>
            <h2>It is official</h2>
            <p role="status">{note || (owe ? `Send it back, so ${to} has both names on it too.` : "Two names, one building. It hangs in the office of the museum now.")}</p>
            {owe && shown ? <Links /> : <>{owe && url && <button class="btn gold wide" type="button" onClick={() => void send()}><I n="share" s={20} />Send it back to {to}</button>}
              <div class="two"><button class="btn line" type="button" onClick={() => void keep()}><I n="save" s={19} />Save it</button>{owe && codes ? <button class="btn line" type="button" onClick={() => setCode(true)}><I n="grid" s={19} />Show a code</button> : canSendPictures() && <button class="btn line" type="button" onClick={() => void picture()}><I n="share" s={19} />Send the picture</button>}</div>
              <div class="also">{url && !owe && <button type="button" onClick={() => void send()}>Send the link</button>}<button type="button" onClick={again}>Sign again</button></div></>}
          </>}
        </div>
      </div>
    </Scr>
  );
}
