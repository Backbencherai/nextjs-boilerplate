import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { calm, go, say, shiver, swap } from "../app/state";
import { letters, todo, us, type Letter } from "../content";
import { buzz } from "../lib/haptic";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import { ratio } from "../photos";
import { dotOf, without } from "../world/lettering";
import { Bar, Room, useDialog } from "./parts";

/* Six letters, each for its own moment. What keeps an envelope shut is the dot. And because none of these letters is the end of
   anything, none of them ends with a full stop: the dot sits there instead, and it leads to the next one. */
const PAPERS = [["#eba11f", "#f7cf78"], ["#2c4a9c", "#a9c4ea"], ["#ee8ba2", "#f6bccb"], ["#2f8a53", "#a5d6b6"], ["#e77b30", "#f5b88b"], ["#74396a", "#d5b6dd"], ["#0f8480", "#98d3cd"]], LIGHT = [0, 2];
const paperOf = (i: number) => PAPERS[i % PAPERS.length], textOf = (l: Letter) => (l.plain && without(us.sign).kind === "stop" ? l.plain : l.text).map((q) => q.replaceAll("{pet}", us.pet || us.her));
const titleOf = (l: Letter) => (l.own ? "Right now" : `When ${l.when}`);

/** the envelope from behind, closed with the dot: it is pressed, it jumps away, and everything opens */
function Arrives({ i, l, done }: { i: number; l: Letter; done: () => void }) {
  const [step, set] = useState(0), gone = useRef(false), [e] = paperOf(i);
  const open = () => { if (gone.current) return; gone.current = true; play("pick"); play("seal"); if (shiver.value) buzz([10, 50, 8]); set(1); [[340, 2, "paper"], [860, 3, "page"], [1500, 4, ""]].forEach(([ms, s, q]) => setTimeout(() => { set(s as number); if (q) play(q as string, .9); if (s === 4) done(); }, ms as number)); };
  return <div class={`en-w s${step}`} onClick={open}><div class="en" style={{ "--e": e }} data-p={i % 6}><i class="en-in" /><i class="en-l" /><i class="en-po"><i /></i><i class="en-pb"><i /></i><i class="en-fl"><i /><i /></i><button type="button" class="dt en-d" aria-label="Open the envelope" /></div><p class="lead">{l.own ? `Open it now` : `Open it when ${l.when}`}</p></div>;
}
/** her name, and the smallest thing in it */
function NameOf() {
  const el = useRef<HTMLParagraphElement>(null), [d, set] = useState<ReturnType<typeof dotOf> | null>(null), [off, take] = useState(false), [size, fit] = useState(60);
  useLayoutEffect(() => { let here = true; void document.fonts.load('800 60px Baloo', us.sign).catch(() => {}).then(() => { if (!here) return; const q = dotOf(us.sign, "800 SIZE Baloo"); set(q); fit(Math.min(92, (el.current?.offsetWidth ?? 300) / (q.w + .2))); }); return () => { here = false; }; }, []);
  return <div class="x-n"><p ref={el} class={off ? "off" : ""}>{d && <span style={{ fontSize: `${size}px` }}><i class="bl"><button type="button" class="dt" aria-label={off ? "Put the dot back" : "Take the dot away"} style={{ "--to": (d.y + .30) * size, fontSize: `${d.r * 2.1 * size}px`, left: `${d.x * size}px`, bottom: `${(d.y - d.r * 1.05) * size}px` }} onClick={() => { play(off ? "click" : "small"); if (shiver.value) buzz(8); take(!off); }} /></i>{d.text}</span>}</p><small role="status">{off ? "See? Nobody knows who that is. Put it back." : "Take the dot away. Just to see."}</small></div>;
}
/** what one can do with this letter, apart from reading it */
function Also({ l }: { l: Letter }) {
  const [night, dim] = useState(false), [did, tick] = useState<number[]>([]), [party, cheer] = useState(0);
  useEffect(() => { if (!night) return; const key = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); dim(false); }; addEventListener("keydown", key, true); return () => removeEventListener("keydown", key, true); }, [night]);
  const send = async () => { play("tap"); const r = await shareText("."); if (r === "copied") say(`Copied. Now send it to ${us.from}.`); };
  if (l.has === "night") return <><button type="button" class="bt" onClick={() => { play("switch"); dim(true); }}><I n="moon" s={20} />Turn off the light</button>{night && <div class="nt" role="button" aria-label="Turn the light on again" tabIndex={-1} onClick={() => { play("switch"); dim(false); }}><p>Breathe with it</p><i class="nt-x"><i class="nt-y"><i class="dt" /></i></i></div>}</>;
  if (l.has === "dot") return <button type="button" class="bt" onClick={() => void send()}><I n="share" s={20} />Send me one dot</button>;
  if (l.has === "todo") return <ul class="x-t">{todo.map((t, i) => <li key={t}><button type="button" role="checkbox" aria-checked={did.includes(i)} onClick={() => { const on = !did.includes(i); play(on ? "click" : "no"); if (on && shiver.value) buzz(10); tick(on ? [...did, i] : did.filter((q) => q !== i)); if (on && !did.length) say("One whole dot more than nothing."); }}><i aria-hidden="true">{did.includes(i) && <I n="check" s={20} />}</i>{t}</button></li>)}</ul>;
  if (l.has === "name") return <NameOf />;
  if (l.has === "party") return <><button type="button" class="bt" onClick={() => { play("cheer"); if (shiver.value) buzz([12, 40, 12, 40, 24]); cheer(party + 1); }}><I n="star" s={20} />Celebrate, now</button>{party > 0 && <div class="cf" key={party} aria-hidden="true">{Array.from({ length: 54 }, (_, k) => { const r = (n: number) => { const x = Math.sin((k + 1) * n + party) * 9999; return x - Math.floor(x); }; return <i key={k} style={{ "--x": `${(r(12.9) * 104 - 2).toFixed(1)}vw`, "--d": `${(r(7.7) * 1.1).toFixed(2)}s`, "--t": `${(2.3 + r(3.1) * 1.9).toFixed(2)}s`, "--w": `${((r(5.3) - .5) * 34).toFixed(0)}vw`, "--s": `${(11 + r(9.1) * 13).toFixed(0)}px`, "--c": ["#f0a60c", "#22408f", "#1f7f45", "#f08fa6", "#e8701a", "#6fb4dc", "#6c2c5e", "#8ccba4"][k % 8] }} />; })}</div>}</>;
  return null;
}
/** the letter itself */
function Sheet({ n, l }: { n: number; l: Letter }) {
  const text = textOf(l), [off, leave] = useState(false), held = useRef(0), paper = useRef<HTMLDivElement>(null), [warm, set] = useState<[number, number] | null>(null), next = (n + 1) % letters.length;
  const on = () => { if (off) return; leave(true); play("leap"); if (shiver.value) buzz(12); setTimeout(() => { swap({ id: "letters", n: next }); }, calm.value ? 60 : 620); };
  // one finger on the page, and there is another one on the other side
  const beat = () => { play("beat", .8); if (shiver.value) buzz([16, 110, 11]); }, down = (e: PointerEvent) => { if (l.has !== "hold" || (e.target as HTMLElement).closest("button")) return; const r = paper.current!.getBoundingClientRect(), at: [number, number] = [e.clientX - r.left, e.clientY - r.top]; clearInterval(held.current); held.current = window.setTimeout(() => { set(at); beat(); held.current = window.setInterval(beat, 980); }, 260); }, up = () => { clearTimeout(held.current); clearInterval(held.current); set(null); };
  useEffect(() => up, []);
  return <div class="ls-d"><article class={`lt${l.has === "hold" ? " ho" : ""}`} ref={paper} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={(e) => { if (l.has === "hold") e.preventDefault(); }}>
    <p>{l.own ? us.her : us.pet || us.her},</p>{text.map((q, k) => <p key={k}>{k < text.length - 1 || l.own ? q : <>{q.replace(/\s*\S+$/, "")} <span class="nb">{q.match(/\S+$/)?.[0]}<button type="button" class={`dt lt-o${off ? " off" : ""}`} aria-label="No full stop: on to the next letter" onClick={on} /></span></>}</p>)}{l.own && <p class="lt-e"><button type="button" class={`dt lt-o${off ? " off" : ""}`} aria-label="On to the next letter" onClick={on} /></p>}<p class="by">{us.from}</p>{warm && <i class="wm" style={{ left: `${warm[0]}px`, top: `${warm[1]}px` }} />}
  </article><div class="ls-s">{l.photo && <figure class={`tp${ratio(l.photo) > 1 ? " w" : ""}`}><Pic id={l.photo} h={1000} now /></figure>}<Also l={l} /><p class="ls-z">No full stop, so it isn't the end. The dot takes you to the next one: {letters[next].own ? "the one for right now" : `when ${letters[next].when}`}.</p></div></div>;
}
function Reading({ n }: { n: number }) {
  const l = letters[n], el = useDialog<HTMLElement>(), [open, set] = useState(calm.value), [, c] = paperOf(n), title = titleOf(l);
  return <section class="rm lr" style={{ "--c": c }} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={el}><div class="rm-p"><div class="rm-l" aria-hidden="true" /><Bar />{open ? <div class="rm-g"><div class="rm-b"><header class="rm-t"><h1>{title}</h1></header><Sheet n={n} l={l} /></div></div> : <Arrives i={n} l={l} done={() => set(true)} />}</div></section>;
}
/** all of them, the address side up */
export function LettersPage({ n }: { n?: number }) {
  const [read, set] = useState<number[]>(() => load("bindu-read", [])), open = n !== undefined && !!letters[n], next = useMemo(() => letters.findIndex((_, i) => !read.includes(i)), [read]);
  useEffect(() => { if (!open || read.includes(n!)) return; const r = [...read, n!]; set(r); save("bindu-read", r); }, [n]);
  return <><div inert={open}><Room name="Letters" c="#f9d9a6" class="ls" lead="Each one has its moment. None of them has an end.">
    <ul class="evs">{letters.map((l, i) => <li key={l.when} style={{ "--i": i }}><button type="button" class={`ev${read.includes(i) ? " was" : ""}${LIGHT.includes(i % PAPERS.length) ? " li" : ""}`} style={{ "--e": paperOf(i)[0] }} data-p={i % 6} onClick={() => { play("tap"); go({ id: "letters", n: i }); }}><span class="ev-f">{l.photo && <span class="ev-s"><Pic id={l.photo} h={200} box={.8} /></span>}<small>{l.own ? "From " + us.from : "Open when"}</small><b>{l.own ? "right now" : l.when}</b></span>{i === (next < 0 ? 0 : next) && <i class="dt" aria-hidden="true" />}</button></li>)}</ul>
  </Room></div>{open && <Reading key={n} n={n!} />}</>;
}
