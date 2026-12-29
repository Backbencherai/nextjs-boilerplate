import { FlatHome, HomeScreen } from "../home/Home";
import { BoothPage } from "../pages/Booth";
import { DeedPage } from "../pages/Deed";
import { LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { MoonPage } from "../pages/Moon";
import { PhotosPage } from "../pages/Photos";
import { PrintsPage } from "../pages/Prints";
import { RealPage } from "../pages/Real";
import { ScopePage } from "../pages/Scope";
import { YoursPage } from "../pages/Yours";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, t = toast.value, p = m === "home" ? page.value : null;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}{m === "home" && (home.value ? <HomeScreen /> : flat.value && <FlatHome />)}
    {p?.id === "photos" && <PhotosPage n={p.n} all={p.all} />}{p?.id === "letters" && <LettersPage n={p.n} />}{p?.id === "deed" && <DeedPage />}{p?.id === "booth" && <BoothPage kept={p.shot} />}{p?.id === "real" && <RealPage code={p.code} />}{p?.id === "prints" && <PrintsPage photo={p.photo} straight={p.orders} />}{p?.id === "scope" && <ScopePage code={p.code} />}{p?.id === "moon" && <MoonPage key={p.code ?? ""} code={p.code} />}{p?.id === "yours" && <YoursPage />}{p?.id === "menu" && <MenuPage />}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
