import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { calm, device, say, shiver } from "../app/state";
import { us } from "../content";
import { buzz } from "../lib/haptic";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { photo as known, photos } from "../photos";
import { dropOrder, keepOrder, newId, orders, shots, STEPS, type Item, type Order, type What } from "./booth/keep";
import { can, LOOKS, make, shapeOf, SIZES, titleOf } from "./booth/make";
import { looks, orderLink, own, price, PRICE, sizeNo, total } from "./booth/order";
import { print } from "./booth/print";
import { toBlob } from "./draw";
import { Halves, Room, useWide } from "./parts";
import { holder, names, other } from "./two";

/* Posters, postcards and polaroids, drawn from the photos on this phone. An order travels as a link, and it is paid in long
   looks: ten seconds into each other's eyes, and nobody laughs. */
const NAMES: Record<What, string> = { poster: "Poster", postcard: "Postcard", polaroid: "Polaroid" };
/** all but the pages out of our scrapbook: those are long and narrow, and full of writing */
const PICS = () => photos.filter((p) => !p.r || p.r > .6), tick = (p: number | number[]) => { if (shiver.value) buzz(p); };
type View = "shop" | "bag" | "orders";
/** one thing of the shop, small */
function Small({ it }: { it: Item }) {
  const el = useRef<HTMLSpanElement>(null), [gone, setGone] = useState(!it.photo);
  useEffect(() => { let here = true; if (!it.photo) return; void make(it, 300).then((c) => here && el.current?.replaceChildren(c)).catch(() => here && setGone(true)); return () => { here = false; }; }, [it.what, it.look, it.photo, it.text]);
  return <span class={`pr-i${shapeOf(it) > 1 ? " w" : ""}`} style={{ aspectRatio: String(shapeOf(it)) }} ref={el}>{gone && <I n="camera" s={20} />}</span>;
}
function Count({ n, set, label }: { n: number; set: (n: number) => void; label: string }) { return <div class="cnt" role="group" aria-label={label}><button type="button" aria-label="One less" disabled={n < 2} onClick={() => { play("tap"); set(n - 1); }}><I n="minus" s={18} /></button><b aria-live="polite">{n}</b><button type="button" aria-label="One more" disabled={n > 19} onClick={() => { play("tap"); set(n + 1); }}><I n="plus" s={18} /></button></div>; }
const Lines = ({ list, note }: { list: Item[]; note?: string }) => (
  <><ul class="tg-l">{list.map((i, k) => <li key={k}><span>{i.n} × {NAMES[i.what]} {i.size}</span><i /><b>{price(i)}</b><small>{i.photo ? titleOf(i) : "A photo from the mirror"}</small></li>)}</ul><p class="tg-t"><span>Altogether</span><b>{looks(total(list))}</b></p>{note && <p class="tg-n">{"\u201c"}{note}{"\u201d"}</p>}</>
);
/** paying: a finger on the mirror, and ten seconds into each other's eyes. Whoever laughs has to begin again */
const LONG = 10;
function Pay({ o }: { o: Order }) {
  const all = total(o.items), [n, set] = useState(Math.min(all, o.paid ?? 0)), [k, setK] = useState(0), [word, setWord] = useState(""), done = n >= all, to = names()[other(holder.value ?? "b")], L = useRef({ on: false, t0: 0, raf: 0, s: 0 }).current;
  const end = () => { cancelAnimationFrame(L.raf); L.on = false; }; useEffect(() => end, []);
  const start = () => { if (L.on || done) return; L.on = true; L.t0 = performance.now(); L.s = 0; setWord(""); play("glow", .6); tick(10); const go = () => { const t = (performance.now() - L.t0) / 1000; if (!L.on) return; if (t >= LONG) { end(); const m = n + 1; set(m); setK(0); play(m >= all ? "chime" : "answer", 1); tick(m >= all ? [20, 40, 20] : 16); setWord(m >= all ? "" : "That was a good one."); void keepOrder({ ...o, paid: m }); return; } if (Math.floor(t) !== L.s) { L.s = Math.floor(t); play("tick", .7); tick(5); } setK(t / LONG); L.raf = requestAnimationFrame(go); }; go(); }, stop = () => { if (!L.on) return; const t = (performance.now() - L.t0) / 1000; end(); setK(0); if (t > .4) { play("no", .6); setWord("Somebody laughed. Once more."); } else setWord("Keep your finger on it."); };
  return <div class="pay"><span class="pay-r" role="img" aria-label={`${n} of ${all} paid`}>{Array.from({ length: Math.min(all, 42) }, (_, i) => <i key={i} class={i < n ? "on" : ""} />)}</span>
    {done ? <p class="pay-d"><I n="check" s={19} />Paid. Nobody blinked.</p> : <div class="pay-m"><button type="button" class={k ? "on" : ""} style={{ "--k": k }} aria-label={`Hold it down for ten seconds. Look ${n + 1} of ${all}`} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ } start(); }} onPointerUp={stop} onPointerCancel={stop} onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }} onKeyUp={stop} onBlur={stop}><b>{k ? Math.ceil(LONG * (1 - k)) : <I n="finger" s={28} />}</b></button><p aria-live="polite">{k ? `Not here. Look at ${to}.` : word || (n ? `Look ${n + 1} of ${all}. You know how it works.` : `Hold the mirror, look into ${to}'s eyes for ten seconds, and don't laugh.`)}</p></div>}</div>;
}
const None = ({ icon, head, text, back, to }: { icon: "bag" | "print"; head: string; text: string; back: string; to: () => void }) => <div class="none"><span><I n={icon} s={38} /></span><h2>{head}</h2><p>{text}</p><button class="bt go" type="button" onClick={() => { play("tap"); to(); }}>{back}</button></div>;

