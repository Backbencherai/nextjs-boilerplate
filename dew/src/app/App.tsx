import { FlatHome, HomeScreen } from "../home/Home";
import { BoothPage } from "../pages/Booth";
import { DeedPage } from "../pages/Deed";
import { LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { MistPage } from "../pages/Mist";
import { PhotosPage } from "../pages/Photos";
import { PrintsPage } from "../pages/Prints";
import { SidePage } from "../pages/Side";
import { YoursPage } from "../pages/Yours";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, p = page.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}{m === "home" && (home.value ? <HomeScreen /> : flat.value && <FlatHome />)}
    {p?.id === "booth" && <BoothPage />}
    {p?.id === "deed" && <DeedPage />}
    {p?.id === "letters" && <LettersPage n={p.n} />}
    {p?.id === "mist" && <MistPage code={p.code} />}
    {p?.id === "photos" && <PhotosPage n={p.n} all={p.all} />}
    {p?.id === "prints" && <PrintsPage photo={p.photo} straight={p.orders} />}
    {p?.id === "side" && <SidePage code={p.code} />}
    {p?.id === "yours" && <YoursPage />}
    {p?.id === "menu" && <MenuPage />}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
