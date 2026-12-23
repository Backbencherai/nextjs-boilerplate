"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, reduced, Draggable } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { useOS, origins, closers, restorers, type AppId, type Params, type Win } from "./store";
import { APPS, DESK_DOCK, useBadges } from "./registry";
import { AppIcon, G } from "./icons";
import { useNow, hhmm, ampm, shortDate } from "./time";
import { useMusic, audible, toggle } from "./music";
import { PhotoWidget, MusicWidget, CounterWidget, WeatherWidget, DateWidget } from "./Widgets";
import Wallpaper from "./wall";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* A computer: menu bar, files on the desktop, widgets, windows you can drag, and a dock */
export default function Desktop() {
  const os = useOS();
  const { wins, prefs, stage } = os.s;
  const area = useRef<HTMLDivElement>(null);
  const home = stage === "home";
  return (
    <div className="desk">
      <Wallpaper desktop />
      <MenuBar />
      <div className="dk-area" inert={!home}>
        <Files />
        <aside className="dk-widgets" aria-label="Widgets">
          <PhotoWidget className="dw" i={0} />
          <WeatherWidget className="dw" i={1} />
          <MusicWidget className="dw span2" wide i={2} />
          <CounterWidget className="dw span2" i={3} />
          <DateWidget className="dw span2 dw-tall" i={4} />
        </aside>
        <div className="dk-wins" ref={area}>
          {wins
            .filter((w) => !APPS[w.id].full)
            .map((w) => (
              <Window key={w.id} win={w} area={area} />
            ))}
        </div>
      </div>
      <Dock />
      {wins
        .filter((w) => APPS[w.id].full)
        .map((w) => (
          <Full key={w.id} win={w} />
        ))}
    </div>
  );
}

function MenuBar() {
  const os = useOS();
  const now = useNow();
  const on = audible(useMusic());
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const top = os.top();
  const name = top && !top.min ? APPS[top.id].name : "DewanshiOS";

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const off = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      const items = [...(menu.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        menu.current?.querySelector<HTMLElement>(".mb-logo")?.focus();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = items.length;
        items[(at + (e.key === "ArrowDown" ? 1 : n - 1) + n) % n]?.focus();
      }
    };
    window.addEventListener("pointerdown", off, true);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", off, true);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const pick = (f: () => void) => () => {
    setOpen(false);
    sfx.tap();
    f();
  };

  return (
    <header className="dk-menubar" inert={os.s.stage !== "home"}>
      <div className="mb-left" ref={menu}>
        <button className={`mb-logo ${open ? "on" : ""}`} aria-haspopup="menu" aria-expanded={open} aria-label="DewanshiOS menu" onClick={() => setOpen((v) => !v)}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 20.5s-8-4.9-8-10.6A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8 2.6c0 5.7-8 10.6-8 10.6z" fill="currentColor" />
          </svg>
        </button>
        <b className="mb-app">{name}</b>
        {open && (
          <div className="mb-menu" role="menu" aria-label="DewanshiOS">
            <button role="menuitem" onClick={pick(() => os.open("settings", { page: "about" }))}>
              About DewanshiOS
            </button>
            <hr />
            <button role="menuitem" onClick={pick(() => os.open("settings"))}>
              Settings…
            </button>
            <button role="menuitem" onClick={pick(() => os.open("update"))}>
              Software Update…{os.s.update === "available" && <span className="mb-dot">1</span>}
            </button>
            <hr />
            <button role="menuitem" onClick={pick(() => os.setStage("lock"))}>
              Lock Screen
            </button>
            <button role="menuitem" onClick={pick(() => os.restart())}>
              Restart and Watch It Grow
            </button>
          </div>
        )}
      </div>
      <div className="mb-right">
        <button className={`mb-music ${on ? "on" : ""}`} onClick={() => toggle()} aria-label={on ? "Pause our song" : "Play our song"}>
          <span className="eq" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <G n={on ? "pause" : "play"} />
        </button>
        <span className="mb-batt" aria-label="Battery: full of love">
          <svg viewBox="0 0 28 13" aria-hidden>
            <rect x=".6" y=".6" width="23.4" height="11.8" rx="3.6" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.2" />
            <rect x="2.4" y="2.4" width="19.8" height="8.2" rx="2.2" fill="#ff6b8b" />
            <path d="M12.3 9.2s-3-1.8-3-3.9a1.6 1.6 0 0 1 3-.7 1.6 1.6 0 0 1 3 .7c0 2.1-3 3.9-3 3.9z" fill="#fff" />
            <path d="M26 4.6v3.8" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          100%
        </span>
        <span className="mb-clock">{now ? `${shortDate(now)}   ${hhmm(now)} ${ampm(now)}` : ""}</span>
      </div>
    </header>
  );
}