export function PrintsPage({ photo, straight }: { photo?: string; straight?: boolean }) {
  const [view, setView] = useState<View>(straight ? "orders" : "shop"), [bag, setBag] = useState<Item[]>(() => load<Item[]>("darpan-bag", [])), [all, setAll] = useState<Order[]>([]), [mine, setMine] = useState<{ id: string; t: string; u: string }[]>([]), wide = useWide();
  const me = holder.value ?? "b", to = names()[other(me)], first = photo ?? (PICS().find((p) => p.id === "014") ?? PICS()[0]).id;
  const best = (what: What, look: number, id: string) => (can(what, look, id) ? look : Math.max(0, LOOKS[what].findIndex((_, i) => can(what, i, id))));
  const [it, setIt] = useState<Item>(() => ({ what: "poster", look: best("poster", 0, first), photo: first, size: "A4", n: 1, text: "" })), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [name, setName] = useState(names()[me]), [msg, setMsg] = useState(""), [put, setPut] = useState(0), [open, setOpen] = useState(!!straight), [wait, setWait] = useState(true);
  const stage = useRef<HTMLSpanElement>(null), hung = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), was = useRef<View | null>(null), from = useRef<[number, number] | null>(null), wish = useRef(0), reload = () => void orders().then((o) => { setAll(o); setOpen(true); });
  useEffect(() => { reload(); addEventListener("darpan:orders", reload); let u: string[] = []; void shots().then((s) => { const l = s.flatMap((q) => q.pics.map((b, k) => ({ id: `${q.id}.${k}`, t: q.text, u: URL.createObjectURL(b) }))); u = l.map((q) => q.u); setMine(l); }); return () => { removeEventListener("darpan:orders", reload); u.forEach((q) => URL.revokeObjectURL(q)); }; }, []);
  // a photo straight from the mirror is the first one in the row
  useEffect(() => { if (photo && !photo.includes(".") && mine.length) { const m = mine.find((q) => q.id.startsWith(`${photo}.`)); if (m) setIt((i) => (i.photo === photo ? { ...i, photo: m.id, look: best(i.what, i.look, m.id) } : i)); } }, [mine]);
  useEffect(() => save("darpan-bag", bag), [bag]);
  useEffect(() => { if (was.current !== view) { was.current = view; top.current?.closest(".rm-g")?.scrollTo(0, 0); } setMsg(""); }, [view]);
  // the chosen picture comes to the middle of its own row, without moving the page
  useEffect(() => { const r = row.current, o = r?.querySelector(".on"); if (view !== "shop" || !r || !o) return; const a = r.getBoundingClientRect(), b = o.getBoundingClientRect(); r.scrollLeft += b.left - a.left - (a.width - b.width) / 2; }, [view, mine.length, it.photo, wide]);
  // the thing itself, drawn again whenever something about it changes. Another photo or another thing turns round first
  useEffect(() => { if (view !== "shop") return; const no = ++wish.current; let here = true; const k = `${it.what}${it.photo}${it.look}`, turn = hung.current?.dataset.k !== k; if (turn) setWait(true); const t = setTimeout(() => void make(it, shapeOf(it) > 1 ? 1100 : 860).then((c) => { const s = stage.current, h = hung.current; if (!here || no !== wish.current || !s || !h) return; if (h.dataset.k !== k) { h.classList.remove("new"); void h.offsetWidth; h.classList.add("new"); } h.dataset.k = k; s.replaceChildren(c); setWait(false); }).catch(() => here && setWait(false)), turn ? 60 : 240); return () => { here = false; clearTimeout(t); }; }, [view, it.what, it.look, it.photo, it.text]);

  const every = [...mine.map((m) => m.id), ...PICS().map((p) => p.id)], choose = (id: string) => setIt((i) => ({ ...i, photo: id, look: best(i.what, i.look, id) })), turn = (d: number) => { const k = every.indexOf(it.photo); play("page", .7); tick(6); choose(every[(k + d + every.length) % every.length]); };
  const kind = (what: What) => setIt({ ...it, what, look: best(what, 0, it.photo), size: SIZES[what][0][0] });
  useEffect(() => { clearTimeout(put); setPut(0); }, [it]);
  const inBag = () => { play("ting", 1); tick(16); setBag((b) => { const same = b.findIndex((q) => q.what === it.what && q.look === it.look && q.photo === it.photo && q.size === it.size && q.text === it.text.trim()); return same < 0 ? [...b, { ...it, text: it.text.trim() }] : b.map((q, i) => (i === same ? { ...q, n: Math.min(20, q.n + it.n) } : q)); }); clearTimeout(put); setPut(window.setTimeout(() => setPut(0), 1900)); };
  const keep = async (send: boolean) => { if (busy) return; play("tap"); setBusy(true); try { const b = await toBlob(await make(it, 1754)); if (!b) return; const f = `${it.what}-${titleOf(it).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36)}.jpg`; if (send) { if ((await sendPicture(b, f)) === "saved") say("Saved to your pictures."); } else { download(b, f); say("Saved to your pictures."); } } catch { say("That did not work. Try once more."); } finally { setBusy(false); } };
  const send = async (o: Order, words: string) => { const l = await orderLink(o); if (!l) { setMsg("Put the website online first, then an order can travel as a link."); return; } const r = await shareLink(words, l); setMsg(r === "shared" ? "It is on its way." : r === "copied" ? "Copied. Paste it in your chat." : ""); }, words = (o: Order) => `${o.name} ordered prints. The price: ${looks(total(o.items))}, ten seconds each. No laughing.`;
  const order = async () => { const o: Order = { id: newId(), at: Date.now(), name: name.trim() || names()[me], note: note.trim(), items: bag, step: 0, mine: true }; play("chime", 4); tick([20, 40, 14]); await keepOrder(o); setBag([]); setNote(""); setView("orders"); setTimeout(() => void send(o, words(o)), 350); };
  const move = async (o: Order, step: number) => { play(step > o.step ? "glow" : "wipe", .8); tick(14); await keepOrder({ ...o, step }); };
  const portraits = async (o: Order) => { setMsg("Getting them ready"); try { for (const i of o.items.filter(own)) { const b = await toBlob(await make(i, 1754)); if (b) await sendPicture(b, `${i.what}-${i.size}.jpg`); } setMsg("Send them in the same chat."); } catch { setMsg("One of the photos is not on this device any more."); } };
  const paper = async (o: Order) => { play("tap"); setMsg("Drawing the sheets"); try { await print(o.items, (a, b) => setMsg(`Drawing sheet ${a} of ${b}`)); setMsg(""); } catch { setMsg("The sheets could not be drawn here. Try it on a computer."); } }, cost = PRICE[it.what][sizeNo(it)] * it.n, count = bag.reduce((a, i) => a + i.n, 0);

  const wishes: ComponentChildren = <>
    <Halves label="What would you like" of={(Object.keys(NAMES) as What[]).map((w): [What, string] => [w, NAMES[w]])} now={it.what} pick={kind} />
    <div class="pics" ref={row} role="radiogroup" aria-label="Which photo">
      {mine.map((m) => <button key={m.id} type="button" role="radio" aria-checked={it.photo === m.id} class={it.photo === m.id ? "on" : ""} aria-label={m.t || "A photo you took here"} onClick={() => { play("tap"); choose(m.id); }}><img src={m.u} alt="" /></button>)}
      {PICS().map((p) => <button key={p.id} type="button" role="radio" aria-checked={it.photo === p.id} class={it.photo === p.id ? "on" : ""} aria-label={p.note} onClick={() => { play("tap"); choose(p.id); }}><Pic id={p.id} h={240} box={.8} /></button>)}
    </div>
    <div class="cps" role="group" aria-label="How it looks">{LOOKS[it.what].map((l, i) => can(it.what, i, it.photo) && <button key={l} type="button" aria-pressed={it.look === i} onClick={() => { play("switch"); setIt({ ...it, look: i }); }}>{l}</button>)}</div>
    <input class="in" aria-label="What it says" value={it.text} maxLength={48} placeholder={known(it.photo).note || `${us.her} and ${us.from}`} enterkeyhint="done" onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onInput={(e) => setIt({ ...it, text: e.currentTarget.value })} />
    {SIZES[it.what].length > 1 ? <div class="cps sz" role="group" aria-label="How big">{SIZES[it.what].map(([s, cm]) => <button key={s} type="button" aria-pressed={it.size === s} onClick={() => { play("tap"); setIt({ ...it, size: s }); }}>{s}<small>{cm}</small></button>)}</div> : <p class="pr-s">{SIZES[it.what][0].join(", ")}</p>}
  </>;
  const also = <div class="lns"><button type="button" class="ln" disabled={busy} onClick={() => void keep(false)}>Save it now</button>{canSendPictures() && <button type="button" class="ln" disabled={busy} onClick={() => void keep(true)}>Send it to somebody</button>}</div>;
  const buy = <div class="buy"><Count n={it.n} set={(n) => setIt({ ...it, n })} label="How many" /><button class="bt go" type="button" onClick={inBag}><I n={put ? "check" : "bag"} s={21} /><span>{put ? "It's in the bag" : "Into the bag"}<small>{looks(cost)}</small></span></button></div>;
  const badge = (n: number) => (n ? <small>{n}</small> : null);

  return <Room name="Prints" class={`pr on-${view}`} foot={view !== "shop" ? undefined : wide ? <>{wishes}{buy}{also}</> : buy}>
    <div ref={top}>
      <div class="pr-n"><Halves label="The print shop" of={[["shop", "Prints"], ["bag", <>Bag{badge(count)}</>], ["orders", <>Orders{badge(all.length)}</>]]} now={view} pick={setView} /></div>

      {view === "shop" && <><div class={`pr-w ${it.what}`} onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const f = from.current; from.current = null; if (!f) return; const dx = e.clientX - f[0]; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - f[1])) turn(dx < 0 ? 1 : -1); }} onPointerCancel={() => { from.current = null; }}>
        <div class={`pr-h${wait ? " wt" : ""}${calm.value ? " still" : ""}`} ref={hung} style={{ "--r": shapeOf(it) }}><span class="pr-p" ref={stage} role="img" aria-label={`${NAMES[it.what]}: ${titleOf(it)}`} /></div></div>
        {!wide && <div class="pr-o">{wishes}{also}</div>}</>}

      {view === "bag" && (bag.length ? <div class="bag">
        <ul class="bag-l">{bag.map((b, i) => <li key={i} style={{ "--i": i }}><div><Small it={b} /></div><div><h3>{titleOf(b)}</h3><p>{NAMES[b.what]} {b.size}, {LOOKS[b.what][b.look].replace(/^[A-Z]/, (c) => c.toLowerCase())}</p><div class="bag-r"><Count n={b.n} label={`How many of ${titleOf(b)}`} set={(n) => setBag(bag.map((q, k) => (k === i ? { ...q, n } : q)))} /><button class="mi" type="button" aria-label="Take it out of the bag" onClick={() => { play("wipe", .8); setBag(bag.filter((_, k) => k !== i)); }}><I n="trash" s={19} /></button></div></div></li>)}</ul>
        <form class="tg" onSubmit={(e) => { e.preventDefault(); void order(); }}>
          <h2>To {to}<small>By hand, and by candlelight</small></h2><Lines list={bag} />
          <label class="fld"><span>Your name</span><input class="in" value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} /></label>
          <label class="fld"><span>Anything {to} should know</span><textarea class="in" rows={2} maxLength={200} value={note} placeholder="Deliver it yourself. Stay for dinner." onInput={(e) => setNote(e.currentTarget.value)} /></label>
          <button class="bt w go" type="submit"><I n="share" s={20} />Order it from {to}</button>
          <p class="tg-f">No money. A long look is ten seconds into each other's eyes, without laughing.</p>
        </form>
      </div> : <None icon="bag" head="Nothing in the bag yet" text="Pick a photo and make a poster, a postcard or a polaroid out of it." back="Back to the prints" to={() => setView("shop")} />)}

      {view === "orders" && open && (all.length ? <><p class="ords-m" role="status">{msg}</p><div class={`ords${all.length === 1 ? " one" : ""}`}>{all.map((o) => (
        <article class="tg" key={o.id}>
          <h2>{o.mine ? "Your order" : `Order from ${o.name}`}<small>{new Date(o.at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</small></h2>
          <div class="tg-p">{o.items.slice(0, 3).map((i, k) => <Small key={k} it={i} />)}</div><Lines list={o.items} note={o.note} />
          <ol class="stp" aria-label={`Status: ${STEPS[o.step]}`}>{STEPS.map((s, i) => { const k = i < o.step ? "past" : i === o.step ? "now" : ""; return <li key={s} class={k}>{o.mine ? <span><i />{s}</span> : <button type="button" aria-pressed={i === o.step} onClick={() => void move(o, i)}><i />{s}</button>}</li>; })}</ol>
          {!o.mine && <p class="tg-f">{o.items.some((i) => !i.photo) ? `One photo was taken in the mirror. ${o.name} sends it to you in the chat.` : `Tap a mirror to say how far you are, then tell ${o.name}.`}</p>}
          {o.mine && <Pay o={o} />}
          <div class="duo">{o.mine ? <button class="bt go" type="button" onClick={() => { play("tap"); void send(o, words(o)); }}><I n="share" s={19} />Send it to {to}</button> : <><button class="bt" type="button" onClick={() => void paper(o)}><I n="print" s={19} />Print it</button><button class="bt go" type="button" onClick={() => { play("tap"); void send(o, o.step === 3 ? `Your prints are in your hands. That makes ${looks(total(o.items))}. I'm ready when you are.` : `News about your prints: ${STEPS[o.step].toLowerCase()}.`); }}><I n="share" s={19} />Tell {o.name}</button></>}</div>
          <div class="lns">{o.mine && o.items.some(own) && <button type="button" class="ln" onClick={() => void portraits(o)}>Send your own photos too</button>}{o.mine && <button type="button" class="ln" onClick={() => void paper(o)}>Print it here</button>}<button type="button" class="ln" onClick={() => { play("tap"); void dropOrder(o.id); }}>{o.mine ? "Cancel it" : "Remove it"}</button></div>
        </article>
      ))}</div></> : <None icon="print" head="No orders yet" text={`Orders from this ${device} show up here, and so do orders that come with a link.`} back="Look at the prints" to={() => setView("shop")} />)}
    </div>
  </Room>;
}
