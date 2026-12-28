import { HomeScreen } from "../home/Home";
import { DeedPage } from "../pages/Deed";
import { LettersPage } from "../pages/Letters";
import { PhotosPage } from "../pages/Photos";
import { WordsPage } from "../pages/Words";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, p = page.value, t = toast.value; void flat;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}{m === "home" && home.value && <HomeScreen />}
    {p?.id === "photos" && <PhotosPage n={p.n} all={p.all} />}
    {p?.id === "words" && <WordsPage n={p.n} all={p.all} />}
    {p?.id === "letters" && <LettersPage n={p.n} />}
    {p?.id === "deed" && <DeedPage />}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
