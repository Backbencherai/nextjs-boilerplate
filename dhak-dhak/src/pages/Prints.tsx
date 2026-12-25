import { useEffect, useRef, useState } from "preact/hooks";
import { us } from "../content";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { play } from "../app/sound";
import { device, say } from "../app/state";
import { buzz } from "../lib/haptic";
import { download, sendPicture } from "../lib/savepic";
import { shareLink } from "../lib/share";
import { load, save } from "../lib/store";
import { photo as known, photos } from "../photos";
import { dropOrder, keepOrder, newId, orders, shots, STEPS, type Item, type Order, type Shot, type What } from "./booth/keep";
import { toBlob } from "./booth/look";
import { LOOKS, make, shapeOf, SIZES, titleOf } from "./booth/make";
import { beats, minutes, orderLink, own, price, PRICE, sizeNo, total } from "./booth/order";
import { print } from "./booth/paper";
import { Sheet } from "./parts";

/* Posters, postcards and polaroids, drawn from the photos on this phone. An order goes out as a link and is paid in heartbeats. */
const NAMES: Record<What, string> = { poster: "Poster", postcard: "Postcard", polaroid: "Polaroid" };
/** pages out of the scrapbook are whole as they are: nothing is cut out of them */
const PICS = () => photos.filter((p) => !p.r);
type View = "shop" | "bag" | "orders";
/** one thing of the shop, small */
function Small({ it }: { it: Item }) {
  const el = useRef<HTMLSpanElement>(null), [gone, setGone] = useState(!it.photo);
  useEffect(() => { let here = true; if (!it.photo) return; void make(it, 260).then((c) => here && el.current?.replaceChildren(c)).catch(() => here && setGone(true)); return () => { here = false; }; }, [it.what, it.look, it.photo, it.text]);
  return <span class={`pr-i${shapeOf(it) > 1 ? " lies" : ""}`} style={{ aspectRatio: String(shapeOf(it)) }} ref={el}>{gone && <I n="camera" s={20} />}</span>;
}
function Count({ n, set, label }: { n: number; set: (n: number) => void; label: string }) {
  return <div class="cnt" role="group" aria-label={label}><button type="button" aria-label="One less" disabled={n < 2} onClick={() => { play("tap"); set(n - 1); }}><I n="minus" s={18} /></button><b>{n}</b><button type="button" aria-label="One more" disabled={n > 19} onClick={() => { play("tap"); set(n + 1); }}><I n="plus" s={18} /></button></div>;
}
const Lines = ({ list, note }: { list: Item[]; note?: string }) => (
  <><ul class="rc-l">{list.map((i, k) => <li key={k}><span>{i.n} × {NAMES[i.what]} {i.size}</span><i /><b>{beats(price(i))}</b><small>{i.photo ? titleOf(i) : "A photo from the golden frame"}</small></li>)}</ul><p class="rc-t"><span>Total</span><b>{beats(total(list))}</b></p>{note && <p class="rc-n">{"\u201c"}{note}{"\u201d"}</p>}</>
);

