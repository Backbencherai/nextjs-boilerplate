import { render } from "preact";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/rooms.css";
import { App } from "./app/App";
import { start } from "./app/director";
import { errand } from "./app/errand";

void (async () => { const job = await errand(); render(<App />, document.getElementById("ui")!); await start(document.getElementById("c") as HTMLCanvasElement, job); })();
