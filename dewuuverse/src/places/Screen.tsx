import { useEffect, useRef, useState } from "preact/hooks";
import { home as words, order, universe, us, worlds, type WorldId } from "../content";
import { I } from "../app/icons";
import { home } from "../app/director";
import { back, calm, go, mouse, nav, next, out, visit } from "../app/state";
import { play } from "../app/sound";
import { enter } from "../app/ways";
import { shareLink } from "../lib/share";
import { builder, change, guest } from "../pages/yours/become";
import type { Spot } from "./home";
import { siteLink } from "../pages/yours/site";

/* What stands over the worlds: their names, and at a world a few words and the way down. */

/** names that follow the worlds and never lie on one another */
function Names() {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    let on = true; const size = new Map<string, [number, number]>(), side = new Map<string, number>(), hit = (a: number[], b: number[]) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], wait = new Map<string, number>();
    /** does a box lie on a world? Its ring is a leaning ellipse, everything else is a disc */
    const on_ = (p: Spot, q: number[]) => {
      if (!p.r) { const x = Math.max(q[0], Math.min(p.x, q[2])) - p.x, y = Math.max(q[1], Math.min(p.y, q[3])) - p.y; return x * x + y * y < p.w * p.w; }
      for (let i = 0; i < 24; i++) { const x = (q[0] + ((q[2] - q[0]) * (i % 8)) / 7 - p.x) / p.w, y = (q[1] + ((q[3] - q[1]) * (i >> 3)) / 2 - p.y) / p.h; if (x * x - 2 * p.r * x * y + y * y < 1 - p.r * p.r) return true; } return false;
    };
    const frame = () => {
      if (!on) return; requestAnimationFrame(frame); const h = home.value, el = box.current; if (!h || !el) return; const W = innerWidth, H = innerHeight, gap = 7, taken: number[][] = [...(H < 520 ? [[0, 0, 190, 66], [W - 90, 0, W, 66]] : [[0, 0, W, 66]]), ...(W < H * .9 ? [[0, H - 128, W, H]] : H < 520 ? [[0, H - 72, 214, H], [W - 330, H - 72, W, H]] : [[0, H - 108, 296, H], [W - 372, H - 100, W, H]])], show = h.at === null && h.arrived > .72;
      el.classList.toggle("on", show); if (!show) return; const now = performance.now();
      h.spots.forEach((p, n) => {
        const b = el.children[n] as HTMLElement; if (!p.seen) { b.style.visibility = "hidden"; return; } let s = size.get(p.id); if (!s) { const q = b.getBoundingClientRect(); s = [q.width, q.height]; if (q.width) size.set(p.id, s); }
        const [w, t] = s, at = (k: number) => { const j = k % 8, far = k > 7 ? 20 : 0, a = p.w + gap + far, c = p.h + gap + far, e = p.w * .7 + gap + far, f = p.h * .7 + far; return j === 0 ? [p.x - w / 2, p.y + c] : j === 1 ? [p.x + a, p.y - t / 2] : j === 2 ? [p.x - a - w, p.y - t / 2] : j === 3 ? [p.x - w / 2, p.y - c - t] : j === 4 ? [p.x + e, p.y + f] : j === 5 ? [p.x - e - w, p.y + f] : j === 6 ? [p.x + e, p.y - f - t] : [p.x - e - w, p.y - f - t]; };
        const bad = (k: number) => { const [x, y] = at(k), q = [x - 3, y - 2, x + w + 3, y + t + 2]; return (x < 6 || x + w > W - 6 || y < 4 ? 6 : 0) + taken.filter((o) => hit(o, q)).length * 5 + h.spots.filter((o, i) => i !== n && o.seen && on_(o, q)).length * 3 + (k > 7 ? .5 : 0); };
        const was = side.get(p.id) ?? 0; let best = was, cost = bad(was); if (cost > 0) for (let k = 0; k < 16; k++) { const c = bad(k); if (c < cost) { cost = c; best = k; } } // to its other side: out of sight first, so that it never crosses its world
        if (best !== was && side.has(p.id) && !calm.value) { const w0 = wait.get(p.id); if (!w0) wait.set(p.id, now + 200); if (!w0 || now < w0) best = was; else { side.set(p.id, best); wait.delete(p.id); } } else { side.set(p.id, best); wait.delete(p.id); } const [x, y] = at(best), X = Math.max(6, Math.min(W - w - 6, x)); taken.push([X, y, X + w, y + t]); b.style.visibility = ""; b.classList.toggle("off", cost >= 3 || wait.has(p.id)); b.style.transform = `translate(${X.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
    }; requestAnimationFrame(frame); return () => { on = false; };
  }, []);
  return <nav class="hm-names" ref={box} aria-label="Worlds">{order.map((id) => <button key={id} type="button" class={id} onClick={() => { play("tap"); visit(id); }}>{worlds[id].name}</button>)}</nav>;
}

/** a piece of orbit with all worlds on it */
function Orbit({ at }: { at: WorldId }) {
  const i = order.indexOf(at), n = order.length, x = (k: number) => 20 + (k / (n - 1)) * 200, y = (k: number) => 9 + 16 * (((k / (n - 1)) * 2 - 1) ** 2);
  return <svg class="wd-orbit" viewBox="0 0 240 34" aria-hidden="true"><path d="M6 28Q120 -10 234 28" />{order.map((id, k) => <circle key={id} cx={x(k)} cy={y(k)} r={k === i ? 5.4 : 2.4} class={k === i ? "on" : ""} />)}</svg>;
}
function Card({ id }: { id: WorldId }) {
  const w = worlds[id], el = useRef<HTMLButtonElement>(null); useEffect(() => { const t = setTimeout(() => el.current?.focus({ preventScroll: true }), 600); return () => clearTimeout(t); }, []);
  return (
    <section class={`wd ${id}`}>
      <div class="wd-t"><h1>{w.name}</h1><p>{w.line}</p></div>
      <button class="go" type="button" ref={el} onClick={() => { play("tap"); enter(id); }}>{w.go}</button>
    </section>
  );
}
/** whoever built this universe looks at it before it is sent */
function Check() {
  const [note, setNote] = useState(""), send = async () => { play("tap"); const link = siteLink(guest!.code); if (!link) { setNote("Put this website online first, then it can travel."); return; } const r = await shareLink(`${us.from} made a universe for you, ${us.her}. Press and hold to start it:`, link); if (r !== "none") setNote(r === "shared" ? "It is on its way." : `Copied. Paste it in your chat with ${us.her}.`); };
  return <footer class="hm-f hm-c"><p role="status">{note || `This is how ${us.her} will see it.`}</p><div><button class="go two" type="button" onClick={() => { play("tap"); change(); }}>Change it</button><button class="go" type="button" onClick={() => void send()}><I n="share" s={19} />Send it</button></div></footer>;
}
export function HomeScreen() {
  const { at, page } = nav.value; useEffect(() => { const key = (e: KeyboardEvent) => { const n = nav.value; if (n.page || (e.target as HTMLElement).closest?.("input, textarea")) return; if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); next(1); } if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); next(-1); } if (e.key === "Escape" && n.at) back(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  if (page) return null;
  return (
    <main class={`hm${at ? " near" : " above"}`}>
      <header class="hm-h">
        {at ? <button type="button" class="pill" onClick={() => { play("tap"); out(); }}><I n="orbit" /><span>All worlds</span></button> : <p class="hm-n">{universe.name}</p>}
        <button type="button" class="round" aria-label="Menu" onClick={() => { play("tap"); go({ page: { id: "menu" } }); }}><I n="menu" /></button>
      </header>
      {!at && <Names />}
      {!at && (builder() ? <Check /> : <footer class="hm-f"><h1>{words.title}</h1><p>{mouse ? words.mouse : words.small}</p></footer>)}
      {at && <Card id={at} key={at} />}
      {at && <div class="wd-n"><button type="button" class="round" aria-label="The world before" onClick={() => next(-1)}><I n="prev" /></button><Orbit at={at} /><button type="button" class="round" aria-label="The next world" onClick={() => next(1)}><I n="next" /></button></div>}
    </main>
  );
}
