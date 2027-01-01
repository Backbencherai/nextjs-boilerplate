import { useEffect, useRef, useState } from "preact/hooks";
import { Code, CODE_MOST } from "../app/Code";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, device, mouse, say, shiver } from "../app/state";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { copyText, shareLink } from "../lib/share";
import { both, came, dayOf, holder, seedOf, signLink, signs as kept, type Came, type Signs } from "./deed/keep";
import { dated, free, inked, press, sheet, SHEET } from "./deed/paper";
import { STEPS, Thumb } from "./deed/thumb";
import { Halves, Room } from "./parts";
import { names, NOWHERE, other, type Who } from "./two";

type View = "who" | "press" | "send" | "done";
const WIDE = 1120, LONG = 1.55, tick = (ms: number | number[]) => { if (shiver.value) buzz(ms); };
/** One thumb is pressed here, the paper travels as a link, and comes back with the second one on it. Whoever holds the dot presses
    a thumb on the paper: the lines grow for as long as it is held. Two thumbs make one heart, and that heart beats. */
export function DeedPage() {
  const n = names(), from = useRef<Came>(came.value ?? { signs: kept.value, fresh: [], me: holder.value, owe: false }).current, [signs, setSigns] = useState<Signs>(from.signs), me = from.me, missing: Who | null = both(signs) ? null : signs.a ? "b" : signs.b ? "a" : null, none = !signs.a && !signs.b;
  const [turn, setTurn] = useState<Who>(missing ?? me ?? "b"), [view, setView] = useState<View>(both(signs) ? "done" : none ? "who" : me === missing ? "press" : "send"), [owe, setOwe] = useState(from.owe), [code, setCode] = useState(false), [note, tell] = useState("");
  const paper = useRef<HTMLCanvasElement>(null), blank = useRef<HTMLCanvasElement | null>(null), pad = useRef<HTMLButtonElement>(null), S = useRef({ run: 0, here: true, images: {} as Partial<Record<Who, HTMLCanvasElement>>, grown: null as Thumb | null, t0: 0, held: false, last: 0, ready: false }).current;
  /** everything as it is. now: the thumb that is being pressed; beat: how large the heart is */
  const paint = (s: Signs, o: { now?: [Who, HTMLCanvasElement, number?]; beat?: number; day?: number } = {}, g = paper.current?.getContext("2d")) => { if (!g || !blank.current) return; const u = WIDE / SHEET.w; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(blank.current, 0, 0); g.setTransform(u, 0, 0, u, 0, 0); for (const w of ["a", "b"] as const) { const right = w === "b", im = o.now?.[0] === w ? o.now[1] : s[w] && S.images[w]; if (!s[w] && o.now?.[0] !== w) free(g, right, right || !!(s.b || o.now?.[0] === "b")); if (im) press(g, im, right, o.beat, o.now?.[0] === w ? o.now[2] : 1); } if (both(s)) dated(g, dayOf(s), o.day ?? 1); };
  const keepImage = (w: Who, t: Thumb) => { const old = S.images[w]; if (old) old.width = old.height = 0; S.images[w] = inked(t, w === "b", 2.05); };
  /** two beats, like a real one */
  const beat = (s: Signs, times = 2) => { const id = ++S.run, t0 = performance.now(); if (calm.value) { paint(s); return; } let k = -1; const step = () => { if (id !== S.run || !S.here) return; const t = (performance.now() - t0) / 1000, i = Math.floor(t / .96), q = t - i * .96; if (i >= times) { paint(s); return; } if (i !== k) { k = i; play("beat"); tick([22, 120, 14]); } const b = 1 + .055 * Math.exp(-q * 9) * Math.sin(Math.min(1, q / .12) * Math.PI / 2) + .035 * Math.exp(-Math.max(0, q - .2) * 9) * (q > .2 ? 1 : 0); paint(s, { beat: b }); requestAnimationFrame(step); }; step(); };
  /** these thumbs press themselves, one after another: they came with the link */
  const perform = async (s: Signs, fresh: Who[]) => {
    const id = ++S.run, had: Signs = { ...s }; for (const w of fresh) delete had[w]; for (const w of fresh) { const t = new Thumb(s[w]!.seed), t0 = performance.now(); if (calm.value) { while (t.grow()); } else { play("pick"); await new Promise<void>((done) => { const step = () => { if (id !== S.run || !S.here) return done(); const to = Math.min(STEPS, Math.ceil(((performance.now() - t0) / 1000 / LONG) * STEPS)), most = performance.now() + 24; while (t.step < to && performance.now() < most) t.grow(); const im = inked(t, w === "b", 1.25); paint(had, { now: [w, im] }); im.width = 0; if (t.step < STEPS) requestAnimationFrame(step); else done(); }; step(); }); } if (id !== S.run || !S.here) return; keepImage(w, t); had[w] = s[w]; paint(had); play("stamp"); tick([14, 50, 20]); await new Promise((r) => setTimeout(r, 420)); }
    if (id === S.run && both(s)) { play("found", .8); beat(s, 3); }
  };
  const down = () => paper.current?.scrollIntoView({ block: "end", behavior: calm.value ? "auto" : "smooth" });
  useEffect(() => {
    S.here = true; void (async () => { blank.current = await sheet(WIDE, n); if (!S.here) return; const f = from.fresh.filter((w) => from.signs[w]), old: Signs = { ...from.signs }; for (const w of f) delete old[w]; came.value = null; paint(old); paper.current?.classList.add("on"); for (const w of ["a", "b"] as const) if (old[w]) { const t = new Thumb(old[w]!.seed); let at = performance.now(); while (t.grow()) if (performance.now() - at > 10) { await new Promise((r) => setTimeout(r, 0)); if (!S.here) return; at = performance.now(); } keepImage(w, t); } paint(old); S.ready = true; setTimeout(down, 320); if (f.length) setTimeout(() => void perform(from.signs, f), 900); else if (both(from.signs)) setTimeout(() => { if (S.here) beat(from.signs); }, 900); })();
    return () => { S.here = false; S.run++; for (const c of Object.values(S.images)) c.width = c.height = 0; if (blank.current) blank.current.width = 0; };
  }, []);
  useEffect(() => { if (S.ready) { const t = setTimeout(down, 80); return () => clearTimeout(t); } }, [view, code]);
  // the dot is held
  const level = (k: number) => pad.current?.style.setProperty("--k", k.toFixed(3));
  const start = () => {
    if (S.held || !S.ready) return; S.held = true; tell(""); const id = ++S.run, t = (S.grown = new Thumb(seedOf(turn))), t0 = performance.now(), had: Signs = { ...signs, [turn]: undefined }; pad.current?.classList.add("on"); play("pick"); tick(14); let n = 0;
    const step = () => { if (id !== S.run || !S.here || !S.held) return; const to = Math.min(STEPS, Math.ceil(((performance.now() - t0) / 1000 / LONG) * STEPS)), most = performance.now() + 24; while (t.step < to && performance.now() < most) t.grow(); const im = inked(t, turn === "b", 1.25); paint(had, { now: [turn, im] }); im.width = 0; level(t.step / STEPS); if (Math.floor(t.step / 6) !== n) { n = Math.floor(t.step / 6); play("note", 61 + [1, 5, 8, 13, 17, 20, 25, 29][n % 8] + .34); tick(7); } if (t.step < STEPS) requestAnimationFrame(step); else finish(t); }; step();
  };
  const stop = () => {
    if (!S.held) return; S.held = false; pad.current?.classList.remove("on"); const t = S.grown; S.grown = null; if (!t || t.step >= STEPS) return; const id = ++S.run, t0 = performance.now(), had: Signs = { ...signs, [turn]: undefined }, im = inked(t, turn === "b", 1.25), k0 = t.step / STEPS; play("no"); tell("A little longer. Until it's all there.");
    const step = () => { if (id !== S.run || !S.here) return; const q = (performance.now() - t0) / 420; level(Math.max(0, k0 * (1 - q))); if (q >= 1) { im.width = 0; paint(had); return; } paint(had, { now: [turn, im, 1 - q] }); requestAnimationFrame(step); }; step();
  };
  const finish = (t: Thumb) => {
    S.held = false; S.grown = null; S.run++; pad.current?.classList.remove("on"); keepImage(turn, t); const now: Signs = { ...signs, [turn]: { seed: t.seed, at: Date.now() } }; kept.value = now; if (!holder.value) holder.value = turn; setSigns(now); paint(now); play("stamp"); tick([16, 60, 24]);
    setTimeout(() => { if (!S.here) return; if (both(now)) { setOwe(me === turn); setView("done"); play("found", .8); beat(now, 3); } else setView("send"); }, 620);
  };
  useEffect(() => { if (view !== "press") return; level(0); const key = (e: KeyboardEvent) => { if (e.key !== " " && e.key !== "Enter") return; if (document.activeElement !== pad.current) return; e.preventDefault(); if (e.type === "keydown") { if (!e.repeat) start(); } else stop(); }; addEventListener("keydown", key); addEventListener("keyup", key); addEventListener("blur", stop); return () => { removeEventListener("keydown", key); removeEventListener("keyup", key); removeEventListener("blur", stop); }; }, [view, signs, turn]);
  const mine: Who = missing ? other(missing) : (me ?? turn), to = n[missing ?? other(mine)], begin = () => { play("tap"); setCode(false); tell(""); setView("press"); setTimeout(down, 60); };
  const again = () => { setTurn(mine); setOwe(false); S.run++; paint({ ...signs, [mine]: undefined }); begin(); }, here = () => { if (!missing) return; setTurn(missing); begin(); };
  const url = signLink(signs), codes = !!url && url.length < CODE_MOST, shown = code && codes;
  const send = async () => { if (!url) return say(NOWHERE); play("tap"); const r = await shareLink(both(signs) ? "Two thumbs, one heart. Here it is, whole:" : `My thumb is on our paper. Half a heart looks strange, it needs yours too:`, url); if (r !== "none") say(r === "shared" ? "It's on its way." : `Copied. Paste it in your chat with ${to}.`); }, copy = async () => { if (!url) return; play("tap"); say((await copyText(url)) ? "The link is copied." : "Could not copy it here. Use the code instead."); };
  const save = async (how: "save" | "send") => { if (!blank.current) return; play("shutter"); const c = document.createElement("canvas"); c.width = WIDE; c.height = blank.current.height; paint(signs, {}, c.getContext("2d")!); const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", .94)); c.width = 0; if (!b) return say("That didn't work, sorry."); if (how === "save") { download(b, "two-thumbs-one-heart.jpg"); say("Saved to your pictures."); } else if ((await sendPicture(b, "two-thumbs-one-heart.jpg")) === "saved") say("Saved to your pictures."); };
  const Qr = () => <><Code text={url!} label={`A code that opens the paper on the phone of ${to}`} /><button type="button" class="ln" onClick={() => setCode(false)}>Hide the code</button></>;
  return <Room name="Our paper" c="#b5d2ee" class="dd" lead="No signatures. Just two thumbs." foot={<>
    {view === "who" && <><h2>{mouse ? "Who is sitting here?" : "Who is holding this phone?"}</h2><Halves label="Whose thumb" of={(["b", "a"] as const).map((w): [Who, string] => [w, n[w]])} now={turn} pick={setTurn} /><button type="button" class="bt w go" onClick={begin}><I n="finger" s={21} />That's me</button></>}
    {view === "press" && <><h2>{missing === turn && signs[other(turn)] ? `${n[other(turn)]} was here. Now your thumb, ${n[turn]}.` : `Your thumb, ${n[turn]}.`}</h2><button type="button" class="hold" ref={pad} aria-label="Hold this to press your thumb on the paper" onPointerDown={(e) => { if (e.button > 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } start(); }} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}><i class="dt" /></button><p role="status">{note || (mouse ? "Press the dot and hold it" : "Put your thumb on the dot and hold it")}</p></>}
    {view === "send" && missing && <><h2>That's half a heart. The other half belongs to {to}.</h2>{!url && <p>Put the website online first, then the paper can travel as a link. Until then you can both press your thumbs on this {device}.</p>}
      {shown ? <Qr /> : <>{url && <><button type="button" class="bt w go" onClick={() => void send()}><I n="share" s={20} />Send it to {to}</button><div class="duo"><button type="button" class="bt" onClick={() => void copy()}><I n="link" s={19} />Copy link</button>{codes && <button type="button" class="bt" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button>}</div></>}<div class="lns"><button type="button" class="ln" onClick={here}>{to} is right here</button><button type="button" class="ln" onClick={again}>Press mine again</button></div></>}</>}
    {view === "done" && <><h2>{owe ? `Send it back, so that ${to} has the whole heart, too.` : "That's us. Put your finger on it."}</h2>
      {owe && shown ? <Qr /> : <>{owe && url && <button type="button" class="bt w go" onClick={() => void send()}><I n="share" s={20} />Send it back to {to}</button>}<div class="duo"><button type="button" class={`bt${owe && url ? "" : " go"}`} onClick={() => void save("save")}><I n="save" s={20} />Save it</button>{canSendPictures() && <button type="button" class="bt" onClick={() => void save("send")}><I n="share" s={20} />Send it</button>}{owe && codes && <button type="button" class="bt" onClick={() => { play("tap"); setCode(true); }}><I n="code" s={19} />Show code</button>}</div><div class="lns">{url && !owe && <button type="button" class="ln" onClick={() => void send()}>Send the link</button>}<button type="button" class="ln" onClick={again}>Press mine again</button></div></>}</>}
  </>}><figure class="dd-f"><canvas ref={paper} width={WIDE} height={Math.round((WIDE * SHEET.h) / SHEET.w)} role="img" aria-label={`Our paper, for ${n.b} and ${n.a}${both(signs) ? `, with both thumbs on it since ${dayOf(signs)}` : ""}`} onClick={() => { if (both(signs) && view === "done") beat(signs); }} /></figure><p class="fine">These are drawn thumbs, grown just for you two. Nobody's real fingerprint is read or kept.</p></Room>;
}
