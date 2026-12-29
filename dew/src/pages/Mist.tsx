import { useMemo, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { flat } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, mouse, say, shiver, swap } from "../app/state";
import { us } from "../content";
import { buzz } from "../lib/haptic";
import type { Who } from "../lib/ink";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { laid, long, pack, unpack } from "../lib/strokes";
import type { Pane } from "../world/pane";
import { Halves, Window } from "./parts";
import { holder, link, names, other } from "./two";

/* A window between the two of them. Whatever a finger writes on this side can be read on the other one. */
export function MistPage({ code }: { code?: string }) {
  const note = useMemo(() => (code ? unpack(code) : null), [code]), n = names(), [has, setHas] = useState(0), [who, setWho] = useState<Who>(holder.value ?? "b"), known = useRef(holder.value !== null).current, [qr, setQr] = useState(false), [done, setDone] = useState(false), P = useRef<Pane | null>(null), panel = useRef("");
  const L = useRef({ free: [0, 0, 0, 0] as number[], strokes: [] as number[][], id: -1, x: 0, y: 0, squeak: 0, at: 0, play: null as ReturnType<typeof laid> | null, laid: false }).current, finger = () => Math.max(9, Math.min(17, (innerWidth - L.free[2] - L.free[3]) * .027));
  const boxed = () => { const [t, b, l, r] = L.free; return { x: l, y: t, w: innerWidth - l - r, h: innerHeight - t - b }; };
  const again = () => { if (!note) return; const b = boxed(); L.play = laid(note, { x: b.x + b.w * .06, y: b.y + b.h * .05, w: b.w * .88, h: b.h * .82 }); L.at = 0; P.current?.mistIn({ x: 0, y: L.free[0], w: innerWidth, h: innerHeight - L.free[0] }); setDone(false); };
  /** everything she has written once more, on a glass of another size */
  const redo = () => { const p = P.current, b = boxed(); if (!p) return; for (const s of L.strokes) { p.dab(b.x + s[0] * b.w, b.y + s[1] * b.w, finger()); for (let i = 2; i < s.length; i += 2) p.rub(b.x + s[i - 2] * b.w, b.y + s[i - 1] * b.w, b.x + s[i] * b.w, b.y + s[i + 1] * b.w, finger()); } };
  const tick = (p: Pane, _t: number, dt: number, q: number) => {
    const y = L.play; if (!y || q < .9 || L.at >= y.dots.length) return; const from = Math.floor(L.at); L.at = calm.value ? y.dots.length : L.at + dt * y.dots.length / Math.max(1.4, Math.min(7, y.dots.length / 190)); for (let i = from; i < Math.min(y.dots.length, Math.floor(L.at)); i++) { const [X, Y, on] = y.dots[i], o = y.dots[i - 1]; if (on || !o) { p.dab(X, Y, y.r); if (i) L.at -= Math.min(5, y.dots.length * .01); } else p.rub(o[0], o[1], X, Y, y.r); }
    if (Math.random() < dt * 6) play("wipe", .25); if (L.at >= y.dots.length) { let low = y.dots[0]; for (const d of y.dots) if (d[1] > low[1]) low = d; if (!calm.value) p.run(low[0], low[1] + y.r, 3.2, .4); setDone(true); }
  };
  const spot = (e: PointerEvent): [number, number] => [e.clientX, e.clientY], rel = (x: number, y: number) => { const b = boxed(); return [+((x - b.x) / b.w).toFixed(4), +((y - b.y) / b.w).toFixed(4)]; };
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0 || note || flat.value) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } [L.x, L.y] = spot(e); L.strokes.push(rel(L.x, L.y)); P.current?.dab(L.x, L.y, finger()); play("wipe", .3); };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const s = L.strokes[L.strokes.length - 1], all = e.getCoalescedEvents?.() ?? [], b = boxed(); for (const q of all.length ? all : [e]) { const X = Math.max(b.x, Math.min(b.x + b.w, q.clientX)), Y = Math.max(b.y - 6, Math.min(b.y + b.h, q.clientY)); if (Math.hypot(X - L.x, Y - L.y) < 1.5) continue; P.current?.rub(L.x, L.y, X, Y, finger()); L.x = X; L.y = Y; s.push(...rel(X, Y)); } if (e.timeStamp - L.squeak > 170) { L.squeak = e.timeStamp; play("wipe", .4); if (shiver.value) buzz(4); } };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; setHas(long(L.strokes)); if (Math.random() < .5) P.current?.run(L.x, L.y + finger() * .8, 2.4 + Math.random() * 1.6, .3 + Math.random()); };
  const wipe = () => { play("breath", .7); L.strokes = []; setHas(0); setQr(false); P.current?.mistIn({ x: 0, y: L.free[0], w: innerWidth, h: innerHeight - L.free[0] }); if (P.current) P.current.runs = []; };
  const url = has > .05 && !note ? link("mist", pack({ strokes: L.strokes, r: finger() / Math.max(1, boxed().w), who })) : null, to = n[other(who)], short = !!url && url.length < CODE_MOST;
  const send = async () => { if (!url) { say("Put the website online first. Then this can travel as a link."); return; } play("tap"); if (!holder.value) holder.value = who; const r = await shareLink("There's something on your window:", url); if (r !== "none") say(r === "shared" ? "It is on its way." : `Copied. Paste it in your chat with ${to}.`); };
  const keep = async () => { const p = P.current; if (!p) return; play("shutter"); const b = boxed(), w = 1080, pic = await p.still(b, w, Math.round((w * b.h) / b.w)).catch(() => null); if (!pic) { say("That did not work, sorry."); return; } if (canSendPictures()) { if ((await sendPicture(pic, "on-the-window.jpg")) === "saved") say("Saved to your pictures."); } else { download(pic, "on-the-window.jpg"); say("Saved to your pictures."); } };
  panel.current = note ? "came" : "mine";
  return <Window key={panel.current} name="Mist" class="mi" make={() => ({ lay: (p, f) => { P.current = p; L.free = f; if (note) { if (!L.play || L.at < 1) again(); else { L.at = 0; again(); } } else redo(); }, tick })} over={<div class="ph-o mi-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={note ? "Something written on a misted window" : "A misted window. Write on it with a finger"} />}>
    {flat.value ? <p class="lead">This window needs a phone that can draw water. This one can't, sorry.</p> : note ? <>
      <h2 class={done ? "" : "unsaid"}>{note.who ? `${n[note.who]} wrote this for you` : "Somebody wrote this for you"}</h2>
      <div class="duo"><button type="button" class="bt" disabled={!done} onClick={() => { play("tap"); again(); }}><I n="again" s={19} />Once more</button><button type="button" class="bt go" onClick={() => { play("tap"); swap({ id: "mist" }); }}><I n="pen" s={19} />Write back</button></div><button type="button" class="ln" onClick={() => void keep()}>Keep it as a picture</button></>
    : qr && short ? <><Code text={url!} label={`A code that shows this to ${to}`} /><button type="button" class="ln" onClick={() => setQr(false)}>Hide the code</button></>
    : <><p class="lead">{has > .05 ? `It will write itself on ${to}'s window, just like that.` : `Write something with ${mouse ? "the mouse" : "your finger"}. A word, a heart, a bad drawing.`}</p>
      {!known && has > .05 && <Halves label="Who wrote it" of={(["b", "a"] as const).map((w): [Who, string] => [w, `From ${n[w]}`])} now={who} pick={setWho} />}
      <div class="duo"><button type="button" class="bt" disabled={has <= 0} onClick={wipe}><I n="breath" s={20} />Start over</button><button type="button" class="bt go" disabled={has <= .05} onClick={() => void send()}><I n="share" s={20} />Send it</button></div>
      <div class="lns">{has > .05 ? <><button type="button" class="ln" onClick={() => void keep()}>Keep it as a picture</button>{short && <button type="button" class="ln" onClick={() => { play("tap"); setQr(true); }}>Show a code</button>}</> : <span class="nn">{us.pet && who === "a" ? `${us.pet} will find it there.` : "Nobody else can read it. It lives inside the link."}</span>}</div></>}
  </Window>;
}