/* the files on her desktop */
type FileKind = "txt" | "folder" | "mp3" | "mail";
const FILES: { key: string; label: string; kind: FileKind; app: AppId; params?: Params }[] = [
  { key: "letter", label: "a letter for you.txt", kind: "txt", app: "notes", params: { note: "letter" } },
  { key: "photos", label: "our photos", kind: "folder", app: "photos" },
  { key: "song", label: "jiya dhadak dhadak.mp3", kind: "mp3", app: "music" },
  { key: "openwhen", label: "open when…", kind: "mail", app: "mail" },
];

function FileIcon({ kind }: { kind: FileKind }) {
  if (kind === "folder")
    return (
      <svg viewBox="0 0 64 64" className="fi" aria-hidden>
        <path d="M6 16a5 5 0 0 1 5-5h14l5 6h23a5 5 0 0 1 5 5v4H6z" fill="#e2586f" />
        <rect x="6" y="21" width="52" height="34" rx="5" fill="#ff8da0" />
        <rect x="6" y="21" width="52" height="5" rx="2" fill="#fff" opacity=".25" />
        <path d="M32 47.5s-8.5-5.1-8.5-11a4.7 4.7 0 0 1 8.5-2.8 4.7 4.7 0 0 1 8.5 2.8c0 5.9-8.5 11-8.5 11z" fill="#fff" />
      </svg>
    );
  if (kind === "mail")
    return (
      <svg viewBox="0 0 64 64" className="fi" aria-hidden>
        <rect x="7" y="15" width="50" height="35" rx="5" fill="#fffaf2" stroke="#e8dccb" />
        <path d="M9 18l23 17 23-17" fill="none" stroke="#e5d6c2" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="32" cy="35" r="8" fill="#c8243a" />
        <path d="M32 39.6s-4.2-2.5-4.2-5.4a2.3 2.3 0 0 1 4.2-1.4 2.3 2.3 0 0 1 4.2 1.4c0 2.9-4.2 5.4-4.2 5.4z" fill="#ffd9df" />
      </svg>
    );
  const lines = kind === "txt";
  return (
    <svg viewBox="0 0 64 64" className="fi" aria-hidden>
      <path d="M15 6h24l12 12v38a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#fff" stroke="#e3dde2" />
      <path d="M39 6v9a3 3 0 0 0 3 3h9" fill="#f1ecef" />
      {lines ? (
        <>
          <path d="M19 26h26M19 32h26M19 38h18" stroke="#d9d0d6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M42 51.5s-5.4-3.2-5.4-7a3 3 0 0 1 5.4-1.8 3 3 0 0 1 5.4 1.8c0 3.8-5.4 7-5.4 7z" fill="#e8325a" />
        </>
      ) : (
        <>
          <circle cx="27" cy="42" r="5.2" fill="#b0336b" />
          <path d="M32.2 42V24.5l10 -2.5v5l-10 2.5" fill="none" stroke="#b0336b" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="17" y="49" width="20" height="7" rx="2" fill="#b0336b" />
          <text x="27" y="54.6" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#fff" fontFamily="var(--f-ui), sans-serif">
            MP3
          </text>
        </>
      )}
    </svg>
  );
}

function Files() {
  const os = useOS();
  const [sel, setSel] = useState<string | null>(null);
  return (
    <nav className="dk-files" aria-label="Desktop files">
      {FILES.map((f, k) => (
        <button
          key={f.key}
          className={`dk-file ${sel === f.key ? "sel" : ""}`}
          style={{ "--i": k } as React.CSSProperties}
          onClick={(e) => {
            setSel(f.key);
            sfx.tap();
            os.open(f.app, f.params, e.currentTarget.firstElementChild);
          }}
          onBlur={() => setSel((s) => (s === f.key ? null : s))}
        >
          <FileIcon kind={f.kind} />
          <span>{f.label}</span>
        </button>
      ))}
    </nav>
  );
}

