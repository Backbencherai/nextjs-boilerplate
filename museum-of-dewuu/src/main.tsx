import { render } from "preact";
import "./styles/base.css";
import "./styles/show.css";
import "./styles/home.css";
import "./styles/screens.css";
import { App } from "./app/App";
import { start } from "./app/director";

declare global { interface Window { __ticket?: Promise<void>; __tear?: () => void } }

render(<App />, document.getElementById("ui")!);
void start(document.getElementById("c") as HTMLCanvasElement);
