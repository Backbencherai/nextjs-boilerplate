import { film, flat } from "./director";
import { mode } from "./state";
import { FilmScreen } from "../film/Screen";
import { HomeScreen } from "../home/Home";

export function App() {
  const m = mode.value;
  return <><div id="yt" aria-hidden="true" />{(m === "burst" || m === "film" || m === "last") && film.value && <FilmScreen />}{m === "home" && !flat.value && <HomeScreen />}</>;
}
