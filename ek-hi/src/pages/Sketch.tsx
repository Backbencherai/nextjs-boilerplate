import { useEffect, useRef, useState } from "preact/hooks";
import { air, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { say, shiver } from "../app/state";
import { us } from "../content";
import { COLOURS, dye, type Sheet } from "../home/sheet";
import { hello, Plain, Sketch } from "../home/sketch";
import { buzz } from "../lib/haptic";
import { plain, written } from "../lib/hershey";
import { shareLink } from "../lib/share";
import { Halves, useWide, Window } from "./parts";
import { drawing, tilesLink } from "./sketch/keep";
import { holder, names, other } from "./two";

/* Her finger on the salt: behind it one tile after the other gets up. When it lets go, they fall. */
export function SketchPage({ code }: { /** a drawing that came with a link */ code?: string }) {
  const [how, setHow] = useState<"draw" | "write">("draw"), [text, setText] = useState(""), [hue, setHue] = useState(0), [n, setN] = useState(0), [now, setNow] = useState<"" | "stands" | "falls" | "lies">(""), [mine, setMine] = useState(false), [from, setFrom] = useState<string | null>(null), wide = useWide();
  const S = useRef<Sheet | null>(null), cv = useRef<HTMLCanvasElement>(null), typed = useRef(0), id = useRef(-1), at = useRef([0, 0, 0]), last = useRef(0), raf = useRef(0), me = holder.value, to = names()[me ? other(me) : "a"];
  const count = () => { if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; setN(S.current?.count ?? 0); }); };
  const write = (t: string) => { const s = S.current; if (!s) return; let q = written(plain(t) || plain(us.pet || us.her) || "hi", wide ? 1.3 : .8).map((l) => l.map((v) => v * 1.25)); if (!q.length) q = hello(written); s.play(q, { whole: true }); play("rain", .5); setNow("stands"); setMine(true); setFrom(null); count(); };
  const pick = (h: "draw" | "write") => { setHow(h); clearTimeout(typed.current); if (h === "write") write(text); else { S.current?.clear(); setNow(""); setMine(false); setN(0); } };
  useEffect(() => () => { clearTimeout(typed.current); cancelAnimationFrame(raf.current); }, []);
  const xy = (e: PointerEvent): [number, number] => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  const down = (e: PointerEvent) => { const s = S.current; if (!s || id.current >= 0 || e.button > 0) return; id.current = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* an old browser */ } at.current = [e.clientX, e.clientY, 0]; if (how === "write" || from) { setHow("draw"); s.clear(); setFrom(null); } (document.activeElement as HTMLElement | null)?.blur?.(); s.down(...xy(e)); };
  const move = (e: PointerEvent) => { const s = S.current; if (!s || e.pointerId !== id.current) return; if (Math.hypot(e.clientX - at.current[0], e.clientY - at.current[1]) > 7) at.current[2] = 1; if (!at.current[2]) return; const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) s.move(...xy(q)); };
  const up = (e: PointerEvent) => { const s = S.current; if (!s || e.pointerId !== id.current) return; id.current = -1; s.leave(...xy(e), !at.current[2] && e.type === "pointerup"); };
  const send = async () => { const s = S.current; if (!s?.count) return; play("tap"); const l = await tilesLink(s.lines.paths, s.hue, how === "write" || s.whole); if (!l) { say("Put the website online first, then a drawing can travel."); return; } const r = await shareLink("I drew you something. Open it and watch it fall.", l); if (r === "copied") say("Copied. Paste it in your chat."); };
  const line = !n || !now ? "Draw something. When you let go, it falls." : from && now !== "falls" ? from : now === "lies" ? `${n} little hi's. All of them fell for you.` : `${n} little hi's`;

  return <Window name="Draw" hue="violet" class="dr"
    make={() => {
      const s = flat.value ? new Plain(cv.current!) : home.value ? new Sketch(air, home.value, film) : null; if (!s) return null; S.current = s; if (import.meta.env.DEV) Object.assign(window, { __sheet: s });
      s.told = (w) => { if (w === "tile") { const t = performance.now(); count(); setNow("stands"); setMine(true); if (t - last.current > 42) { last.current = t; play("tick", .8); if (shiver.value) buzz(4); } } else if (w === "push") { play("topple", .8); setNow("falls"); } else if (w === "lies") { setNow("lies"); play("hit", 3); if (shiver.value) buzz(14); } else if (w === "stand") { setNow("stands"); play("up", .4); } else if (w === "full") say("That was the last tile. You drew with all 1,500."); };
      void (async () => { const d = code ? await drawing(code) : null; if (S.current !== s) return; if (d) { s.hue = d.hue; setHue(d.hue); s.play(d.paths, { whole: true, same: true, wait: .5 }); setNow("stands"); count(); setFrom(`${d.who ? names()[d.who] : "Somebody"} drew this for you.`); } else { if (code) say("This drawing lost a piece on the way."); s.play(hello(written), { demo: true, wait: .35 }); } play("rain", .4); })();
      return { show: (t, dt) => s.at(t, dt)!, look: (f) => { if (s instanceof Sketch) s.free = f; }, end: () => { if (s instanceof Sketch) s.close(); S.current = null; } };
    }}
    over={<div class="dr-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label="The salt. Draw on it with your finger.">{flat.value && <canvas ref={cv} />}</div>}>
    <p class="dr-n" role="status">{line}</p>
    <div class="bo-m"><Halves label="How" of={[["draw", "With my finger"], ["write", "Write it for me"]]} now={how} pick={pick} /></div>
    {how === "write" && <label class="fld"><span class="sr">What it says</span><input value={text} maxLength={24} placeholder={us.pet || us.her} enterKeyHint="done" onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onInput={(e) => { const t = e.currentTarget.value; setText(t); clearTimeout(typed.current); typed.current = window.setTimeout(() => write(t), 700); }} /></label>}
    <div class="dr-c"><div role="radiogroup" aria-label="Colours">{COLOURS.map((c, k) => <button key={c.name} type="button" class={`tl${hue === k ? " on" : ""}`} role="radio" aria-checked={hue === k} aria-label={c.name} onClick={() => { play("tap"); setHue(k); if (S.current) S.current.hue = k; }}><i style={{ background: `linear-gradient(90deg,${[0, 1, 2, 3, 4].map((i) => `${dye(k, i)} ${i * 20}% ${i * 20 + 20}%`).join(",")})` }} /></button>)}</div>
      <button type="button" class="tl rd" disabled={!n || now === "falls"} aria-label="Once more" onClick={() => { play("tap"); S.current?.again(); }}><I n="again" s={20} /></button><button type="button" class="tl rd" disabled={!n} aria-label="Wipe it away" onClick={() => { play("slide"); S.current?.clear(); setN(0); setNow(""); setMine(false); setFrom(null); setText(""); setHow("draw"); }}><I n="trash" s={20} /></button></div>
    {mine ? <button type="button" class="tl bt red bo-g" onClick={() => void send()}><I n="share" s={20} />{me ? `Send it to ${to}` : "Send it"}</button> : from && <button type="button" class="tl bt red bo-g" onClick={() => { play("tap"); S.current?.clear(); setN(0); setNow(""); setFrom(null); }}><I n="pen" s={20} />Draw one back</button>}
  </Window>;
}
