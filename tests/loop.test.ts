import { describe, expect, it } from "vitest";
import { runFirstLoop } from "../scripts/measure-first-loop";

describe("central pen first loop (spawn -> pond egg -> deposit -> hatch -> first income -> training)", () => {
  it("takes roughly 30 seconds with live guardians", () => {
    const totals = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => runFirstLoop(s, true).total).sort((a, b) => a - b);
    const median = totals[4];
    expect(median).toBeGreaterThan(22);
    expect(median).toBeLessThan(38);
    for (const t of totals) expect(t).toBeLessThan(120); // every seed completes
  });
});
