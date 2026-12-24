import { useEffect, useRef } from "preact/hooks";
import { Case } from "./Case";
import { Deed } from "./deed/Deed";
import { Evening } from "./Evening";
import { Home } from "./Home";
import { I } from "./icons";
import { needTap } from "./music";
import { mode, screen, toast } from "./state";
import { Viewer } from "./Viewer";

/** the window of the YouTube player. Phones that refuse to start it by themselves get a tap on it */
function Player() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => needTap.subscribe((on) => { box.current?.classList.toggle("on", on); box.current?.toggleAttribute("inert", !on); }), []);
  return (
    <div class="yt" ref={box} role="group" aria-label="Our song">
      <p>Tap play once and our song starts</p>
      <button type="button" aria-label="Close" onClick={() => (needTap.value = false)}><I n="close" s={18} /></button>
      <div id="yt" />
    </div>
  );
}

function Room() {
  const s = screen.value; if (!s) return null;
  switch (s.id) {
    case "work": return <Viewer photo={s.photo} />;
    case "case": return <Case n={s.n} key={s.n} />;
    case "deed": return <Deed />;
    default: return null;
  }
}

export function App() {
  return (
    <>
      <Player />
      <Evening />
      {mode.value === "home" && <Home />}
      <Room />
      {toast.value && <div class="toast" role="status" key={toast.value.id}>{toast.value.text}</div>}
    </>
  );
}
