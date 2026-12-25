import Maker from "../shape/maker.worker?worker&inline";
import type { Model } from "../shape/pack";

/** a machine, made in the background. If a browser has no such helper, it is made right here */
let helper: Worker | null | undefined, count = 0; const open = new Map<number, { yes: (m: Model) => void; no: () => void }>();
const here = async (name: string, dark?: Uint8Array): Promise<Model> => { const [{ models }, { flat }] = await Promise.all([import("../shape/models"), import("../shape/pack")]); return flat(models[name](), dark); };
export function make(name: string, dark?: Uint8Array): Promise<Model> {
  if (helper === undefined) try {
    helper = new Maker(); const lost = () => { helper = null; open.forEach((o) => o.no()); open.clear(); }; helper.onerror = lost; helper.onmessageerror = lost;
    helper.onmessage = (e: MessageEvent<{ id: number; m?: Model }>) => { const o = open.get(e.data.id); open.delete(e.data.id); if (e.data.m) o?.yes(e.data.m); else o?.no(); };
  } catch { helper = null; }
  if (!helper) return here(name, dark);
  return new Promise<Model>((yes, no) => { const id = ++count; open.set(id, { yes, no }); helper!.postMessage({ id, name, dark }); }).catch(() => here(name, dark));
}
