import { heartPhotos } from "../content";

/* Thirty squares in the shape of a heart, seven wide and six tall.
   The film, the final screen and the certificate all use the same one. */

const ROWS: number[][] = [
  [-2, -1, 1, 2],
  [-3, -2, -1, 0, 1, 2, 3],
  [-3, -2, -1, 0, 1, 2, 3],
  [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5],
  [-1.5, -0.5, 0.5, 1.5],
  [-0.5, 0.5],
];
export const COLS = 7;
export const LINES = ROWS.length;

/** x and y in squares from the top left, and how far from the middle (0 to 1) */
export type Cell = { id: string; x: number; y: number; far: number };

export const heartCells: Cell[] = ROWS.flatMap((r, y) => r.map((x) => ({ x: x + (COLS - 1) / 2, y, d: Math.hypot(x, (y - 2) * 1.05) })))
  .sort((a, b) => a.d - b.d)
  .map((c, k, all) => ({ id: heartPhotos[k], x: c.x, y: c.y, far: c.d / all[all.length - 1].d }));
