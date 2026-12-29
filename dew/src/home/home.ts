import type { Air } from "../story/air";
import type { Film } from "../story/film";
import type { Answer } from "../story/finger";
import { Look } from "../story/look";

/* The leaf she comes home to. */
export class Home {
  private l = new Look();
  constructor(readonly air: Air, readonly film: Film) {}
  async load() {}
  async ready() {}
  enter(_t: number, _soft = false) {}
  leave() {}
  drag(_x: number, _y: number) {}
  tap(_x: number, _y: number, _t: number): Answer | null { return null; }
  at(_t: number, dt: number): Look { void this.l; return this.film.at(10, 1, dt); }
}
