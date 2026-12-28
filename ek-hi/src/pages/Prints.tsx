import { useEffect, useRef, useState } from "preact/hooks";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { device, say } from "../app/state";
import { us } from "../content";
import { LANGUAGES } from "../lib/languages";
import { buzz } from "../lib/haptic";
import { download, sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { photo as known, photos } from "../photos";
import { dropOrder, keepOrder, newId, orders, shots, STEPS, type Item, type Order, type What } from "./booth/keep";
import { LOOKS, make, shapeOf, SIZES, titleOf } from "./booth/make";
import { loves, orderLink, own, price, PRICE, sizeNo, total } from "./booth/order";
import { print } from "./booth/paper";
import { toBlob } from "./draw";
import { Weave } from "./Letters";
import { Halves, Room, useWide } from "./parts";
import { holder, names, other } from "./two";

/* Posters, postcards and polaroids, drawn from the photos on this phone. An order travels as a link, and it is paid by saying
   it, out loud. */
const NAMES: Record<What, string> = { poster: "Poster", postcard: "Postcard", polaroid: "Polaroid" };
/** pages out of the scrapbook are whole as they are: nothing is cut out of them */
const PICS = () => photos.filter((p) => !p.r);
type View = "shop" | "bag" | "orders";
/** one thing of the shop, small */
function Small({ it }: { it: Item }) {
  const el = useRef<HTMLSpanElement>(null), [gone, setGone] = useState(!it.photo);
  useEffect(() => { let here = true; if (!it.photo) return; void make(it, 280).then((c) => here && el.current?.replaceChildren(c)).catch(() => here && setGone(true)); return () => { here = false; }; }, [it.what, it.look, it.photo, it.text]);
  return <span class="pr-i" style={{ aspectRatio: String(shapeOf(it)) }} ref={el}>{gone && <I n="camera" s={20} />}</span>;
}
function Count({ n, set, label }: { n: number; set: (n: number) => void; label: string }) {
  return <div class="tl cnt" role="group" aria-label={label}><button type="button" aria-label="One less" disabled={n < 2} onClick={() => { play("tap"); set(n - 1); }}><I n="minus" s={18} /></button><b aria-live="polite">{n}</b><button type="button" aria-label="One more" disabled={n > 19} onClick={() => { play("tap"); set(n + 1); }}><I n="plus" s={18} /></button></div>;
}
const Lines = ({ list, note }: { list: Item[]; note?: string }) => (
  <><ul class="tg-l">{list.map((i, k) => <li key={k}><span>{i.n} × {NAMES[i.what]} {i.size}</span><i /><b>{price(i)}</b><small>{i.photo ? titleOf(i) : "A photo from the domino mirror"}</small></li>)}</ul><p class="tg-t"><span>Altogether</span><b>{loves(total(list))}</b></p>{note && <p class="tg-n">{"\u201c"}{note}{"\u201d"}</p>}</>
);
/** paying: it is said, out loud, in one language after the other. Every time, one tile falls */
function Pay({ o }: { o: Order }) {
  const all = total(o.items), [n, setN] = useState(o.paid ?? 0), done = n >= all, said = n ? LANGUAGES[(n - 1) % LANGUAGES.length] : null;
  const one = () => { if (done) return; const k = n + 1; setN(k); play(k >= all ? "yes" : "hit", k >= all ? 1 : 2 + (k % 3)); buzz(k >= all ? [20, 40, 20] : 9); void keepOrder({ ...o, paid: k }); };
  return done ? <p class="pay-d"><I n="check" s={19} />Paid. Out loud, every single one.</p> : <div class="pay"><p aria-live="polite" key={n}>{said ? <><b>{said.text}</b>{said.lang}, {n} of {all}</> : <>Say it out loud, then tap. One tap for each.</>}</p><i style={{ "--v": n / all }} /><button type="button" class="tl bt w" onClick={one}><I n="heart" s={19} />{n ? "Said it" : `Pay the first of ${all}`}</button></div>;
}
const None = ({ icon, head, text, back, to }: { icon: "bag" | "print"; head: string; text: string; back: string; to: () => void }) => <div class="none"><span class="tl"><I n={icon} s={40} /></span><h2>{head}</h2><p>{text}</p><button class="tl bt red" type="button" onClick={() => { play("tap"); to(); }}>{back}</button></div>;

export function PrintsPage({ photo, straight }: { photo?: string; straight?: boolean }) {
  const [view, setView] = useState<View>(straight ? "orders" : "shop"), [bag, setBag] = useState<Item[]>(() => load<Item[]>("eh-bag", [])), [all, setAll] = useState<Order[]>([]), [mine, setMine] = useState<{ id: string; t: string; u: string }[]>([]), wide = useWide();
  const me = holder.value ?? "b", to = names()[other(me)];
  const [it, setIt] = useState<Item>({ what: "poster", look: 0, photo: photo ?? PICS()[0].id, size: "A4", n: 1, text: "" }), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [name, setName] = useState(names()[me]), [msg, setMsg] = useState(""), [put, setPut] = useState(0), [open, setOpen] = useState(!!straight);
  const stage = useRef<HTMLSpanElement>(null), hung = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), was = useRef<View | null>(null), from = useRef<[number, number] | null>(null), reload = () => void orders().then((o) => { setAll(o); setOpen(true); });
  useEffect(() => { reload(); addEventListener("eh:orders", reload); let u: string[] = []; void shots().then((s) => { const l = s.flatMap((q) => q.pics.map((b, k) => ({ id: q.pics.length > 1 ? `${q.id}.${k}` : q.id, t: q.text, u: URL.createObjectURL(b) }))); u = l.map((q) => q.u); setMine(l); }); return () => { removeEventListener("eh:orders", reload); u.forEach((q) => URL.revokeObjectURL(q)); }; }, []);
  useEffect(() => save("eh-bag", bag), [bag]);
  useEffect(() => { if (was.current !== view) { was.current = view; top.current?.closest(".rm-g")?.scrollTo(0, 0); } setMsg(""); }, [view]);
  // the chosen picture comes to the middle of its own row, without moving the page
  useEffect(() => { const r = row.current, o = r?.querySelector(".on"); if (view !== "shop" || !r || !o) return; const a = r.getBoundingClientRect(), b = o.getBoundingClientRect(); r.scrollLeft += b.left - a.left - (a.width - b.width) / 2; }, [view, mine.length, it.photo, wide]);
  // the thing itself, drawn again whenever something about it changes. Another photo or another thing gets up anew
  useEffect(() => { if (view !== "shop") return; let here = true; const t = setTimeout(() => void make(it, shapeOf(it) > 1 ? 1000 : 820).then((c) => { const s = stage.current, h = hung.current; if (!here || !s || !h) return; const k = `${it.what}${it.photo}${it.look}`; if (h.dataset.k !== k) { h.classList.remove("new"); void h.offsetWidth; h.classList.add("new"); } h.dataset.k = k; s.replaceChildren(c); }).catch(() => {}), 60); return () => { here = false; clearTimeout(t); }; }, [view, it.what, it.look, it.photo, it.text]);

  const every = [...mine.map((m) => m.id), ...PICS().map((p) => p.id)], turn = (d: number) => { const k = every.indexOf(it.photo); play("topple", .7); buzz(6); setIt({ ...it, photo: every[(k + d + every.length) % every.length] }); };
  const kind = (what: What) => setIt({ ...it, what, look: 0, size: SIZES[what][0][0] });
  useEffect(() => { clearTimeout(put); setPut(0); }, [it]);
  const inBag = () => { play("drop"); buzz(16); setBag((b) => { const same = b.findIndex((q) => q.what === it.what && q.look === it.look && q.photo === it.photo && q.size === it.size && q.text === it.text.trim()); return same < 0 ? [...b, { ...it, text: it.text.trim() }] : b.map((q, i) => (i === same ? { ...q, n: Math.min(20, q.n + it.n) } : q)); }); clearTimeout(put); setPut(window.setTimeout(() => setPut(0), 1900)); };
  const keep = async (send: boolean) => { if (busy) return; play("tap"); setBusy(true); try { const b = await toBlob(await make(it, 1754)); if (!b) return; const f = `${it.what}-${titleOf(it).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36)}.jpg`; if (send) { if ((await sendPicture(b, f)) === "saved") say("Saved to your pictures."); } else { download(b, f); say("Saved to your pictures."); } } catch { say("That did not work. Try once more."); } finally { setBusy(false); } };
  const send = async (o: Order, words: string) => { const l = await orderLink(o); if (!l) { setMsg("Put the website online first, then an order can travel as a link."); return; } const r = await shareLink(words, l); setMsg(r === "shared" ? "It is on its way." : r === "copied" ? "Copied. Paste it in your chat." : ""); }, words = (o: Order) => `${o.name} ordered prints. The price: ${loves(total(o.items))}, in person and out loud.`;
  const order = async () => { const o: Order = { id: newId(), at: Date.now(), name: name.trim() || names()[me], note: note.trim(), items: bag, step: 0, mine: true }; play("yes"); buzz([20, 40, 14]); await keepOrder(o); setBag([]); setNote(""); setView("orders"); setTimeout(() => void send(o, words(o)), 350); };
  const move = async (o: Order, step: number) => { play(step > o.step ? "hit" : "up", step > o.step ? 4 : .4); buzz(14); await keepOrder({ ...o, step }); };
  const portraits = async (o: Order) => { setMsg("Getting them ready"); try { for (const i of o.items.filter(own)) { const b = await toBlob(await make(i, 1754)); if (b) await sendPicture(b, `${i.what}-${i.size}.jpg`); } setMsg("Send them in the same chat."); } catch { setMsg("One of the photos is not on this phone any more."); } };
  const paper = async (o: Order) => { play("tap"); setMsg("Drawing the sheets"); try { await print(o.items, (a, b) => setMsg(`Drawing sheet ${a} of ${b}`)); setMsg(""); } catch { setMsg("The sheets could not be drawn here. Try it on a computer."); } }, cost = PRICE[it.what][sizeNo(it)] * it.n, count = bag.reduce((a, i) => a + i.n, 0);

  const wishes = <>
    <Halves label="What would you like" of={(Object.keys(NAMES) as What[]).map((w): [What, string] => [w, NAMES[w]])} now={it.what} pick={kind} />
    <div class="pics" ref={row} role="radiogroup" aria-label="Which photo">
      {mine.map((m) => <button key={m.id} type="button" role="radio" aria-checked={it.photo === m.id} class={`tl${it.photo === m.id ? " on" : ""}`} aria-label={m.t || "A photo you took here"} onClick={() => { play("tap"); setIt({ ...it, photo: m.id }); }}><img src={m.u} alt="" /></button>)}
      {PICS().map((p) => <button key={p.id} type="button" role="radio" aria-checked={it.photo === p.id} class={`tl${it.photo === p.id ? " on" : ""}`} aria-label={p.note} onClick={() => { play("tap"); setIt({ ...it, photo: p.id }); }}><Pic id={p.id} h={240} box={.8} /></button>)}
    </div>
    <div class="cps" role="group" aria-label="How it looks">{LOOKS[it.what].map((l, i) => <button key={l} type="button" class={`tl${it.look === i ? " red" : ""}`} aria-pressed={it.look === i} onClick={() => { play("switch"); setIt({ ...it, look: i }); }}>{l}</button>)}</div>
    <label class="fld"><span class="sr">What it says</span><input value={it.text} maxLength={48} placeholder={known(it.photo).note || `${us.her} and ${us.from}`} onInput={(e) => setIt({ ...it, text: e.currentTarget.value })} /></label>
    {SIZES[it.what].length > 1 ? <div class="cps sz" role="group" aria-label="How big">{SIZES[it.what].map(([s, cm]) => <button key={s} type="button" class={`tl${it.size === s ? " red" : ""}`} aria-pressed={it.size === s} onClick={() => { play("tap"); setIt({ ...it, size: s }); }}>{s}<small>{cm}</small></button>)}</div> : <p class="nn">{SIZES[it.what][0].join(", ")}</p>}
  </>;
  const also = <div class="lnk"><button type="button" class="ln" disabled={busy} onClick={() => void keep(false)}>Save it now</button><button type="button" class="ln" disabled={busy} onClick={() => void keep(true)}>Send it to somebody</button></div>;
  const buy = <div class="buy"><Count n={it.n} set={(n) => setIt({ ...it, n })} label="How many" /><button class="tl bt red" type="button" onClick={inBag}><I n={put ? "check" : "bag"} s={21} /><span>{put ? "It's in the bag" : "Into the bag"}<small>{loves(cost)}</small></span></button></div>;
  const badge = (n: number) => (n ? <small>{n}</small> : null);

  return <Room name="Prints" hue="leaf" class={`pr on-${view}`} foot={view !== "shop" ? undefined : wide ? <>{wishes}{buy}{also}</> : buy}>
    <div ref={top}>
      <div class="pr-n"><Halves label="The print shop" of={[["shop", "Prints"], ["bag", <>Bag{badge(count)}</>], ["orders", <>Orders{badge(all.length)}</>]]} now={view} pick={setView} /></div>

      {view === "shop" && <><div class={`pr-w ${it.what}`} onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const f = from.current; from.current = null; if (!f) return; const dx = e.clientX - f[0]; if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - f[1])) turn(dx < 0 ? 1 : -1); }} onPointerCancel={() => { from.current = null; }}>
        <div class="pr-h" ref={hung} style={{ "--r": shapeOf(it) }}><span class="pr-p" ref={stage} role="img" aria-label={`${NAMES[it.what]}: ${titleOf(it)}`} /></div></div>
        {!wide && <div class="pr-o">{wishes}{also}</div>}</>}

      {view === "bag" && (bag.length ? <div class="bag">
        <ul class="bag-l">{bag.map((b, i) => <li class="tl" key={i} style={{ "--i": i }}><div><Small it={b} /></div><i class="pin" /><div><h3>{titleOf(b)}</h3><p>{NAMES[b.what]} {b.size}, {LOOKS[b.what][b.look].replace(/^[A-Z]/, (c) => c.toLowerCase())}</p><div class="bag-r"><Count n={b.n} label={`How many of ${titleOf(b)}`} set={(n) => setBag(bag.map((q, k) => (k === i ? { ...q, n } : q)))} /><button class="rd" type="button" aria-label="Take it out of the bag" onClick={() => { play("topple", .8); setBag(bag.filter((_, k) => k !== i)); }}><I n="trash" s={20} /></button></div></div></li>)}</ul>
        <form class="tg" onSubmit={(e) => { e.preventDefault(); void order(); }}><Weave hue="leaf" n={4} /><div>
          <h2>To {to}<small>One stop, no detours</small></h2><Lines list={bag} />
          <label class="fld l"><span>Your name</span><input value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} /></label>
          <label class="fld l"><span>Anything {to} should know</span><textarea rows={2} maxLength={200} value={note} placeholder="Deliver it yourself. Stay for dinner." onInput={(e) => setNote(e.currentTarget.value)} /></label>
          <button class="tl bt w red" type="submit"><I n="share" s={20} />Order it from {to}</button>
          <p class="tg-f">No money. It is paid in person, out loud, in any of the 117 languages.</p>
        </div></form>
      </div> : <None icon="bag" head="Nothing in the bag yet" text="Pick a photo and make a poster, a postcard or a polaroid out of it." back="Back to the prints" to={() => setView("shop")} />)}

      {view === "orders" && open && (all.length ? <><p class="ords-m" role="status">{msg}</p><div class={`ords${all.length === 1 ? " one" : ""}`}>{all.map((o) => (
        <article class="tg" key={o.id}><Weave hue="leaf" n={4} /><div>
          <h2>{o.mine ? "Your order" : `Order from ${o.name}`}<small>{new Date(o.at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</small></h2>
          <div class="tg-p">{o.items.slice(0, 3).map((i, k) => <Small key={k} it={i} />)}</div><Lines list={o.items} note={o.note} />
          <ol class="stp" aria-label={`Status: ${STEPS[o.step]}`}>{STEPS.map((s, i) => { const k = i < o.step ? "past" : i === o.step ? "now" : ""; return <li key={s} class={k}>{o.mine ? <span><i />{s}</span> : <button type="button" aria-pressed={i === o.step} onClick={() => void move(o, i)}><i />{s}</button>}</li>; })}</ol>
          {!o.mine && <p class="tg-f">{o.items.some((i) => !i.photo) ? `One photo was taken in the domino mirror. ${o.name} sends it to you in the chat.` : `Tap a tile to say how far you are, then tell ${o.name}.`}</p>}
          {o.mine && <Pay o={o} />}
          <div class="duo">{o.mine ? <button class="tl bt red" type="button" onClick={() => { play("tap"); void send(o, words(o)); }}><I n="share" s={19} />Send it to {to}</button> : <><button class="tl bt" type="button" onClick={() => void paper(o)}><I n="print" s={19} />Print it</button><button class="tl bt red" type="button" onClick={() => { play("tap"); void send(o, o.step === 3 ? `Your prints are in your hands. That makes ${loves(total(o.items))}. I am listening.` : `News about your prints: ${STEPS[o.step].toLowerCase()}.`); }}><I n="share" s={19} />Tell {o.name}</button></>}</div>
          <div class="lns">{o.mine && o.items.some(own) && <button type="button" class="ln" onClick={() => void portraits(o)}>Send your own photos too</button>}{o.mine && <button type="button" class="ln" onClick={() => void paper(o)}>Print it here</button>}<button type="button" class="ln" onClick={() => { play("tap"); void dropOrder(o.id); }}>{o.mine ? "Cancel it" : "Remove it"}</button></div>
        </div></article>
      ))}</div></> : <None icon="print" head="No orders yet" text={`Orders from this ${device} show up here, and so do orders that come with a link.`} back="Look at the prints" to={() => setView("shop")} />)}
    </div>
  </Room>;
}
