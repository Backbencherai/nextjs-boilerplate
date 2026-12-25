import { models } from "./models";
import { flat } from "./pack";
/* Turns, cuts and bends every piece in the background */
self.onmessage = (e: MessageEvent<{ id: number; name: string; dark?: Uint8Array }>) => {
  const { id, name, dark } = e.data;
  try { const m = flat(models[name](), dark); (self as unknown as Worker).postMessage({ id, m }, [m.P.buffer, m.N.buffer, m.X.buffer, m.G.buffer, m.U.buffer, m.F.buffer]); } catch (x) { self.postMessage({ id, error: String(x) }); }
};
