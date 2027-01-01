import { useEffect, useRef, useState } from "preact/hooks";
import { flat, snap } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { say, shiver } from "../app/state";
import { us } from "../content";
import { decode } from "../engine/assets";
import { buzz } from "../lib/haptic";
import { sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { onPaper } from "./booth/card";
import { Band } from "./beads/band";
import { cells, fits, HEART, read, SETS, write, type Made } from "./beads/word";
import { toBlob } from "./draw";
import { Holding, Window } from "./parts";
import { holder, link, names, NOWHERE, other, type Who } from "./two";

/* Bracelets, the kind one makes for somebody at a school desk. A word on wooden beads, and one red one that holds both ends. */
type View = "make" | "tied" | "got"; const tick = (p: number | number[]) => { if (shiver.value) buzz(p); }, KEPT = "bindu-bands";
const ideas = () => [...new Set([us.pet, `Mine ${HEART}`, "Jaan", "My home", `${names().a[0] ?? "A"} ${HEART} ${names().b[0] ?? "D"}`, "Always"].filter(Boolean))];
const CSS = ["f0a60c", "e8701a", "1f7f45", "8ccba4", "22408f", "6fb4dc", "f08fa6", "6c2c5e", "f4e9d2", "59301f", "0f8480", "f6d44a", "d9b37c", "1e1a1c", "b09ad6", "8c8f2e"];
const Ball = ({ c }: { c: number }) => <i style={{ "--c": `#${CSS[c]}` }} />;
/** a small one, seen from above: how it looks in the list */
function Mini({ m, hit }: { m: Made; hit: () => void }) { const S = SETS[m.set]; return <button type="button" class="bd-m" aria-label={`${m.text || "Only colours"}, ${S.name}`} onClick={hit}><Ball c={S.balls[1]} /><Ball c={S.balls[0]} />{cells(m.text).map((c, i) => (c === " " ? <Ball key={i} c={S.thin} /> : <b key={i} style={{ "--c": `#${CSS[S.ink]}` }}>{c}</b>))}<Ball c={S.balls[0]} /><Ball c={S.balls[1]} /></button>; }

export function BeadsPage({ code }: { code?: string }) {
  const got = useRef(read(code)).current, [list, setList] = useState<Made[]>(() => load<Made[]>(KEPT, [])), [view, setView] = useState<View>(got ? "got" : "make"), [text, setText] = useState(got ? got.text : us.pet), [set, setSet] = useState(got ? got.set : 0), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [kept, setKept] = useState(false);
  const band = useRef<Band | null>(null), L = useRef({ id: 0, t: 0, here: true, text: got ? got.text : us.pet, set: got ? got.set : 0 }).current, field = useRef<HTMLInputElement>(null); useEffect(() => { L.here = true; return () => { L.here = false; clearTimeout(L.t); }; }, []);
  const make = () => { if (flat.value) return null; const b = (band.current = new Band(got ? got.set : set)); if (import.meta.env.DEV) (window as { __be?: Band }).__be = b; b.heard = play; b.spell(cells(got ? got.text : text), got ? got.set : set); if (got) { const look = () => { if (!L.here) return; if (b.busy) { L.t = window.setTimeout(look, 150); return; } b.tie(() => tick([12, 40, 20])); }; L.t = window.setTimeout(look, 900); } return b; };
  const spell = (t: string, k: number) => { L.text = t; L.set = k; setText(t); setSet(k); band.current?.spell(cells(t), k); }, write_ = (t: string) => spell(fits(t), L.set), color = (k: number) => { if (k === L.set) return; play("switch"); tick(5); spell(L.text, k); };
  const keep = (m: Made) => setList((l) => { const n = [m, ...l.filter((q) => q.text !== m.text || q.set !== m.set || q.who !== m.who)].slice(0, 12); save(KEPT, n); return n; });
  const tie = () => { const b = band.current; field.current?.blur(); if (!b) { keep({ text, set, who: holder.value, at: Date.now() }); setView("tied"); play("string"); return; } if (busy) return; setBusy(true); play("tap"); const go = () => { if (!L.here) return; if (b.busy) { L.t = window.setTimeout(go, 100); return; } b.tie(() => { tick([12, 40, 20]); setBusy(false); setView("tied"); keep({ text, set, who: holder.value, at: Date.now() }); }); }; go(); };
  const change = (t = text, k = set) => { play("tap"); setAsk(false); setKept(false); band.current?.loosen(); setView("make"); setTimeout(() => L.here && spell(t, k), 250); };
  const send = async (who: Who) => { const l = link("bead", write({ text, set, who, at: 0 })); if (!l) { say(NOWHERE); return; } const r = await shareLink(text.trim() ? `I made you something. It says ${text.trim()}.` : "I made you something.", l); if (r === "copied") say("Copied. Paste it in your chat."); }, give = () => { play("tap"); if (holder.value) void send(holder.value); else setAsk(true); };
  const picture = async () => { const b = band.current; if (!b || busy) return; play("shutter"); setBusy(true); try { const shot = await snap(() => b.portrait(1.14), () => {}, 1480, 1298); if (!shot) throw 0; const im = await decode(shot), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d")!.drawImage(im, 0, 0); if ("close" in im) im.close(); const o = await toBlob(await onPaper([c], got && view === "got" ? `From ${names()[got.who ?? "a"]}, tied twice` : "Tied with one red dot", Date.now()), .94); if (!o) throw 0; if ((await sendPicture(o, "bracelet.jpg")) === "saved") say("Saved to your pictures."); } catch { say("That didn't work, sorry."); } finally { if (L.here) setBusy(false); } };
  const at = (e: PointerEvent): [number, number] => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2], to = names()[other(holder.value ?? "b")], from = got && names()[got.who ?? "a"];
  return <Window name="Bracelets" class="bd" make={make} over={<div class="bd-o" onPointerDown={(e) => { if (e.button > 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } L.id = e.pointerId; field.current?.blur(); band.current?.down(...at(e)); }} onPointerMove={(e) => { if (e.pointerId === L.id) band.current?.move(...at(e)); }} onPointerUp={(e) => { if (e.pointerId !== L.id) return; L.id = 0; band.current?.up(...at(e)); }} onPointerCancel={(e) => { L.id = 0; band.current?.up(...at(e)); }}>{flat.value && <div class="bd-f"><Mini m={{ text, set, who: null, at: 0 }} hit={() => play("tap")} /></div>}</div>}>
    {view === "make" ? <>
      <label class="bd-w"><span class="unseen">What it says</span><input ref={field} class="in" value={text} maxLength={40} placeholder="What should it say?" autocomplete="off" autocapitalize="characters" spellcheck={false} enterkeyhint="done" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} onInput={(e) => { const was = e.currentTarget.value, q = fits(was); if (q !== was) { e.currentTarget.value = q; if (q.length < was.length - 1) play("no", .5); } write_(q); }} /><button type="button" aria-label="Put a heart on it" onClick={() => { play("tap", .7); write_(text + HEART); }}><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 20.300C8.300 17 3 13.100 3 8.700 3 5.900 5.200 4 7.600 4c1.900 0 3.500 1 4.400 2.700C12.900 5 14.500 4 16.400 4 18.800 4 21 5.900 21 8.700c0 4.400-5.300 8.300-9 11.600Z" /></svg></button></label>
      <div class="cps bd-i">{ideas().map((w) => <button type="button" key={w} onClick={() => { play("tap", .7); write_(w); }}>{w}</button>)}</div>
      <div class="bd-s" role="radiogroup" aria-label="Its colours">{SETS.map((s, k) => <button type="button" role="radio" key={s.name} aria-checked={set === k} aria-label={s.name} onClick={() => color(k)}><Ball c={s.balls[0]} /><Ball c={s.balls[1]} /><Ball c={s.thin} /></button>)}</div>
      <button type="button" class="bt go w" disabled={busy} onClick={tie}>Tie it</button>
      {list.length > 0 && <div class="bd-l" role="group" aria-label="Made so far">{list.map((m) => <Mini key={`${m.at}${m.text}`} m={m} hit={() => { play("tap", .7); spell(m.text, m.set); }} />)}</div>}</>
    : <>{view === "got" && got ? <><h2>{from} made this for you.</h2><p>{kept ? "It's in your collection now. Wear it in good health." : "Turn it with your finger. The red one is tied twice."}</p></> : <><h2>Tied.</h2><p>The red one holds both ends. That's its whole job.</p></>}
      {ask ? <Holding then={(w) => { setAsk(false); void send(w); }} /> : view === "got" && got ? <div class="duo">{!kept ? <button type="button" class="bt go" onClick={() => { play("seal"); tick(14); keep({ ...got, at: Date.now() }); setKept(true); band.current?.wave(); }}>Keep it</button> : <button type="button" class="bt go" onClick={() => change("", (got.set + 1) % SETS.length)}>Make one back</button>}{!flat.value && <button type="button" class="bt" disabled={busy} onClick={() => void picture()}><I n="save" s={20} />Picture</button>}</div>
        : <div class="duo"><button type="button" class="bt go" onClick={give}><I n="share" s={20} />For {to}</button>{!flat.value && <button type="button" class="bt" disabled={busy} onClick={() => void picture()}><I n="save" s={20} />Picture</button>}</div>}
      <div class="lns">{view === "got" ? <button type="button" class="ln" onClick={() => change("", 0)}>Make a new one</button> : <><button type="button" class="ln" onClick={() => change()}>Change it</button><button type="button" class="ln" onClick={() => change("", (set + 1) % SETS.length)}>Another one</button></>}</div></>}
  </Window>;
}
