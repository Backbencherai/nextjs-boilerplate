import { useEffect, useRef } from "preact/hooks";
import { lines, museum, us } from "../content";
import { shareText } from "../lib/share";
import { flat, landing, seen, show, toDoor } from "./director";
import { wish } from "./Evening";
import { lost } from "./phone";
import { play } from "./sound";
import { say, screen } from "./state";

/** the lake at the top of the page. The palace is only drawn while it can be seen */
export function Hero() {
  const hero = useRef<HTMLElement>(null), s = show.value;
  useEffect(() => {
    if (landing.value === "map") document.getElementById("map")?.scrollIntoView();
    landing.value = "";
    const io = new IntersectionObserver((e) => { seen.value = e[e.length - 1].isIntersecting && !screen.value; }, { threshold: 0.02 });
    io.observe(hero.current!);
    return () => io.disconnect();
  }, []);
  return (
    <section class={`hero ${flat.value || lost.value ? "flat" : ""}`} ref={hero}>
      <div class="hero-t">
        <h1>{lines.end}</h1>
        {wish.value && <p class="hero-w">Your lantern is up there now. It says: <q>{wish.value}</q></p>}
        <div class="hero-b">
          {s && <button class="btn gold" type="button" onClick={() => { play("page"); toDoor(); }}>Walk through it again</button>}
          {wish.value && <button class="btn line" type="button" onClick={async () => { const r = await shareText(`My lantern in the ${museum.name.replace(/^The /, "")} says: “${wish.value}”`); if (r === "copied") say("Copied. Paste it in our chat."); }}>Send my wish to {us.from}</button>}
        </div>
      </div>
    </section>
  );
}
