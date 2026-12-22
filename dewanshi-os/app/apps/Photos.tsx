"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { play, useMusic, audible } from "../os/music";
import { BOTH, albums, best, captions, facePos, full, memories, ratio, thumb, memoryPairs } from "../content";
import { listShots, CHANGED, type Shot } from "../lib/boothdb";
import { assetNow } from "../lib/asset";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { useEsc, useLocal, useToast } from "./ui";

type Item = { key: string; thumb: string; full: string; caption: string; photo?: string };
const ITEMS: Item[] = BOTH.map((id) => ({ key: id, thumb: thumb(id), full: full(id), caption: captions[id], photo: id }));
const byId = (id: string) => ITEMS.find((i) => i.photo === id)!;
// four different moments for the empty Favourites preview (the first few photos are one burst)
const PEEK = memoryPairs.slice(0, 4).map(byId);

type Tab = "library" | "foryou" | "albums";
type Memory = (typeof memories)[number];

export default function Photos({ params, nonce, visible }: AppProps) {
  const os = useOS();
  const [tab, setTab] = useState<Tab>("foryou");
  const [album, setAlbum] = useState<string | null>(null);
  const [view, setView] = useState<{ items: Item[]; i: number } | null>(null);
  const [film, setFilm] = useState<Memory | null>(null);
  const [favs, setFavs] = useLocal<string[]>("dos-favs", []);
  const [shots, setShots] = useState<(Shot & { url: string })[]>([]);
  const [toast, show] = useToast();

  // pictures from the Camera live in their own album
  useEffect(() => {
    let urls: string[] = [];
    const refresh = () =>
      listShots().then((list) => {
        urls.forEach(URL.revokeObjectURL);
        const next = list.map((s) => ({ ...s, url: URL.createObjectURL(s.blob) }));
        urls = next.map((s) => s.url);
        setShots(next);
      });
    refresh();
    window.addEventListener(CHANGED, refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      urls.forEach(URL.revokeObjectURL);
    };
  }, []);
  const booth: Item[] = useMemo(() => shots.map((s) => ({ key: s.id, thumb: s.url, full: s.url, caption: s.caption || "from the photo booth" })), [shots]);

  // opened to a tab or a photo from somewhere else
  useEffect(() => {
    if (!params) return;
    if (params.tab === "foryou" || params.tab === "library" || params.tab === "albums") setTab(params.tab);
    if (typeof params.photo === "string" && BOTH.includes(params.photo)) setView({ items: ITEMS, i: BOTH.indexOf(params.photo) });
    if (typeof params.album === "string") {
      setTab("albums");
      setAlbum(params.album);
    }
  }, [nonce, params]);

  const open = (items: Item[], i: number) => {
    sfx.tap();
    setView({ items, i });
  };
  const favItems = favs.map(byId).filter(Boolean);
  const allAlbums = [
    ...albums.map((a) => ({ id: a.id, name: a.name, items: a.ids.map(byId) })),
    { id: "favs", name: "Favourites", items: favItems },
    ...(booth.length ? [{ id: "booth", name: "Photo booth", items: booth }] : []),
  ];
  const cur = allAlbums.find((a) => a.id === album);

  const toggleFav = (id: string, at?: Element | null) => {
    const on = !favs.includes(id);
    setFavs((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
    if (on && at) {
      const r = at.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { n: 14, size: [10, 18], speed: [120, 300] });
    }
    sfx.pop();
  };

  const title = cur ? cur.name : tab === "library" ? "Library" : tab === "foryou" ? "For You" : "Albums";
  const today = useMemo(() => byId(best[Math.floor(Date.now() / 864e5) % best.length]), []);

  return (
    <div className="app pt-app">
      <header className="app-head pt-head">
        {cur && (
          <button className="back" onClick={() => setAlbum(null)} aria-label="Back to Albums">
            <G n="back" />
            <span>Albums</span>
          </button>
        )}
        <div className="head-txt">
          <h1 className="app-title">{title}</h1>
          {!cur && tab === "library" && <p className="app-sub">{ITEMS.length} photos of us</p>}
          {cur && <p className="app-sub">{cur.items.length} photos</p>}
        </div>
      </header>
      {!cur && (
        <div className="pt-tabs">
          <div className="seg" role="tablist" aria-label="Photos">
            {(["library", "foryou", "albums"] as Tab[]).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {t === "library" ? "Library" : t === "foryou" ? "For You" : "Albums"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="app-body pt-body" key={cur ? `album-${cur.id}` : tab}>
        {cur ? (
          <Grid items={cur.items} onOpen={(i) => open(cur.items, i)} empty={cur.id === "favs" ? "Tap ♥ on a photo to keep it here." : "Nothing here yet."} />
        ) : tab === "library" ? (
          <Grid items={ITEMS} onOpen={(i) => open(ITEMS, i)} />
        ) : tab === "foryou" ? (
          <>
            <h2 className="sec-title">Memories</h2>
            <div className="pt-mems">
              {memories.map((m) => (
                <button key={m.id} className="pt-mem" onClick={() => (sfx.tap(), setFilm(m))}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={full(m.cover)} alt="" />
                  <span className="pt-mem-txt">
                    <b>{m.title}</b>
                    <small>{m.sub}</small>
                  </span>
                  <span className="pt-mem-play" aria-hidden>
                    <G n="play" />
                  </span>
                </button>
              ))}
            </div>
            <h2 className="sec-title">
              Featured photo
              <small>picked for today</small>
            </h2>
            <button className="pt-feat" onClick={() => open(ITEMS, ITEMS.indexOf(today))}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={today.full} alt="" />
              <span className="hand">{today.caption}</span>
            </button>
            <h2 className="sec-title">
              Favourites
              <small>{favItems.length ? `${favItems.length} kept close` : "tap ♥ on any photo"}</small>
            </h2>
            {favItems.length ? <Grid items={favItems} onOpen={(i) => open(favItems, i)} /> : <Grid items={PEEK} onOpen={(i) => open(ITEMS, ITEMS.indexOf(PEEK[i]))} dim />}
          </>
        ) : (
          <div className="pt-albums">
            {allAlbums.map((a) => (
              <button key={a.id} className="pt-album" onClick={() => (sfx.tap(), setAlbum(a.id))}>
                <span className="pt-album-cover">
                  {a.items[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.items[0].thumb} alt="" />
                  ) : (
                    <G n="heart" />
                  )}
                </span>
                <b>{a.name}</b>
                <small>{a.items.length}</small>
              </button>
            ))}
          </div>
        )}
      </div>

      {view && (
        <Viewer
          items={view.items}
          start={view.i}
          favs={favs}
          onFav={toggleFav}
          onClose={() => setView(null)}
          onWallpaper={(id) => {
            os.setPrefs({ wallpaper: id });
            show("Set as your wallpaper ♥");
          }}
          onPrint={(add, from) => os.open("prints", { add }, from)}
          visible={visible}
        />
      )}
      {film && <Film m={film} onClose={() => setFilm(null)} />}
      {toast}
    </div>
  );
}

function Grid({ items, onOpen, empty, dim }: { items: Item[]; onOpen: (i: number) => void; empty?: string; dim?: boolean }) {
  if (!items.length) return <p className="empty">{empty}</p>;
  return (
    <div className={`pt-grid ${dim ? "dim" : ""}`}>
      {items.map((it, i) => (
        <button key={it.key} className="pt-cell" onClick={() => onOpen(i)} aria-label={it.caption} style={{ "--d": `${Math.min(i, 20) * 18}ms` } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={it.thumb} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}

function Viewer({
  items,
  start,
  favs,
  onFav,
  onClose,
  onWallpaper,
  onPrint,
  visible,
}: {
  items: Item[];
  start: number;
  favs: string[];
  onFav: (id: string, at?: Element | null) => void;
  onClose: () => void;
  onWallpaper: (id: string) => void;
  onPrint: (what: string, from: Element) => void;
  visible: boolean;
}) {
  const [i, setI] = useState(start);
  const it = items[Math.min(i, items.length - 1)];
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const img = useRef<HTMLImageElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const go = (d: number) => setI((v) => (v + d + items.length) % items.length);
  useEsc(true, onClose);
  useEffect(() => {
    if (!visible) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, items.length]);
  useEffect(() => {
    strip.current?.querySelector(".on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [i]);
  if (!it) return null;
  const fav = !!it.photo && favs.includes(it.photo);
  return (
    <div className="pv" role="dialog" aria-label="Photo" data-tone="light">
      <div className="pv-top">
        <button className="ibtn" onClick={onClose} aria-label="Close photo">
          <G n="close" />
        </button>
        <span className="pv-count">
          {i + 1} of {items.length}
        </span>
        <a className="ibtn" href={assetNow(it.full)} download={`us-${it.key}.jpg`} aria-label="Download this photo">
          <G n="download" />
        </a>
      </div>
      <div
        className="pv-stage"
        onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId })}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId || !img.current) return;
          const dx = e.clientX - d.x;
          const dy = Math.max(0, e.clientY - d.y);
          img.current.style.transform = Math.abs(dx) > dy ? `translateX(${dx * 0.6}px)` : `translateY(${dy * 0.6}px) scale(${1 - Math.min(0.2, dy / 1500)})`;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (img.current) img.current.style.transform = "";
          if (!d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (dy > 110 && Math.abs(dx) < dy) onClose();
          else if (dx < -50) go(1);
          else if (dx > 50) go(-1);
        }}
        onPointerCancel={() => {
          drag.current = null;
          if (img.current) img.current.style.transform = "";
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} key={it.key} className="pv-img" src={it.full} alt={it.caption} draggable={false} />
        <button className="pv-nav prev" onClick={() => go(-1)} aria-label="Previous photo">
          <G n="back" />
        </button>
        <button className="pv-nav next" onClick={() => go(1)} aria-label="Next photo">
          <G n="next" />
        </button>
      </div>
      <p className="pv-cap hand" key={"c" + it.key}>
        {it.caption}
      </p>
      <div className="pv-bar">
        {it.photo ? (
          <>
            <button className={`pv-act ${fav ? "on" : ""}`} onClick={(e) => onFav(it.photo!, e.currentTarget)} aria-pressed={fav}>
              <G n={fav ? "heartFill" : "heart"} />
              <span>Favourite</span>
            </button>
            <button className="pv-act" onClick={() => onWallpaper(it.photo!)}>
              <G n="image" />
              <span>Wallpaper</span>
            </button>
          </>
        ) : null}
        <button className="pv-act" onClick={(e) => onPrint(it.photo ? `photo:${it.photo}` : `shot:${it.key}`, e.currentTarget)}>
          <G n="print" />
          <span>Print</span>
        </button>
      </div>
      <div className="pv-strip" ref={strip}>
        {items.map((x, k) => (
          <button key={x.key} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Photo ${k + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.thumb} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* a Memory: a little film, like a story, with the song */
function Film({ m, onClose }: { m: Memory; onClose: () => void }) {
  const [k, setK] = useState(0);
  const [hold, setHold] = useState(false);
  const [end, setEnd] = useState(false);
  const pressed = useRef(0);
  const music = useMusic();
  const fast = "fast" in m && m.fast;
  const dur = fast ? 520 : 3600;
  useEsc(true, onClose);
  useEffect(() => {
    if (hold || end) return;
    const t = window.setTimeout(() => (k + 1 < m.slides.length ? setK(k + 1) : setEnd(true)), dur);
    return () => clearTimeout(t);
  }, [k, hold, end, dur, m.slides.length]);
  const again = () => {
    setEnd(false);
    setK(0);
  };
  return (
    <div className="film" role="dialog" aria-label={m.title} data-tone="light">
      <div className="film-bars" aria-hidden>
        {m.slides.map((_, j) => (
          <i key={j} className={j < k || end ? "done" : j === k ? "now" : ""} style={{ "--dur": `${dur}ms`, animationPlayState: hold ? "paused" : "running" } as React.CSSProperties} />
        ))}
      </div>
      <div className="film-top">
        <div>
          <b>{m.title}</b>
          <small>{m.sub}</small>
        </div>
        <button className="ibtn" onClick={onClose} aria-label="Close memory">
          <G n="close" />
        </button>
      </div>
      {m.slides.map((sl, j) =>
        Math.abs(j - k) <= 1 ? (
          <figure key={sl.id + j} className={`film-slide ${j === k ? "on" : ""}`} aria-hidden={j !== k} style={{ "--ar": ratio(sl.id), "--ar-tall": Math.min(1.25, ratio(sl.id)) } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="film-glow" src={thumb(sl.id)} alt="" />
            <div className="film-in">
              <span className="film-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={j % 2 ? "kb-b" : "kb-a"} src={full(sl.id)} alt={captions[sl.id]} style={{ objectPosition: facePos(sl.id, 1.25), animationPlayState: hold ? "paused" : "running" }} />
              </span>
              <figcaption className="film-note hand">{sl.note}</figcaption>
            </div>
          </figure>
        ) : null
      )}
      <div
        className="film-tap"
        onPointerDown={() => {
          pressed.current = performance.now();
          setHold(true);
        }}
        onPointerUp={(e) => {
          setHold(false);
          // a long press only pauses; a tap moves on (or back, on the left)
          if (end || performance.now() - pressed.current > 350) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX - r.left < r.width / 3) setK(Math.max(0, k - 1));
          else if (k + 1 < m.slides.length) setK(k + 1);
          else setEnd(true);
        }}
        onPointerLeave={() => setHold(false)}
      />
      {!audible(music) && !end && (
        <button className="film-song" onClick={() => play()}>
          <G n="play" /> play our song
        </button>
      )}
      {end && (
        <div className="film-end">
          <p className="hand">the end. (not really, we&apos;re just getting started)</p>
          <div>
            <button className="btn" onClick={again}>
              <G n="replay" /> Watch again
            </button>
            <button className="btn soft" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
