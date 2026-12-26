import { FilmScreen } from "../film/Screen";
import { HomeScreen } from "../home/Home";
import { BeatPage } from "../pages/Beat";
import { BoothPage } from "../pages/Booth";
import { LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { PrintsPage } from "../pages/Prints";
import { SignPage } from "../pages/Sign";
import { WordsPage } from "../pages/Words";
import { YoursPage } from "../pages/Yours";
import { FlatFilm } from "../flat/Flat";
import { film, flat } from "./director";
import { mode, page, toast, type Page } from "./state";

const open = (p: Page) => { switch (p.id) { case "beat": return <BeatPage got={p.got} />; case "words": return <WordsPage n={p.n} />; case "letters": return <LettersPage n={p.n} />; case "sign": return <SignPage />; case "booth": return <BoothPage />; case "prints": return <PrintsPage photo={p.photo} straight={p.orders} />; case "yours": return <YoursPage />; case "menu": return <MenuPage />; } };
/** makes lines that are cut into gold out of a picture that says how deep they are */
const Cut = () => <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="cut" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .20  0 0 0 0 .07  0 0 0 0 .01  .92 0 0 0 0" result="d" /><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .78  .75 0 0 0 0" result="l" /><feOffset in="l" dy="1.3" result="m" /><feMerge><feMergeNode in="m" /><feMergeNode in="d" /></feMerge></filter></svg>;
export function App() {
  const m = mode.value, p = page.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "burst" || m === "film" || m === "last") && (flat.value ? <FlatFilm /> : film.value && <FilmScreen />)}{m === "home" && <HomeScreen />}{flat.value && <Cut />}{m === "home" && p && open(p)}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}</>;
}
