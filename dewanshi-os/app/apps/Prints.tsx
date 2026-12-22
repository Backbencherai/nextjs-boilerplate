"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { current, drop, PRINT_MS, queue, totalOf, useJob } from "../os/prints";
import { BOTH, captions, facePos, thumb, us } from "../content";
import { CHANGED, deleteOrder, listOrders, listShots, newId, saveOrder, STEPS, type Item, type Order, type Shot, type Status } from "../lib/boothdb";
import { findSize, SIZES } from "../lib/polaroid";
import { printSheet, render } from "../lib/printsheet";
import { loveLink } from "../lib/lovelink";
import { rain } from "../lib/burst";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { Head, useEsc, useToast, when } from "./ui";

const LABEL: Record<Status, string> = { placed: "Order placed", printing: "Printing", ready: "Ready", delivered: "In your hands" };
const no = (n: number) => `#${String(n).padStart(4, "0")}`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

// nearly the same moment three times: one of them in front, the other two at the back
const TWINS = ["015", "016"];
const SHELF = [...BOTH.filter((id) => !TWINS.includes(id)), ...TWINS];

/* Print Shop: pick our photos or booth polaroids, order real prints, watch them come out,
   and keep every order. Everything stays on this phone unless she sends the order to Adarsh. */
export default function Prints({ params, nonce }: AppProps) {
  const os = useOS();
  const [tab, setTab] = useState<"shop" | "orders">(params?.tab === "orders" ? "orders" : "shop");
  const [shots, setShots] = useState<Shot[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [fresh, setFresh] = useState("");
  const [toast, show] = useToast();
  const job = useJob();

  useEffect(() => {
    const read = () => void Promise.all([listShots(), listOrders()]).then(([s, o]) => (setShots(s), setOrders(o)));
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);

  // booth prints are kept as files; give each one an address while this app is open
  const urls = useRef(new Map<string, string>());
  useEffect(() => {
    const m = urls.current;
    return () => {
      m.forEach((u) => URL.revokeObjectURL(u));
      m.clear();
    };
  }, []);
  const byId = useMemo(() => new Map(shots.map((s) => [s.id, s])), [shots]);
  const picture = (src: string) => {
    const [where, id] = src.split(":");
    if (where === "photo") return thumb(id);
    const s = byId.get(id);
    if (!s) return "";
    if (!urls.current.has(id)) urls.current.set(id, URL.createObjectURL(s.blob));
    return urls.current.get(id)!;
  };

  const item = (src: string): Item => {
    const [where, id] = src.split(":");
    const s = where === "shot" ? byId.get(id) : undefined;
    return { src, kind: s?.kind ?? "polaroid", size: s?.kind === "strip" ? "strip" : "classic", qty: 1, caption: s?.caption ?? captions[id] ?? "" };
  };

  // sent here from the camera or from a photo with something already chosen
  useEffect(() => {
    if (params?.tab === "orders") {
      setTab("orders");
      setDraft(null);
    }
    if (typeof params?.add !== "string") return;
    const src = params.add;
    setTab("shop");
    if (src.startsWith("photo:")) return setDraft([item(src)]);
    void listShots().then((l) => {
      const s = l.find((x) => `shot:${x.id}` === src);
      if (s) setDraft([{ src, kind: s.kind, size: s.kind === "strip" ? "strip" : "classic", qty: 1, caption: s.caption }]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, params?.add, params?.tab]);

  useEsc(!!draft, () => setDraft(null));

  const toggle = (src: string) => {
    sfx.tap();
    setSel((l) => (l.includes(src) ? l.filter((x) => x !== src) : l.length < 12 ? [...l, src] : l));
  };

  const place = async (items: Item[], f: Pick<Order, "finish" | "name" | "note">) => {
    const now = Date.now();
    const o: Order = { id: newId(), no: orders.reduce((m, x) => Math.max(m, x.no), 0) + 1, created: now, items, ...f, status: "placed", done: 0, history: [{ status: "placed", at: now }] };
    await saveOrder(o);
    setDraft(null);
    setSel([]);
    setFresh(o.id);
    setTab("orders");
    sfx.success();
    buzz([12, 40, 18]);
    queue(o);
  };

  const paper = async (o: Order) => {
    show("Getting the sheet ready…");
    const map = new Map(shots.map((s) => [s.id, s]));
    const list = (await Promise.all(o.items.map(async (i) => ({ blob: await render(i, map), size: i.size, qty: i.qty })))).filter((x): x is { blob: Blob; size: string; qty: number } => !!x.blob);
    if (!list.length) return show("Those photos aren’t on this phone any more.");
    await printSheet(list);
  };

  const send = async (o: Order) => {
    const lines = o.items.map((i) => `• ${i.caption || "a photo of us"}, ${findSize(i.size).label} (${findSize(i.size).dims}) ×${i.qty}`);
    const ours = o.items.every((i) => i.src.startsWith("photo:"));
    const link = ours && location.protocol.startsWith("http") ? `\n\n${loveLink({ kind: "order", name: o.name, note: o.note, matte: o.finish === "matte", items: o.items.map((i) => ({ id: i.src.slice(6), size: i.size, qty: i.qty })) })}` : "";
    const text = `print order ${no(o.no)} for ${o.name}\n${lines.join("\n")}\n${o.finish} paper${o.note ? `\n“${o.note}”` : ""}${link}`;
    const map = new Map(shots.map((s) => [s.id, s]));
    const files = ours ? [] : (await Promise.all(o.items.map((i) => render(i, map)))).flatMap((b, k) => (b ? [new File([b], `print-${k + 1}.jpg`, { type: "image/jpeg" })] : []));
    try {
      if (files.length && navigator.canShare?.({ files })) return await navigator.share({ files, text });
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      show(`Order copied. Paste it to ${us.from} ♥`);
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") show("Couldn’t send it from here.");
    }
  };

  const got = async (o: Order) => {
    await saveOrder({ ...o, status: "delivered", history: [...o.history, { status: "delivered", at: Date.now() }] });
    sfx.success();
    rain(40);
  };
  const remove = async (o: Order) => {
    drop(o.id);
    await deleteOrder(o.id);
    show(o.status === "delivered" ? "Order removed" : "Order cancelled");
  };

  return (
    <div className="app pr-app">
      <Head title="Print Shop" sub="real polaroids of the two of us" />
      <div className="seg pr-tabs" role="tablist" aria-label="Print Shop">
        <button role="tab" aria-selected={tab === "shop"} onClick={() => setTab("shop")}>
          Choose photos
        </button>
        <button role="tab" aria-selected={tab === "orders"} onClick={() => setTab("orders")}>
          My orders{orders.length > 0 && ` (${orders.length})`}
        </button>
      </div>

      {tab === "shop" ? (
        <>
          <div className="app-body pr-shop">
            <h2 className="sec-title">
              From the photo booth
              <small>the ones you took yourself</small>
            </h2>
            <div className="pr-booth">
              <button className="pr-take" onClick={(e) => os.open("camera", undefined, e.currentTarget)}>
                <G n="plus" />
                <b>Take one now</b>
                <small>live, with the camera</small>
              </button>
              {shots.map((s) => {
                const src = `shot:${s.id}`;
                const k = sel.indexOf(src);
                return (
                  <button key={s.id} className={`pr-shot ${s.kind} ${k >= 0 ? "on" : ""}`} aria-pressed={k >= 0} aria-label={`Booth print: ${s.caption}`} onClick={() => toggle(src)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={picture(src)} alt="" />
                    {k >= 0 && <span className="pr-n">{k + 1}</span>}
                  </button>
                );
              })}
            </div>
            <h2 className="sec-title">
              Photos of us
              <small>they come out as polaroids, with the note written on them</small>
            </h2>
            <div className="pr-grid">
              {SHELF.map((id) => {
                const src = `photo:${id}`;
                const k = sel.indexOf(src);
                return (
                  <button key={id} className={k >= 0 ? "on" : ""} aria-pressed={k >= 0} aria-label={captions[id]} onClick={() => toggle(src)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(id)} alt="" loading="lazy" style={{ objectPosition: facePos(id) }} />
                    {k >= 0 && <span className="pr-n">{k + 1}</span>}
                  </button>
                );
              })}
            </div>
          </div>
          {sel.length > 0 && !draft && (
            <div className="pr-bar">
              <span className="pr-stack" aria-hidden>
                {sel.slice(-3).map((s) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={s} src={picture(s)} alt="" />
                ))}
              </span>
              <b>{plural(sel.length, "photo")}</b>
              <button className="btn sm soft" onClick={() => setSel([])}>
                Clear
              </button>
              <button className="btn sm" onClick={() => setDraft(sel.map(item))}>
                Order prints
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="app-body pr-orders">
          {job && <Printer key={job.order.id} picture={picture} />}
          {orders.length === 0 ? (
            <div className="empty">
              <G n="print" />
              <b>No orders yet</b>
              <p>Pick a few photos and I’ll print them for you.</p>
              <button className="btn" onClick={() => setTab("shop")}>
                Choose photos
              </button>
            </div>
          ) : (
            orders.map((o) => {
              const n = totalOf(o);
              const at = STEPS.indexOf(o.status);
              return (
                <article key={o.id} className={`pr-order card ${fresh === o.id ? "fresh" : ""}`}>
                  <header>
                    <div>
                      <b>Order {no(o.no)}</b>
                      <small>
                        {when(o.created)} · {plural(n, "print")}, {o.finish} · for {o.name}
                      </small>
                    </div>
                    <span className={`pr-tag t-${o.status}`}>{LABEL[o.status]}</span>
                  </header>
                  <div className="pr-items">
                    {o.items.map((i, k) => (
                      <span key={k} className={`pr-mini ${i.src.startsWith("shot") ? i.kind : "ours"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {picture(i.src) ? <img src={picture(i.src)} alt={i.caption} style={i.src.startsWith("photo") ? { objectPosition: facePos(i.src.slice(6)) } : undefined} /> : <G n="image" />}
                        <em>
                          {findSize(i.size).label} ×{i.qty}
                        </em>
                      </span>
                    ))}
                  </div>
                  {o.note && <p className="pr-note hand">“{o.note}”</p>}
                  <ol className="pr-steps" aria-label={`Status: ${LABEL[o.status]}`}>
                    {STEPS.map((s, k) => {
                      const h = o.history.find((x) => x.status === s);
                      return (
                        <li key={s} className={k < at ? "past" : k === at ? "now" : ""}>
                          <i />
                          <span>{s === "delivered" ? "Yours" : LABEL[s].replace("Order placed", "Placed")}</span>
                          <small>{h ? new Date(h.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}</small>
                        </li>
                      );
                    })}
                  </ol>
                  <footer>
                    {o.status === "ready" && (
                      <button className="btn sm" onClick={() => got(o)}>
                        <G n="check" />
                        Got them
                      </button>
                    )}
                    <button className="btn sm tint" onClick={() => paper(o)}>
                      <G n="print" />
                      Print on paper
                    </button>
                    <button className="btn sm soft" onClick={() => send(o)}>
                      <G n="share" />
                      Send to {us.from}
                    </button>
                    <button className="ibtn pr-x" onClick={() => remove(o)} aria-label={o.status === "delivered" ? "Remove this order" : "Cancel this order"}>
                      <G n="trash" />
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </div>
      )}

      {draft && <Sheet items={draft} picture={picture} onClose={() => setDraft(null)} onPlace={place} />}
      {toast}
    </div>
  );
}

/* the printer at work: the polaroid really slides out while its order is being printed */
function Printer({ picture }: { picture: (src: string) => string }) {
  const job = useJob();
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!job || job.warming) return setK(0);
    let raf = 0;
    const run = () => {
      setK(Math.min(1, (Date.now() - job.at) / PRINT_MS));
      raf = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(raf);
  }, [job]);
  if (!job) return null;
  const i = current(job);
  const ours = i.src.startsWith("photo");
  const out = Math.min(1, k / 0.82);
  return (
    <div className="pr-printer" role="status" aria-label={`Printing ${Math.min(job.total, job.done + 1)} of ${job.total}`}>
      <div className="pr-machine" aria-hidden>
        <i className={`pr-led ${job.warming ? "" : "on"}`} />
        <span>
          <G n="heartFill" />
          {us.monogram}
        </span>
        <i className="pr-slot" />
      </div>
      <div className="pr-feed" aria-hidden>
        <div className={`pr-out ${ours ? "ours" : i.kind}`} style={{ transform: `translateY(${(-101 + out * 101).toFixed(2)}%)`, opacity: k > 0.92 ? 1 - (k - 0.92) / 0.08 : 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture(i.src)} alt="" style={ours ? { objectPosition: facePos(i.src.slice(6)) } : undefined} />
          {ours && (
            <em className="hand" style={{ "--len": i.caption.length } as React.CSSProperties}>
              {i.caption}
            </em>
          )}
        </div>
      </div>
      <p>
        <b>{job.warming ? "Warming up the printer…" : `Printing ${Math.min(job.total, job.done + 1)} of ${job.total}`}</b>
        <small>you can leave, it keeps printing</small>
      </p>
      <span className="pr-prog" aria-hidden>
        <i style={{ transform: `scaleX(${(job.done + k) / job.total})` }} />
      </span>
    </div>
  );
}

/* sizes, copies, paper, and a note for the printer (Adarsh) */
function Sheet({ items: first, picture, onClose, onPlace }: { items: Item[]; picture: (s: string) => string; onClose: () => void; onPlace: (i: Item[], f: Pick<Order, "finish" | "name" | "note">) => void }) {
  const [items, setItems] = useState(first);
  const [finish, setFinish] = useState<"glossy" | "matte">("glossy");
  const [name, setName] = useState(us.her);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const el = useRef<HTMLFormElement>(null);
  useEffect(() => el.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }), []);
  const edit = (k: number, p: Partial<Item>) => setItems((l) => l.map((i, j) => (j === k ? { ...i, ...p } : i)));
  const n = items.reduce((a, i) => a + i.qty, 0);
  const steps = (k: number, d: number) => {
    sfx.tap();
    const q = items[k].qty + d;
    if (q < 1) {
      if (items.length === 1) return onClose();
      return setItems((l) => l.filter((_, j) => j !== k));
    }
    edit(k, { qty: Math.min(20, q) });
  };
  return (
    <div className="pr-sheet" role="dialog" aria-modal="true" aria-label="Order prints" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        ref={el}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          onPlace(items, { finish, name: name.trim() || us.her, note: note.trim() });
        }}
      >
        <header>
          <h2>Order prints</h2>
          <button type="button" className="ibtn filled" onClick={onClose} aria-label="Close">
            <G n="close" />
          </button>
        </header>
        <div className="pr-form">
          {items.map((i, k) => {
            const ours = i.src.startsWith("photo");
            return (
              <div className="pr-line" key={i.src}>
                <span className={`pr-pre ${ours ? "ours" : i.kind} s-${i.size}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={picture(i.src)} alt={i.caption} style={ours ? { objectPosition: facePos(i.src.slice(6)) } : undefined} />
                </span>
                <div className="pr-opts">
                  <div className="seg" role="radiogroup" aria-label="Size">
                    {SIZES[i.kind].map((s) => (
                      <button type="button" key={s.id} role="radio" aria-checked={i.size === s.id} onClick={() => edit(k, { size: s.id })}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="pr-qty">
                    <small>{findSize(i.size).dims}</small>
                    <button type="button" onClick={() => steps(k, -1)} aria-label="One less">
                      <G n="minus" />
                    </button>
                    <b aria-live="polite">{i.qty}</b>
                    <button type="button" onClick={() => steps(k, 1)} aria-label="One more">
                      <G n="plus" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="pr-field">
            <span>Paper</span>
            <div className="seg" role="radiogroup" aria-label="Paper">
              {(["glossy", "matte"] as const).map((f) => (
                <button type="button" key={f} role="radio" aria-checked={finish === f} onClick={() => setFinish(f)}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <label className="pr-field">
            <span>For</span>
            <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </label>
          <label className="pr-field">
            <span>Note</span>
            <input value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} placeholder="one for my wall, one for yours" autoComplete="off" />
          </label>
        </div>
        <footer>
          <p>
            <b>{plural(n, "print")}</b>
            <small>price: {plural(n, "hug")}</small>
          </p>
          <button className="btn" disabled={busy}>
            Place order
          </button>
        </footer>
      </form>
    </div>
  );
}
