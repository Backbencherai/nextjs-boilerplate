import { clock, crumbs } from "./clock";
import { dancers } from "./dancers";
import { desk } from "./desk";
import { drum } from "./drum";
import { frame, leaf, LONG, PIC } from "./frame";
import { heart } from "./heart";
import { iris } from "./iris";
import { locket } from "./locket";
import { Box } from "./parts";
import { reel } from "./reel";
import { VEINS } from "./veins";
import { vessel } from "./vessel";

const one = (f: (b: Box) => void) => () => { const b = new Box(); f(b); return b; };
/** every machine, by its name. The same numbers on every device, so the shadows that were baked for it fit */
export const models: Record<string, () => Box> = {
  heart: one((b) => { heart(b); clock(b); crumbs(b); locket(b); }), drum: one(drum), reel: one(reel), dancers: one(dancers), desk: one(desk), frame: one((b) => frame(b, PIC)), long: one((b) => frame(b, LONG)), leaf: one(leaf), iris: one((b) => iris(b, .84)), door: one((b) => iris(b, .84, { ring: false })),
  ...Object.fromEntries(Object.entries(VEINS).map(([k, v]) => [k, one((b) => vessel(b, v.len, v.bend, v.seed))])),
};
