import { useEffect, useRef } from "preact/hooks";
import { letters, sunLetter, us, worlds } from "../content";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { back, go, nav, swap } from "../app/state";
import { play } from "../app/sound";
import { Ground } from "./parts";

const Paper = ({ hello, text, photo, sign, under }: { hello: string; text: string[]; photo: string; sign: string; under?: string }) => { const mid = Math.min(2, text.length - 1); return <article class="lt"><h2>{hello}</h2>{text.slice(0, mid).map((t) => <p key={t}>{t}</p>)}{photo && <figure class="lt-f"><Pic id={photo} h={760} now alt={`${us.her} and ${us.from}`} /></figure>}{text.slice(mid).map((t) => <p key={t}>{t}</p>)}<footer><b>{sign}</b>{under && <span>{under}</span>}</footer></article>; };

/** the long one, from the sun */
export function LetterPage() { return <Ground name="My letter" tone="t-sun"><Paper {...sunLetter} /></Ground>; }

/** seven kinds of days, each with its own envelope. The stamp shows what is inside. */
export function LettersPage() {
  const page = nav.value.page as { n?: number }, n = page.n, open = n === undefined ? null : letters[n], top = useRef<HTMLDivElement>(null); useEffect(() => { top.current?.closest(".gr")?.scrollTo(0, 0); top.current?.closest(".gr-g")?.scrollTo(0, 0); }, [n]);
  if (!letters.length) return <Ground name={worlds.letters.name} tone="t-mail"><Paper {...sunLetter} /></Ground>;
  return (
    <Ground name={open ? `When ${open.when}` : "Letters"} tone="t-mail">
      <div ref={top}>
        {open && n !== undefined ? <div class="op" key={n}><p class="op-w">For when {open.when}</p><Paper hello={n === 6 ? "Dewuu!".replace("Dewuu", us.pet) : `${us.pet},`} text={open.text} photo={open.photo} sign={us.from} /><div class="duo"><button type="button" class="go two" onClick={() => { play("page"); back(); }}>Put it back</button><button type="button" class="go" onClick={() => { play("page"); swap({ page: { id: "letters", n: (n + 1) % letters.length } }); }}>Next letter</button></div></div>
          : <><h2 class="gr-t">What kind of day is it?</h2><ul class="env">{letters.map((l, i) => <li key={l.when} class={`e${i}`}><button type="button" onClick={() => { play("page"); go({ page: { id: "letters", n: i } }); }}><span class="env-t"><small>Open when</small><b>{l.when}</b></span>{l.photo ? <span class="env-s"><Pic id={l.photo} h={220} box={.8} /></span> : <span class="env-s none"><I n="heart" s={30} /></span>}</button></li>)}</ul></>}
      </div>
    </Ground>
  );
}
