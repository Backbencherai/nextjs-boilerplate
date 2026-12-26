import { useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { flat, gallery, plate, stage } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, mouse, say } from "../app/state";
import { plateWords } from "../content";
import { Slot } from "../flat/Flat";
import type { FlatPlate } from "../flat/plate";
import type { Golden } from "../home/plate";
import { buzz } from "../lib/haptic";
import { inkLength, PAD, type Ink, type Signs, type Who } from "../lib/ink";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { copyText, shareLink } from "../lib/share";
import { Live, useShow } from "./parts";
import { both, came, dayOf, holder, signLink, signs as kept, type Came } from "./sign/keep";
import { names, other } from "./two";

type View = "who" | "write" | "send" | "done";
/** Two names in one plate of gold. She writes hers with a finger, the plate travels as a link, and comes back with the second one in it. */
export function SignPage() {
  const n = names(), from = useRef<Came>(came.value ?? { signs: kept.value, fresh: [], me: holder.value, owe: false }).current, [signs, setSigns] = useState<Signs>(from.signs), me = from.me, missing: Who | null = both(signs) ? null : signs.a ? "b" : signs.b ? "a" : null, none = !signs.a && !signs.b;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b"), [view, setView] = useState<View>(both(signs) ? "done" : none || me === missing ? "who" : "send"), [owe, setOwe] = useState(from.owe), [code, setCode] = useState(false), [has, setHas] = useState<"nothing" | "some" | "enough">("nothing"), room = useRef({ x: 0, y: 0, w: innerWidth, h: innerHeight * .5 }).current;
  const P = useRef<Golden | null>(null), ink = useRef<Ink>([]), typed = useRef(false), pen = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 }).current, L = useRef({ signs, turn, view, T: 0 }).current; Object.assign(L, { signs, turn, view });
  const text = (s: Signs) => ({ title: plateWords.title, under: plateWords.under, names: n, date: both(s) ? dayOf(s) : plateWords.before });
  useShow(() => {
    const p = plate.value; if (!p) return null; P.current = p; p.open(text(L.signs)); const come = calm.value ? [] : from.fresh.filter((w) => from.signs[w]), wait = p.names(L.signs, n, come); came.value = null; if (come.length) setTimeout(() => { p.gleam(); play("chime", 5); }, wait * 1000); p.zoom = 0;
    return { show: (t, dt) => { L.T = t; p.who = L.turn; p.zoom = L.view === "write" ? 1 : 0; return p.play(t, dt, room, calm.value, gallery.value?.leaning); }, end: () => p.close() };
  });
  /** everything on the plate is drawn once more */
  const redo = (s: Signs = L.signs) => { const p = P.current; if (!p) return; p.text(text(s)); p.names({ ...s, ...(ink.current.length ? { [L.turn]: { ink: ink.current, at: 0 } } : {}) }, n); };
  const spot = (e: PointerEvent) => { const [x, y] = P.current!.find(e.clientX, e.clientY, L.turn); return [Math.min(1, Math.max(0, x)), Math.min(1 / PAD, Math.max(0, y))] as const; };
  const down = (e: PointerEvent) => { if (e.button > 0 || pen.on || !P.current || L.view !== "write") return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } if (typed.current) { typed.current = false; ink.current = []; redo(); } P.current.again(() => redo()); const [x, y] = spot(e); Object.assign(pen, { on: true, x, y, t: e.timeStamp, w: .0105 }); ink.current.push([x, y, .0105]); P.current.write(L.turn, ink.current[ink.current.length - 1], 0); play("pen", 1.2); if (has === "nothing") setHas("some"); };
  const move = (e: PointerEvent) => {
    if (!pen.on || !P.current) return; const s = ink.current[ink.current.length - 1], had = s.length / 3, all = e.getCoalescedEvents?.() ?? [];
    // a quick hand cuts a thin line, a slow one a thick line, like a real tool
    for (const q of all.length ? all : [e]) { const [x, y] = spot(q), d = Math.hypot(x - pen.x, y - pen.y); if (d < .006 || s.length > 3000) continue; const v = d / Math.max(4, q.timeStamp - pen.t); pen.w += (Math.min(.0135, Math.max(.0050, .0145 - v * 4.2)) - pen.w) * .35; s.push(+x.toFixed(4), +y.toFixed(4), +pen.w.toFixed(5)); pen.x = x; pen.y = y; pen.t = q.timeStamp; }
    if (s.length / 3 > had) { P.current.write(L.turn, s, had); if (Math.random() < .16) { play("pen", .8); buzz(4); } }
  };
  const up = () => { if (!pen.on) return; pen.on = false; setHas(inkLength(ink.current) > .3 ? "enough" : "some"); }, empty = () => { ink.current = []; typed.current = false; setHas("nothing"); redo({ ...L.signs, [L.turn]: undefined }); };
  const begin = () => { play("tap"); ink.current = []; typed.current = false; setHas("nothing"); setView("write"); }, forMe = () => { play("pen", 1); ink.current = []; typed.current = true; setHas("enough"); P.current?.names({ ...L.signs, [turn]: { ink: [], typed: true, at: 0 } }, n, [turn]); };
  const finish = () => {
    if (has !== "enough") return; const now: Signs = { ...signs, [turn]: { ink: ink.current, typed: typed.current || undefined, at: Date.now() } }; kept.value = now; if (!holder.value) holder.value = turn; ink.current = []; typed.current = false; setSigns(now); L.signs = now;
    const p = P.current; p?.text(text(now)); setTimeout(() => { p?.gleam(); play("chime", 4); }, 700); buzz([30, 60, 20]); if (both(now)) { setOwe(me === turn); setView("done"); setTimeout(() => { play("dhak", .8); buzz([200, 60, 90]); }, 1500); } else { setView("send"); play("lock"); }
  };
  const mine: Who = missing ? other(missing) : (me ?? turn), to = n[missing ?? other(mine)];
  // one that went wrong is written again; the old one is kept until there is a new one
  const again = () => { play("tap"); const left: Signs = { ...signs, [mine]: undefined }; setSigns(left); L.signs = left; setTurn(mine); L.turn = mine; setOwe(false); redo(left); begin(); }, here = () => { if (!missing) return; setTurn(missing); begin(); };
  const url = signLink(signs), codes = !!url && url.length < CODE_MOST, shown = code && codes;
  const send = async () => { if (!url) return; play("tap"); const r = await shareLink(both(signs) ? "Both our names are in it now. Look:" : `${n[mine]} has written into the gold plate in our heart. It needs your name too:`, url); if (r !== "none") say(r === "shared" ? "It is on its way." : `Copied. Paste it in your chat with ${to}.`); }, copy = async () => { if (!url) return; play("tap"); say((await copyText(url)) ? "The link is copied." : "Could not copy it here. Use the code instead."); };
  const photo = () => { const p = P.current; if (!p) return Promise.resolve(null); if (flat.value) return (p as FlatPlate).picture(); const all = { x: 60, y: 40, w: 1080, h: 1420 }, was = { ...room }; let k = 0; return stage.still(() => p.play(L.T, 0, k++ ? was : all, true)!, 1200, 1500); };
  const keep = async (how: "save" | "send") => { play("shutter"); const b = await photo(); if (!b) { say("That did not work, sorry."); return; } if (how === "save") { download(b, "our-names-in-gold.jpg"); say("Saved to your pictures."); } else if ((await sendPicture(b, "our-names-in-gold.jpg")) === "saved") say("Saved to your pictures."); };
  return (
    <Live name="Our names" room={room} class={`sg on-${view}${view === "write" ? " dim" : ""}`} over={<>{flat.value && <Slot of={(plate.value as FlatPlate).el} />}{view === "write" && <div class="sg-w" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place in the gold for ${n[turn]}`} />}</>}>
      {view === "who" && <>
        {missing ? <><h2>{n[other(missing)]} is in it. Now you, {n[missing]}.</h2><p>Your name goes right below, and then it's complete.</p></> : <><h2>{mouse ? "Who is sitting here?" : "Who is holding this phone?"}</h2><p>Write your own name. The other one gets written on the other phone.</p><div class="seg" role="radiogroup" aria-label="Who is writing">{(["b", "a"] as const).map((w) => <button key={w} type="button" role="radio" aria-checked={turn === w} class={turn === w ? "on" : ""} onClick={() => { play("tap"); setTurn(w); }}>{n[w]}</button>)}</div></>}
        <button type="button" class="go wide" onClick={begin}><I n="pen" s={20} />Write it into the gold</button></>}
      {view === "write" && <><p role="status">{has === "nothing" ? (mouse ? "Write right on the gold with the mouse." : "Write right on the gold with your finger.") : has === "some" ? "Go on." : "That looks like you."}</p>
        <div class="duo">{has === "nothing" ? <button type="button" class="go two" onClick={forMe}>Write it for me</button> : <button type="button" class="go two" onClick={() => { play("tap"); empty(); }}><I n="again" s={19} />Start over</button>}<button type="button" class="go" disabled={has !== "enough"} onClick={finish}><I n="check" s={20} />Done</button></div></>}
      {view === "send" && missing && <><h2>Now it needs {to}</h2><p>{url ? `Send the plate. It opens on the other phone with ${n[mine]} already in it, and comes back to you with both.` : `Put the website online first, then the plate can travel as a link. Until then you can both write on this ${device}.`}</p>
        {shown ? <><Code text={url!} label={`A code that opens the plate on the phone of ${to}`} /><button type="button" class="ln" onClick={() => setCode(false)}>Hide the code</button></> : <>{url && <><button type="button" class="go wide" onClick={() => void send()}><I n="share" s={20} />Send it to {to}</button><div class="duo"><button type="button" class="go two" onClick={() => void copy()}><I n="link" s={19} />Copy link</button>{codes && <button type="button" class="go two" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show a code</button>}</div></>}
          <div class="lns"><button type="button" class="ln" onClick={here}>{to} is right here</button><button type="button" class="ln" onClick={again}>Write mine again</button></div></>}</>}
      {view === "done" && <><h2>Both of us are in it now</h2><p>{owe ? `Send it back, so ${to} has both names in it too.` : "Gold doesn't rust, and it doesn't forget."}</p>
        {owe && shown ? <><Code text={url!} label={`A code that opens the plate on the phone of ${to}`} /><button type="button" class="ln" onClick={() => setCode(false)}>Hide the code</button></> : <>{owe && url && <button type="button" class="go wide" onClick={() => void send()}><I n="share" s={20} />Send it back to {to}</button>}
          <div class="duo"><button type="button" class="go two" onClick={() => void keep("save")}><I n="save" s={19} />Save a photo</button>{owe && codes ? <button type="button" class="go two" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show a code</button> : canSendPictures() && <button type="button" class="go two" onClick={() => void keep("send")}><I n="share" s={19} />Send a photo</button>}</div>
          <div class="lns">{url && !owe && <button type="button" class="ln" onClick={() => void send()}>Send the link</button>}<button type="button" class="ln" onClick={again}>Write mine again</button></div></>}</>}
    </Live>
  );
}
