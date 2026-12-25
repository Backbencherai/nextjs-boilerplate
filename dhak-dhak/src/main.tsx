import { render } from "preact";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/pages.css";
import { App } from "./app/App";
import { start } from "./app/director";

/** another link in the same window is another heart */
addEventListener("hashchange", () => { if (/^#(u|sign|beat|order|make)\b/.test(location.hash)) location.reload(); });
render(<App />, document.getElementById("ui")!);
void start(document.getElementById("c") as HTMLCanvasElement, null);
