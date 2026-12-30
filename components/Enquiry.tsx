"use client";

import { useRef, useState } from "react";
import { briefText, settingOptions, startOptions, whoOptions, type Brief } from "@/lib/brief";
import { channels } from "@/lib/site";
import { sports } from "@/lib/sports";

const choices = [...sports.map((s) => s.name), "Play area", "Clubhouse", "Gym"];

export function Enquiry({ sport }: { sport?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [wrong, setWrong] = useState<{ name?: string; phone?: string }>({});
  const [sent, setSent] = useState("");
  const ways = channels("");

  const send = (how: "WhatsApp" | "Email") => {
    const f = new FormData(form.current!), get = (k: string) => String(f.get(k) ?? "").trim();
    const name = get("name"), phone = get("phone"), bad: typeof wrong = {};
    if (!name) bad.name = "Please tell us your name.";
    if (phone.replace(/\D/g, "").length < 8) bad.phone = phone ? "That number looks too short." : "Please add a phone number.";
    setWrong(bad);
    if (bad.name || bad.phone) {
      form.current!.querySelector<HTMLInputElement>(bad.name ? "[name=name]" : "[name=phone]")!.focus();
      return;
    }
    const b: Brief = {
      who: get("who"), sport: f.getAll("sport").join(", "), place: get("place"), size: get("size"), setting: get("setting"), start: get("start"), name, phone, notes: get("notes"),
    };
    const way = channels(briefText(b)).find((w) => w.name === how)!;
    if (how === "WhatsApp") { if (!window.open(way.href, "_blank", "noopener")) location.href = way.href; } else location.href = way.href;
    setSent(how);
  };

  const chips = (name: string, list: string[], many = false) => (
    <div className="picks">
      {list.map((o) => <label key={o}><input type={many ? "checkbox" : "radio"} name={name} value={o} defaultChecked={o === sport} /><span>{o}</span></label>)}
    </div>
  );
  return (
    <form className="enquiry" ref={form} action={ways[0]?.href.split("?")[0]} noValidate onSubmit={(e) => { e.preventDefault(); send(ways.some((w) => w.name === "WhatsApp") ? "WhatsApp" : "Email"); }}>
      <fieldset><legend>I am a</legend>{chips("who", whoOptions)}</fieldset>
      <fieldset><legend>I want to build <small>choose any</small></legend>{chips("sport", choices, true)}</fieldset>
      <div className="two">
        <label>City or area<input name="place" autoComplete="address-level2" placeholder="Thane, Mumbai" /></label>
        <label>Space available<input name="size" placeholder="60 × 30 ft, or not sure" /></label>
        <label>Where will it go?
          <select name="setting" defaultValue=""><option value="">Choose one</option>{settingOptions.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
        <label>When do you want to start?
          <select name="start" defaultValue=""><option value="">Choose one</option>{startOptions.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
        <label>Your name
          <input name="name" autoComplete="name" required aria-invalid={!!wrong.name} aria-describedby={wrong.name ? "bad-name" : undefined} onChange={() => wrong.name && setWrong({ ...wrong, name: undefined })} />
          {wrong.name && <em id="bad-name">{wrong.name}</em>}
        </label>
        <label>Phone number
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={!!wrong.phone} aria-describedby={wrong.phone ? "bad-phone" : undefined} onChange={() => wrong.phone && setWrong({ ...wrong, phone: undefined })} />
          {wrong.phone && <em id="bad-phone">{wrong.phone}</em>}
        </label>
      </div>
      <label>Anything else? <small>optional</small><textarea name="notes" rows={3} /></label>
      <div className="row">
        {ways.some((w) => w.name === "WhatsApp") && <button className="btn ball">Send on WhatsApp</button>}
        {ways.some((w) => w.name === "Email") && <button type="button" className="btn ghost" onClick={() => send("Email")}>Send by email</button>}
      </div>
      <p className="hint" role="status">{sent ? `${sent === "Email" ? "Your email app" : "WhatsApp"} should be open with your answers filled in. Press send there to reach us.` : "This opens WhatsApp or your email app with your answers filled in. You press send."}</p>
    </form>
  );
}
