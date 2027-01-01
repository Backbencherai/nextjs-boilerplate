import type { Stage } from "../engine/stage";
import type { Puppet } from "../story/puppet";
import { view, type View } from "../story/view";
import type { Table } from "../world/world";
export class Home {
  ready: Promise<void> | undefined; private v = view();
  constructor(readonly t: Table, readonly stage: Stage, readonly p: Puppet) {}
  async load(_pause: () => Promise<void>) {} show(_on: boolean) {} enter(_T: number, _soft: boolean) { this.p.place(0, 0, 0); } leave() {} at(_T: number, dt: number): View { this.p.tick(dt); return this.v; }
  down(_x: number, _y: number) {} move(_x: number, _y: number) {} hover(_x: number, _y: number, _on: boolean) {} up(_x: number, _y: number, _tap: boolean) {}
}