/* the free space between the desktop icons and the widgets, when the screen is wide enough for both */
const free = (W: number) => (W >= 1180 ? { lo: 124, hi: W - 380 } : { lo: 16, hi: W - 16 });
/** windows open there, a little narrower if that is all it takes */
const fitted = (w: number, W: number) => {
  const { lo, hi } = free(W);
  return Math.min(w, W - 32, hi - lo >= w * 0.8 ? hi - lo : Infinity);
};

/* a window: opens out of its dock icon, drags by its title bar, minimises back into the dock */
function Window({ win, area }: { win: Win; area: React.RefObject<HTMLDivElement | null> }) {
  const os = useOS();
  const def = APPS[win.id];
  const el = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(false);
  const maxRef = useRef(false);
  const geo = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const dr = useRef<Draggable | null>(null);
  const restoring = useRef(false);
  const closing = useRef(false);
  const osRef = useRef(os);
  useEffect(() => {
    osRef.current = os;
  });
  const isTop = os.top()?.id === win.id;
  const D = () => (reduced() ? 0 : 1);

  const dockRect = () => document.querySelector<HTMLElement>(`.dk-dock [data-launch="${win.id}"]`)?.getBoundingClientRect() ?? null;
  // the x/y that puts this window's centre on a point of the screen
  const toward = (r: DOMRect) => {
    const node = el.current!;
    const A = (area.current ?? node.parentElement!).getBoundingClientRect();
    return { x: r.left + r.width / 2 - A.left - node.offsetWidth / 2, y: r.top + r.height / 2 - A.top - node.offsetHeight / 2 };
  };

  const shut = () => {
    if (closing.current) return;
    closing.current = true;
    const finish = () => osRef.current.closeNow(win.id);
    if (reduced()) return finish();
    gsap.to(el.current, { scale: 0.94, opacity: 0, duration: 0.18, ease: "power2.in", onComplete: finish });
  };

  useLayoutEffect(() => {
    const node = el.current!;
    // when the whole desktop appears at once, its own ref isn't there yet
    const a = area.current ?? node.parentElement!;
    const A = a.getBoundingClientRect();
    const w = fitted(def.w, A.width);
    const h = Math.min(def.h, A.height - 20);
    const n = Math.max(0, osRef.current.s.wins.length - 1) % 6;
    // each new one a little further down, but none of them on the files or the widgets if there is room beside them
    const { lo, hi } = free(A.width);
    const fits = w <= hi - lo;
    const x = clamp((lo + hi - w) / 2 + n * 28, fits ? lo : 16, (fits ? hi : A.width - 16) - w);
    const y = clamp((A.height - h) / 2 - 8 + n * 24, 10, Math.max(10, A.height - h - 10));
    geo.current = { x, y, w, h };
    gsap.set(node, { x, y, width: w, height: h, scale: 1, opacity: 1 });
    const r = origins.get(win.id);
    if (!reduced()) {
      const here = { x, y, scale: 1, opacity: 1 };
      if (r) gsap.fromTo(node, { ...toward(r), scale: 0.1, opacity: 0 }, { ...here, duration: 0.5, ease: "expo.out" });
      else gsap.fromTo(node, { ...here, scale: 0.94, opacity: 0 }, { ...here, duration: 0.28, ease: "power2.out" });
    }
    node.focus({ preventScroll: true });
    dr.current = Draggable.create(node, {
      type: "x,y",
      trigger: bar.current,
      bounds: a,
      dragClickables: false,
      edgeResistance: 0.9,
      zIndexBoost: false,
      onPress() {
        osRef.current.focus(win.id);
      },
      onDragEnd() {
        geo.current.x = this.x;
        geo.current.y = this.y;
      },
    })[0];
    closers.set(win.id, shut);
    restorers.set(win.id, () => {
      restoring.current = true;
    });
    // keep it on screen when the browser window changes size
    const fit = () => {
      const B = a.getBoundingClientRect();
      const g = geo.current;
      g.w = fitted(def.w, B.width);
      g.h = Math.min(def.h, B.height - 20);
      g.x = clamp(g.x, 0, Math.max(0, B.width - g.w));
      g.y = clamp(g.y, 0, Math.max(0, B.height - g.h));
      if (maxRef.current) gsap.set(node, { x: 0, y: 0, width: B.width, height: B.height });
      else gsap.set(node, { x: g.x, y: g.y, width: g.w, height: g.h });
      dr.current?.update(true);
    };
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      dr.current?.kill();
      closers.delete(win.id);
      restorers.delete(win.id);
      gsap.killTweensOf(node);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // coming back out of the dock
  useLayoutEffect(() => {
    if (win.min || !restoring.current) return;
    restoring.current = false;
    const node = el.current!;
    const target = maxRef.current ? { x: 0, y: 0 } : { x: geo.current.x, y: geo.current.y };
    const r = dockRect();
    if (reduced() || !r) gsap.set(node, { ...target, scale: 1, opacity: 1 });
    else gsap.fromTo(node, { ...toward(r), scale: 0.08, opacity: 0 }, { ...target, scale: 1, opacity: 1, duration: 0.5, ease: "expo.out" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.min]);

  const minimize = () => {
    const r = dockRect();
    const done = () => osRef.current.minimize(win.id, true);
    if (reduced() || !r) return done();
    gsap.to(el.current, { ...toward(r), scale: 0.08, opacity: 0, duration: 0.42, ease: "power3.in", onComplete: done });
  };

  const toggleMax = () => {
    const node = el.current!;
    const A = area.current!.getBoundingClientRect();
    const going = !maxRef.current;
    const g = geo.current;
    if (going) dr.current?.disable();
    gsap.to(node, {
      ...(going ? { x: 0, y: 0, width: A.width, height: A.height } : { x: g.x, y: g.y, width: g.w, height: g.h }),
      duration: 0.36 * D(),
      ease: "power3.inOut",
      onComplete: () => {
        if (!going) dr.current?.enable();
        dr.current?.update(true);
      },
    });
    maxRef.current = going;
    setMax(going);
  };

  return (
    <section
      ref={el}
      tabIndex={-1}
      className={`win ${isTop ? "focus" : ""} ${win.min ? "min" : ""} ${max ? "max" : ""} ${def.tone === "light" ? "tone-light" : ""}`}
      style={{ zIndex: win.z }}
      role="dialog"
      aria-label={def.name}
      onPointerDownCapture={() => os.focus(win.id)}
    >
      <div
        className="win-bar"
        ref={bar}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button")) toggleMax();
        }}
      >
        <div className="win-lights">
          <button className="wl wl-close" aria-label={`Close ${def.name}`} onClick={() => os.close(win.id)}>
            <svg viewBox="0 0 12 12" aria-hidden>
              <path d="M3.5 3.5l5 5m0-5l-5 5" />
            </svg>
          </button>
          <button className="wl wl-min" aria-label={`Minimise ${def.name}`} onClick={minimize}>
            <svg viewBox="0 0 12 12" aria-hidden>
              <path d="M3 6h6" />
            </svg>
          </button>
          <button className="wl wl-max" aria-label={max ? `Restore ${def.name}` : `Fill the screen with ${def.name}`} onClick={toggleMax}>
            <svg viewBox="0 0 12 12" aria-hidden>
              {max ? <path d="M4 2.8v3.4h-1.2M8 9.2V5.8h1.2M4 6.2L2.8 7.4M8 5.8l1.2-1.2" /> : <path d="M3 6h6M6 3v6" />}
            </svg>
          </button>
        </div>
        <span className="win-title">{def.name}</span>
      </div>
      <div className="win-app">
        <def.C id={win.id} params={win.params} visible={!win.min} nonce={win.nonce} />
      </div>
    </section>
  );
}

/* a film takes the whole screen. it opens and closes like an old lens, around its icon */
function Full({ win }: { win: Win }) {
  const os = useOS();
  const def = APPS[win.id];
  const el = useRef<HTMLDivElement>(null);
  const osRef = useRef(os);
  useEffect(() => {
    osRef.current = os;
  });
  useLayoutEffect(() => {
    const node = el.current!;
    const lens = () => {
      const r = (document.querySelector(`.dk-dock [data-launch="${win.id}"]`) ?? node).getBoundingClientRect();
      return `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    };
    const wide = Math.hypot(window.innerWidth, window.innerHeight);
    const o = { r: 0 };
    let at = lens();
    const paint = () => void (node.style.clipPath = `circle(${o.r}px at ${at})`);
    let closing = false;
    if (!reduced()) {
      paint();
      gsap.to(o, { r: wide, duration: 0.85, ease: "power3.inOut", onUpdate: paint, onComplete: () => void (node.style.clipPath = "") });
    }
    closers.set(win.id, () => {
      if (closing) return;
      closing = true;
      const done = () => osRef.current.closeNow(win.id);
      if (reduced()) return done();
      at = lens();
      gsap.killTweensOf(o);
      gsap.fromTo(o, { r: wide }, { r: 0, duration: 0.6, ease: "power3.inOut", onUpdate: paint, onComplete: done });
    });
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    return () => {
      closers.delete(win.id);
      gsap.killTweensOf(o);
      // back to the icon it came from
      if (closing) document.querySelector(`.dk-dock [data-launch="${win.id}"]`)?.closest("button")?.focus({ preventScroll: true });
    };
  }, [win.id]);
  return (
    <div ref={el} className="dk-full" role="dialog" aria-modal="true" aria-label={def.name} tabIndex={-1}>
      <def.C id={win.id} params={win.params} visible={!win.min && os.top()?.id === win.id} nonce={win.nonce} />
    </div>
  );
}

function Dock() {
  const os = useOS();
  const badges = useBadges(os.s.update);
  const running = new Set(os.s.wins.map((w) => w.id));
  const ref = useRef<HTMLElement>(null);
  const centers = useRef<number[]>([]);
  const raf = useRef(0);

  const enter = () => {
    if (reduced() || !ref.current) return;
    ref.current.classList.add("mag");
    centers.current = [...ref.current.querySelectorAll<HTMLElement>(".dk-item")].map((it) => {
      const r = it.getBoundingClientRect();
      return r.left + r.width / 2;
    });
  };
  const move = (e: React.MouseEvent) => {
    if (!centers.current.length) enter();
    if (!centers.current.length || !ref.current) return;
    const x = e.clientX;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      const b = parseFloat(getComputedStyle(node).getPropertyValue("--base")) || 52;
      const big = b * 1.55;
      const range = b * 2.8;
      node.querySelectorAll<HTMLElement>(".dk-item").forEach((it, k) => {
        const t = Math.max(0, 1 - Math.abs(x - centers.current[k]) / range);
        it.style.setProperty("--s", (b + (big - b) * t * t * (3 - 2 * t)).toFixed(1) + "px");
      });
    });
  };
  const leave = () => {
    cancelAnimationFrame(raf.current);
    centers.current = [];
    ref.current?.classList.remove("mag");
    ref.current?.querySelectorAll<HTMLElement>(".dk-item").forEach((it) => it.style.removeProperty("--s"));
  };

  return (
    <nav className="dk-dock" aria-label="Dock" ref={ref} onMouseEnter={enter} onMouseMove={move} onMouseLeave={leave} inert={os.s.stage !== "home"}>
      {DESK_DOCK.map((id, i) => (
        <DockItem key={id} id={id} i={i} running={running.has(id)} badge={badges[id]} />
      ))}
      <span className="dk-sep" aria-hidden />
      <DockItem id="trash" i={DESK_DOCK.length} running={running.has("trash")} />
    </nav>
  );
}

function DockItem({ id, i, running, badge }: { id: AppId; i: number; running: boolean; badge?: number }) {
  const os = useOS();
  const ic = useRef<HTMLSpanElement>(null);
  const name = APPS[id].name;
  return (
    <button
      className="dk-item"
      style={{ "--i": i } as React.CSSProperties}
      aria-label={`${name}${badge ? `, ${badge} new` : ""}${running ? ", open" : ""}`}
      onClick={() => {
        sfx.tap();
        if (!running && !reduced()) gsap.to(ic.current, { keyframes: { y: [0, -20, 0, -8, 0] }, duration: 0.7, ease: "none" });
        os.open(id, undefined, ic.current);
      }}
    >
      <span className="dk-ic" ref={ic} data-launch={id}>
        <AppIcon id={id} />
        {badge ? <span className="badge">{badge}</span> : null}
      </span>
      <span className="dk-tip" aria-hidden>
        {name}
      </span>
      {running && <i className="dk-dot" aria-hidden />}
    </button>
  );
}
