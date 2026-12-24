import { useEffect, useState } from "preact/hooks";
import { deed, us } from "../content";
import { Pic } from "./Pic";
import { lastShot } from "./studio/keep";
import { signs } from "./deed/keep";
import { Ink } from "./deed/Ink";

/* Small versions of the rooms, for the map. */

/** the camera of the studio; once there is a new picture it hangs here */
export function MiniStudio() {
  const [src, setSrc] = useState("");
  useEffect(() => { let u = "", here = true; const f = () => void lastShot().then((s) => { if (!s || !here) return; if (u) URL.revokeObjectURL(u); u = URL.createObjectURL(s.blob); setSrc(u); }).catch(() => {}); f(); addEventListener("mu:shots", f); return () => { here = false; removeEventListener("mu:shots", f); if (u) URL.revokeObjectURL(u); }; }, []);
  if (src) return <div class="mi mi-hang"><span class="gold"><img src={src} alt="Your newest portrait" /></span></div>;
  return (
    <div class="mi" aria-hidden="true">
      <svg viewBox="0 0 320 300" class="mi-cam" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <defs><pattern id="hh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="currentColor" stroke-width="1.100" /></pattern></defs>
        <path d="M150 176L96 292M170 176L224 292M160 176V294" stroke-width="7" /><path d="M150 176L96 292M170 176L224 292M160 176V294" stroke="#0d3327" stroke-width="3" />
        <path d="M122 162h78v16h-78z" fill="#0d3327" /><path d="M122 162h78v16h-78z" fill="url(#hh)" />
        <path d="M196 60h22v96h-22z" fill="#0d3327" /><path d="M196 60h22v96h-22z" fill="url(#hh)" />
        <path d="M196 66l-10 6 -10-5 -10 9 -10-5 -10 9 -10-5v66l10-5 10 9 10-5 10 9 10-5 10 6z" fill="#0d3327" /><path d="M186 72v72M176 67v82M166 76v64M156 71v74M146 80v56" />
        <path d="M118 78h18v60h-18z" fill="#0d3327" /><path d="M118 78h18v60h-18z" fill="url(#hh)" /><path d="M88 90h30v36H88z" fill="#0d3327" /><path d="M96 90v36M108 90v36" /><path d="M88 84h-9v48h9z" fill="#0d3327" /><ellipse cx="79" cy="108" rx="5" ry="24" fill="currentColor" />
        <path d="M218 58c34-10 62 6 66 44 3 30-4 62-14 88-14-10-26-8-34-22-4-8-10-12-18-12z" fill="#0d3327" /><path d="M218 58c34-10 62 6 66 44 3 30-4 62-14 88-14-10-26-8-34-22-4-8-10-12-18-12z" fill="url(#hh)" opacity=".5" /><path d="M240 62c14 24 14 74 2 104M262 78c10 28 8 70-4 98" />
        <path d="M44 74l-16-8M38 108H18M44 142l-16 8" stroke-width="2.600" />
      </svg>
    </div>
  );
}

/** two posters of the exhibition */
export function MiniPoster() {
  return (
    <div class="mi mi-pos" aria-hidden="true">
      <div class="pos pos-b"><Pic id="054" h={520} box={0.8} /><p>Radha<br />and Krishna</p><small>One forehead kiss, on loan</small></div>
      <div class="pos pos-a"><p>Flash</p><Pic id="038" h={520} box={1.25} /><small>The Museum of Dewuu<br />Tonight, and every night</small></div>
    </div>
  );
}

/** the deed with the signatures it really has */
export function MiniDeed() {
  const s = signs.value;
  return (
    <div class="mi mi-deed" aria-hidden="true">
      <div class="dp">
        <p class="dp-a">{deed.top}</p><p class="dp-b">{deed.title}</p><i /><i /><i class="s" />
        <div class="dp-s"><span>{s.a && <Ink sig={s.a} color="#26306b" name={us.from} />}<small>{us.from}</small></span><b class={`seal ${s.a && s.b ? "" : "wait"}`} /><span>{s.b && <Ink sig={s.b} color="#6d1426" name={us.her} />}<small>{us.her}</small></span></div>
      </div>
    </div>
  );
}

export function MiniGuide() {
  return <div class="mi mi-guide" aria-hidden="true"><div class="hs mini"><div class="hs-ear"><i /><i /><i /></div><div class="hs-lcd"><b>22000</b></div><div class="hs-keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"].map((k) => <span key={k}>{k}</span>)}</div></div></div>;
}
