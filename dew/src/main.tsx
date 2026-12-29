import { render } from "preact";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/rooms.css";
import { App } from "./app/App";
import { start } from "./app/director";
import { errand } from "./app/errand";

/** another link in the same window is another story */
addEventListener("hashchange", () => { if (/^#(u|deed|order|mist|side|make)\b/.test(location.hash)) location.reload(); });

void (async () => {
  const first = window.__first, job = await errand(); if (job) first.tell(job.line, job);
  render(<App />, document.getElementById("ui")!); await start(document.getElementById("c") as HTMLCanvasElement, job);
})();
