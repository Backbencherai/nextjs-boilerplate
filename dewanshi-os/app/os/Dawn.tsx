import { opening as T } from "../content";

/* The very first thing anybody sees: one warm light in the dark, with a heartbeat. It is plain HTML and CSS, so it is
   there before the rest of the site has even arrived; the opening takes over from it (app/os/dawn.ts). */

export default function Dawn() {
  return (
    <div id="dawn" aria-hidden suppressHydrationWarning>
      <p className="hand">{T.forHer}</p>
      <span className="dw-light">
        <i />
        <i />
        <b />
        <s />
        <s />
        <s />
        <s />
        <s />
      </span>
    </div>
  );
}
