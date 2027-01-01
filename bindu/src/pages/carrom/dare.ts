import { sealed, unsealed } from "../../lib/b64";
import type { Who } from "../two";

/** a dare: who, and in how many shots */
export type Dare = { who: Who; n: number };
export const write = (who: Who, n: number) => sealed(`${who}${n}`);
export const read = (code?: string | null): Dare | null => { const s = code ? unsealed(code) : null, m = s ? /^([ab])(\d{1,3})$/.exec(s) : null; return m && +m[2] > 0 ? { who: m[1] as Who, n: +m[2] } : null; };
