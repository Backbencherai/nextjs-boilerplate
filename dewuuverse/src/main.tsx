import { render } from "preact";
import "./styles/fonts.css";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/ground.css";
import "./styles/flat.css";
import { App } from "./app/App";
import { start } from "./app/director";
import { errand, make, news, ordered, type Errand } from "./app/errand";
import { load } from "./lib/store";
import { become, lawsOf, workshop } from "./pages/yours/become";
import { readSite } from "./pages/yours/site";

/** another link in the same window is another universe */
addEventListener("hashchange", () => { if (/^#(u|sign|order|make)\b/.test(location.hash)) location.reload(); });

void (async () => {
  const first = window.__first; let job: Errand | null = null;
  if (location.hash.startsWith("#u=")) {
    const made = await readSite(location.hash); if (!made) { first.tell("This link lost a piece on the way.", "Please ask for it once more.", { torn: true }); return; }
    become(made); const c = lawsOf(made); if (made.order) job = await ordered(made.order); else if (c.fresh.length && load("dv-been", 0)) job = news(c);
  } else job = await errand();
  if (!job && workshop()) job = make(true);
  if (job) first.tell(...job.lines, job);
  render(<App />, document.getElementById("ui")!);
  await start(document.getElementById("c") as HTMLCanvasElement, job);
})();
