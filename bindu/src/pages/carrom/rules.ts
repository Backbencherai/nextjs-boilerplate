/* The rules, as everybody's uncle explains them. Nine light ones, nine dark ones, and the dot. */
/** 0: the light ones (b, the one this was made for), 1: the dark ones (a) */
export type Side = 0 | 1;
/** what has fallen into the pockets with one shot */
export type Fell = { men: Side[]; queen: boolean; striker: boolean };
export type Word = "next" | "again" | "many" | "waits" | "covered" | "lost" | "gift" | "foul" | "early" | "won" | "solo" | "both";
export type Verdict = { word: Word; /** one of these comes back to the middle */ back: Side[]; /** and the dot, too */ queen: boolean; again: boolean };
export class Match {
  left: [number, number] = [9, 9]; turn: Side = 0; shots = 0; /** the dot: on the board, in the hand of somebody who still has to cover it, or taken for good */ dot: "board" | "waits" | "kept" = "board"; by: Side | null = null; won: Side | null = null; /** alone: it is over as soon as the dot has fallen */ over = false;
  constructor(readonly two: boolean) {}
  judge(f: Fell): Verdict {
    this.shots++; const me = this.turn, you = (1 - me) as Side, back: Side[] = [];
    if (!this.two) { for (const s of f.men) this.left[s]--; if (f.striker) this.shots++; if (f.queen) { this.over = true; this.dot = "kept"; } return { word: f.queen ? "solo" : f.striker ? "both" : f.men.length > 1 ? "many" : f.men.length ? "again" : "next", back, queen: false, again: true }; }
    const mine = f.men.filter((s) => s === me).length, theirs = f.men.length - mine, waiting = this.dot === "waits"; this.left[me] -= mine; this.left[you] -= theirs; let word: Word = mine > 1 ? "many" : mine ? "again" : theirs ? "gift" : "next", again = mine > 0 || f.queen, queen = false;
    if (f.queen) { this.dot = "waits"; this.by = me; word = "waits"; }
    // whoever has it needs one of their own right after it, otherwise it goes back
    if (this.dot === "waits") { if (mine && !f.striker) { this.dot = "kept"; word = "covered"; } else if (waiting || f.striker) { this.dot = "board"; this.by = null; queen = true; again = false; word = "lost"; } }
    if (f.striker) { again = false; if (this.left[me] < 9) { back.push(me); this.left[me]++; } if (word !== "lost") word = "foul"; }
    if (!this.left[you]) { if (this.dot === "kept") this.won = you; else { back.push(you); this.left[you]++; } }
    if (!this.left[me] && this.won === null) { if (this.dot === "kept") this.won = me; else { back.push(me); this.left[me]++; again = false; word = "early"; } }
    if (this.won !== null) { this.over = true; word = "won"; } else if (!again) this.turn = you; return { word, back, queen, again };
  }
}
