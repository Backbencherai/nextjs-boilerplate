import { pack } from "./pack";
self.onmessage = (e: MessageEvent<{ n: number; seed: number }>) => { const p = pack(e.data.n, e.data.seed); (self as unknown as Worker).postMessage(p, [p.a.buffer, p.b.buffer, p.la.buffer, p.lb.buffer, p.da.buffer, p.db.buffer]); };