export function PrintsPage({ photo, straight }: { photo?: string; straight?: boolean }) {
  const [view, setView] = useState<View>(straight ? "orders" : "shop"), [bag, setBag] = useState<Item[]>(() => load<Item[]>("dd-bag", [])), [all, setAll] = useState<Order[]>([]), [mine, setMine] = useState<{ s: Shot; u: string }[]>([]);
  const [it, setIt] = useState<Item>({ what: "poster", look: 0, photo: photo ?? PICS()[0].id, size: "A4", n: 1, text: "" }), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [name, setName] = useState(us.her), [msg, setMsg] = useState(""), [put, setPut] = useState(0), [open, setOpen] = useState(!!straight);
  const stage = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), was = useRef<View | null>(null), reload = () => void orders().then((o) => { setAll(o); setOpen(true); });
  useEffect(() => { reload(); addEventListener("dd:orders", reload); let u: string[] = []; void shots().then((s) => { const l = s.filter((q) => q.kind === "one").map((q) => ({ s: q, u: URL.createObjectURL(q.blob) })); u = l.map((q) => q.u); setMine(l); }); return () => { removeEventListener("dd:orders", reload); u.forEach((q) => URL.revokeObjectURL(q)); }; }, []);
  useEffect(() => save("dd-bag", bag), [bag]);
  useEffect(() => { if (was.current !== view) { was.current = view; top.current?.closest(".sh-g")?.scrollTo(0, 0); } setMsg(""); }, [view]);
  // the chosen picture comes to the middle of its own row, without moving the page
  useEffect(() => { const r = row.current, o = r?.querySelector(".on"); if (view !== "shop" || !r || !o) return; const a = r.getBoundingClientRect(), b = o.getBoundingClientRect(); r.scrollLeft += b.left - a.left - (a.width - b.width) / 2; r.scrollTop += b.top - a.top - (a.height - b.height) / 2; }, [view, mine.length]);
  // the thing itself, drawn again whenever something about it changes
  useEffect(() => { if (view !== "shop") return; let here = true; const t = setTimeout(() => void make(it, shapeOf(it) > 1 ? 900 : 760).then((c) => { const s = stage.current; if (!here || !s) return; const k = `${it.what}${it.photo}${it.look}`; if (s.dataset.k !== k) { s.classList.remove("new"); void s.offsetWidth; s.classList.add("new"); } s.dataset.k = k; s.replaceChildren(c); }).catch(() => {}), 60); return () => { here = false; clearTimeout(t); }; }, [view, it.what, it.look, it.photo, it.text]);

  const kind = (what: What) => { if (what === it.what) return; play("page"); setIt({ ...it, what, look: 0, size: SIZES[what][0][0] }); };
  const inBag = () => { play("lock", .6); buzz(16); setBag((b) => { const same = b.findIndex((q) => q.what === it.what && q.look === it.look && q.photo === it.photo && q.size === it.size && q.text === it.text.trim()); return same < 0 ? [...b, { ...it, text: it.text.trim() }] : b.map((q, i) => (i === same ? { ...q, n: Math.min(20, q.n + it.n) } : q)); }); clearTimeout(put); setPut(window.setTimeout(() => setPut(0), 1900)); };
  const keep = async (send: boolean) => { if (busy) return; setBusy(true); try { const b = await toBlob(await make(it, 1754)); if (!b) return; const f = `${it.what}-${titleOf(it).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36)}.jpg`; if (send) { if ((await sendPicture(b, f)) === "saved") say("Saved to your pictures."); } else { download(b, f); say("Saved to your pictures."); } } catch { say("That did not work. Try once more."); } finally { setBusy(false); } };
  const send = async (o: Order, words: string) => { const l = await orderLink(o); if (!l) { setMsg("Put the website online first, then an order can travel as a link."); return; } const r = await shareLink(words, l); setMsg(r === "shared" ? "It is on its way." : r === "copied" ? "Copied. Paste it in your chat." : ""); }, words = (o: Order) => `${o.name} ordered prints. Price: ${beats(total(o.items))}, that's ${minutes(total(o.items))} next to you.`;
  const order = async () => { const o: Order = { id: newId(), at: Date.now(), name: name.trim() || us.her, note: note.trim(), items: bag, step: 0, mine: true }; play("ding"); buzz([20, 40, 14]); await keepOrder(o); setBag([]); setNote(""); setView("orders"); setTimeout(() => void send(o, words(o)), 350); };
  const move = async (o: Order, step: number) => { play("lock", .7); buzz(14); await keepOrder({ ...o, step }); };
  const portraits = async (o: Order) => { setMsg("Getting them ready"); try { for (const i of o.items.filter(own)) { const b = await toBlob(await make(i, 1754)); if (b) await sendPicture(b, `${i.what}-${i.size}.jpg`); } setMsg("Send them in the same chat."); } catch { setMsg("One of the photos is not on this phone any more."); } };
  const paper = async (o: Order) => { setMsg("Drawing the sheets"); try { await print(o.items, (a, b) => setMsg(`Drawing sheet ${a} of ${b}`)); setMsg(""); } catch { setMsg("The sheets could not be drawn here. Try it on a computer."); } }, cost = PRICE[it.what][sizeNo(it)] * it.n, count = bag.reduce((a, i) => a + i.n, 0);

  return (
    <Sheet name="Prints" class="pr">
      <div ref={top}>
        <nav class="seg pr-t" aria-label="The print shop">{(["shop", "bag", "orders"] as const).map((v) => <button key={v} type="button" class={view === v ? "on" : ""} aria-current={view === v ? "page" : undefined} onClick={() => { play("tap"); setView(v); }}>{v === "shop" ? "Prints" : v === "bag" ? "Bag" : "Orders"}{v === "bag" && count > 0 && <small>{count}</small>}{v === "orders" && all.length > 0 && <small>{all.length}</small>}</button>)}</nav>

        {view === "shop" && <div class="pr-g">
          <div class={`pr-w ${it.what}${shapeOf(it) > 1 ? " lies" : ""}`}><div class="pr-p" ref={stage} style={{ aspectRatio: String(shapeOf(it)) }} role="img" aria-label={`${NAMES[it.what]}, ${titleOf(it)}`} /></div>
          <div class="pr-c">
            <div class="seg" role="radiogroup" aria-label="What would you like">{(Object.keys(NAMES) as What[]).map((w) => <button key={w} type="button" role="radio" aria-checked={it.what === w} class={it.what === w ? "on" : ""} onClick={() => kind(w)}>{NAMES[w]}</button>)}</div>
            <div class="pics" ref={row} role="radiogroup" aria-label="Which picture">
              {mine.map(({ s, u }) => <button key={s.id} type="button" role="radio" aria-checked={it.photo === s.id} class={it.photo === s.id ? "on" : ""} aria-label={s.text || "Your photo"} onClick={() => { play("tap"); setIt({ ...it, photo: s.id }); }}><img src={u} alt="" /></button>)}
              {PICS().map((p) => <button key={p.id} type="button" role="radio" aria-checked={it.photo === p.id} class={it.photo === p.id ? "on" : ""} aria-label={p.note} onClick={() => { play("tap"); setIt({ ...it, photo: p.id }); }}><Pic id={p.id} h={220} box={.78} /></button>)}
            </div>
            <label class="fld"><span>{it.what === "polaroid" ? "What it says underneath" : "The title on it"}</span><input value={it.text} maxLength={48} placeholder={known(it.photo).note || `${us.her} and ${us.from}`} onInput={(e) => setIt({ ...it, text: e.currentTarget.value })} /></label>
            <div class="opts"><fieldset><legend>Look</legend><div class="chips">{LOOKS[it.what].map((l, i) => <button key={l} type="button" aria-pressed={it.look === i} class={it.look === i ? "on" : ""} onClick={() => { play("tap"); setIt({ ...it, look: i }); }}>{l}</button>)}</div></fieldset>
              <fieldset><legend>Size</legend><div class="chips">{SIZES[it.what].map(([s, cm]) => <button key={s} type="button" aria-pressed={it.size === s} class={it.size === s ? "on" : ""} onClick={() => { play("tap"); setIt({ ...it, size: s }); }}>{s}<small>{cm}</small></button>)}</div></fieldset></div>
            <div class="buy"><Count n={it.n} set={(n) => setIt({ ...it, n })} label="How many" /><p><b>{beats(cost)}</b><span>{minutes(cost)} next to me</span></p></div>
            <button class="go wide" type="button" onClick={inBag}><I n={put ? "check" : "bag"} s={20} />{put ? "It is in the bag" : "Put it in the bag"}</button>
            <div class="lns"><button type="button" class="ln" disabled={busy} onClick={() => void keep(false)}>Save it now</button><button type="button" class="ln" disabled={busy} onClick={() => void keep(true)}>Send it to somebody</button></div>
          </div>
        </div>}

        {view === "bag" && (bag.length ? <div class="bag">
          <ul class="bag-l">{bag.map((b, i) => <li key={i}><Small it={b} /><div><h3>{titleOf(b)}</h3><p>{NAMES[b.what]} {b.size}, {LOOKS[b.what][b.look].toLowerCase()}. {beats(price(b))}</p><div class="bag-r"><Count n={b.n} label={`How many of ${titleOf(b)}`} set={(n) => setBag(bag.map((q, k) => (k === i ? { ...q, n } : q)))} /><button class="rd" type="button" aria-label="Take it out of the bag" onClick={() => { play("tap"); setBag(bag.filter((_, k) => k !== i)); }}><I n="trash" s={20} /></button></div></div></li>)}</ul>
          <form class="rc" onSubmit={(e) => { e.preventDefault(); void order(); }}>
            <h2>Dhak Dhak<small>Prints, paid in heartbeats</small></h2><Lines list={bag} />
            <label class="fld"><span>Your name</span><input value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} /></label>
            <label class="fld"><span>Anything {us.from} should know</span><textarea rows={2} maxLength={200} value={note} placeholder="Deliver it yourself. Stay for dinner." onInput={(e) => setNote(e.currentTarget.value)} /></label>
            <button class="go wide" type="submit"><I n="share" s={20} />Order it from {us.from}</button>
            <p class="rc-f">That is {minutes(total(bag))} next to each other, due on delivery. No phones.</p>
          </form>
        </div> : <div class="none"><I n="bag" s={44} /><h2>Nothing in the bag yet</h2><p>Pick a picture and make a poster, a postcard or a polaroid out of it.</p><button class="go" type="button" onClick={() => { play("tap"); setView("shop"); }}>Back to the prints</button></div>)}

        {view === "orders" && open && (all.length ? <><p class="ords-m" role="status">{msg}</p><div class="ords">{all.map((o) => (
          <article class="rc" key={o.id}>
            <h2>{o.mine ? "Your order" : `Order from ${o.name}`}<small>{new Date(o.at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</small></h2>
            <div class="rc-p">{o.items.slice(0, 4).map((i, k) => <Small key={k} it={i} />)}</div><Lines list={o.items} note={o.note} />
            <ol class="way" aria-label={`Status: ${STEPS[o.step]}`}>{STEPS.map((s, i) => <li key={s} class={i < o.step ? "past" : i === o.step ? "now" : ""}>{o.mine ? <span><i />{s}</span> : <button type="button" aria-pressed={i === o.step} onClick={() => void move(o, i)}><i />{s}</button>}</li>)}</ol>
            {!o.mine && o.items.some((i) => !i.photo) && <p class="rc-f">One photo was taken in the golden frame. {o.name} sends it to you in the chat.</p>}
            <div class="duo">{o.mine ? <button class="go" type="button" onClick={() => { play("tap"); void send(o, words(o)); }}><I n="share" s={19} />Send it to {us.from}</button> : <><button class="go" type="button" onClick={() => { play("tap"); void paper(o); }}><I n="print" s={19} />Print it</button><button class="go two" type="button" onClick={() => { play("tap"); void send(o, o.step === 3 ? "Your prints are in your hands. Now you owe me some heartbeats." : `News about your prints: ${STEPS[o.step].toLowerCase()}.`); }}>Tell {o.name}</button></>}</div>
            <div class="lns">{o.mine && o.items.some(own) && <button type="button" class="ln" onClick={() => void portraits(o)}>Send your own photos too</button>}{o.mine && <button type="button" class="ln" onClick={() => { play("tap"); void paper(o); }}>Print it here</button>}<button type="button" class="ln" onClick={() => { play("tap"); void dropOrder(o.id); }}>{o.mine ? "Cancel it" : "Remove it"}</button></div>
          </article>
        ))}</div></> : <div class="none"><I n="heart" s={44} /><h2>No orders yet</h2><p>Orders from this {device} show up here, and so do orders that arrive with a link.</p><button class="go" type="button" onClick={() => { play("tap"); setView("shop"); }}>Look at the prints</button></div>)}
      </div>
    </Sheet>
  );
}
