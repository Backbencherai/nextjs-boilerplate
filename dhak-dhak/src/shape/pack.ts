import type { Box, Part } from "./parts";

/* A machine as plain lists of numbers, as small as they can be (32 bytes for a corner). A helper in the background makes
   them (maker.worker.ts), so that nothing on the page ever stops moving. */
export type Model = { parts: Part[]; n: number; P: Float32Array<ArrayBuffer>; N: Int8Array<ArrayBuffer>; X: Uint8Array<ArrayBuffer>; G: Uint16Array<ArrayBuffer>; U: Float32Array<ArrayBuffer>; F: Uint32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> };
export function flat(b: Box, shadow?: Uint8Array): Model {
  const s = b.g, n = s.n, N = new Int8Array(n * 4), X = new Uint8Array(n * 4), G = new Uint16Array(n * 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(s.N[i * 3 + k] * 127); X[i * 4] = s.K[i]; X[i * 4 + 1] = shadow && i * 2 < shadow.length ? shadow[i * 2] : 255; X[i * 4 + 2] = shadow && i * 2 < shadow.length ? shadow[i * 2 + 1] : 255; G[i * 2] = s.G[i]; }
  return { parts: b.parts, n, P: new Float32Array(s.P), N, X, G, U: new Float32Array(s.U), F: n > 65535 ? new Uint32Array(s.F) : new Uint16Array(s.F) };
}
