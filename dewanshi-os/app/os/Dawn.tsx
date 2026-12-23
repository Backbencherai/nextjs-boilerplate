import { opening as T } from "../content";

/* The very first thing anybody sees: a thin line of light in the dark, and a golden gate that comes out of it. It is
   plain HTML and CSS, so it is there before the rest of the site has even arrived; the drawing takes over from it in
   exactly the same place (app/os/dawn.ts, app/lib/heaven/gate.ts). */

export default function Dawn() {
  return (
    <div id="dawn" aria-hidden suppressHydrationWarning>
      <div className="dw-gate">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/heaven/gate.webp" alt="" width={758} height={1120} fetchPriority="high" decoding="sync" />
        <b />
        <i />
        <s />
        <s />
        <s />
        <s />
        <s />
        <s />
        <s />
      </div>
      <p className="hand">{T.forHer}</p>
      <p className="hand dw-in">{T.inside}</p>
    </div>
  );
}
