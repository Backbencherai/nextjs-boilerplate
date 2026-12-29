import { render } from "preact";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/rooms.css";
import "./styles/tablet.css";
import { App } from "./app/App";
import { start } from "./app/director";
import { bring, errand, make, TORN, type Errand } from "./app/errand";
import { become, workshop } from "./pages/yours/become";
import { readSite } from "./pages/yours/site";

/** another link in the same window is another story */
addEventListener("hashchange", () => { if (/^#(u|deed|order|mist|side|make)\b/.test(location.hash)) location.reload(); });

void (async () => {
  const first = window.__first; let job: Errand | null = null;
  if (location.hash.startsWith("#u=")) {
    const made = await readSite(location.hash); if (!made) { first.tell(TORN, { torn: true }); return; }
    // what came along with it is only brought once
    become(made); if (made.more) { job = await bring(made.more.what, made.more.code); try { history.replaceState(null, "", `#u=${made.code}`); } catch { /* a page inside a page */ } }
  } else job = await errand();
  if (!job && workshop()) job = make();
  if (job) first.tell(job.line, job);
  render(<App />, document.getElementById("ui")!); await start(document.getElementById("c") as HTMLCanvasElement, job);
})();
