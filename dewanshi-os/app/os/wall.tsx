"use client";

import { BOTH, captions, cropFor, full, ratio, thumb } from "../content";
import { useOS } from "./store";
import HomeRose from "./HomeRose";

/** the wallpaper called "flower" is her flower: out of focus behind the icons of a phone, sharp where there is room for it */
export const isFlower = (id: string) => id === "flower";
export const isPhoto = (id: string) => BOTH.includes(id);
export const wallThumb = (id: string) => (isFlower(id) ? "/art/flower-tall.webp" : thumb(id));

/* A photo she picked is never a background: it hangs as a print in the space that is free,
   so no clock, icon or widget ever lands on their faces. Around it is the same photo, out of focus. */
export function Print({ id, className }: { id: string; className: string }) {
  // a very tall photo is trimmed a little, above and below the two of them
  const r = Math.max(0.7, ratio(id));
  const [x, y, w, h] = cropFor(id, r);
  const at = (from: number, part: number) => `${part > 0.999 ? 50 : (from / (1 - part)) * 100}%`;
  return (
    <div className={`print-room ${className}`} aria-hidden>
      <figure className="print" style={{ "--r": r, "--len": Math.max(12, captions[id]?.length ?? 0) } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={full(id)} alt="" draggable={false} style={{ objectPosition: `${at(x, w)} ${at(y, h)}` }} />
        <figcaption className="hand">{captions[id]}</figcaption>
      </figure>
    </div>
  );
}

export default function Wallpaper({ desktop }: { desktop: boolean }) {
  const { prefs, wins, stage } = useOS().s;
  const id = prefs.wallpaper;
  return (
    <>
      {isFlower(id) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={`wall ${desktop ? "sharp" : ""}`} src={desktop ? "/art/desk.webp" : "/art/home-tall.webp"} alt="" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="wall soft" src={thumb(id)} alt="" />
      )}
      {desktop && isFlower(id) && stage === "home" && <HomeRose busy={wins.some((w) => !w.min)} />}
      <div className="wall-shade" />
      {desktop && isPhoto(id) && <Print id={id} className="on-desk" />}
    </>
  );
}
