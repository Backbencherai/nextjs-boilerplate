import { render } from "preact";
import "./styles/base.css";
import "./styles/film.css";
import "./styles/home.css";
import "./styles/rooms.css";
import { App } from "./app/App";
import { start } from "./app/director";

render(<App />, document.getElementById("ui")!); void start(document.getElementById("c") as HTMLCanvasElement, null);
