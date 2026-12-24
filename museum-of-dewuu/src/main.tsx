import { render } from "preact";
import "./styles/base.css";
import "./styles/show.css";
import "./styles/home.css";
import "./styles/screens.css";
import "./styles/rooms.css";
import "./styles/make.css";
import { App } from "./app/App";
import { start } from "./app/director";
import { news, type Errand } from "./app/errand";
import { become, deedOf } from "./app/make/become";
import { readSite } from "./app/make/site";
import { load } from "./lib/store";

declare global { interface Window { __ticket?: Promise<void>; __tear?: () => void } }

/** another link in the same window is another evening */
addEventListener("hashchange", () => { if (/^#(for|sign|order|make)\b/.test(location.hash)) location.reload(); });

void (async () => {
  let job: Errand | null = null;
  if (location.hash.startsWith("#for=")) {
    const made = await readSite(location.hash);
    if (!made) {      // a chat app has cut the link
      const stub = document.getElementById("stub") as HTMLButtonElement; stub.disabled = true; stub.querySelector(".tk-go")!.textContent = "This ticket is torn already";
      document.getElementById("note")!.textContent = "The link lost a piece on the way. Please ask for it once more."; return;
    }
    become(made); const c = deedOf(made);
    if (c.fresh.length && load("mu-been", 0)) job = news(c);      // the evening is known here, the name is new
  }
  render(<App />, document.getElementById("ui")!);
  await start(document.getElementById("c") as HTMLCanvasElement, job);
})();
