import { FlatHome, HomeScreen } from "../home/Home";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, t = toast.value, p = m === "home" ? page.value : null; void p;
  return <><div id="yt" aria-hidden="true" />{m === "film" && <FilmScreen />}{m === "home" && (home.value ? <HomeScreen /> : flat.value && <FlatHome />)}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
