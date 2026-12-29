import { signal } from "@preact/signals";
import type { Eye } from "../story/eye";
import type { Film } from "../story/film";
import type { Answer } from "../story/finger";
import { Look } from "../story/look";
export const chosen = signal<number | null>(null);
export class Home {
  private l = new Look();
  constructor(readonly eye: Eye, readonly film: Film) {}
  async load() {}
  async ready() {}
  enter(_t: number, _soft = false) {}
  leave() {}
  drag(_x: number, _y: number) {}
  tap(_x: number, _y: number, _t: number): Answer | null { return null; }
  at(_t: number, _dt: number): Look { return this.film.whole(this.l.clean()); }
}
