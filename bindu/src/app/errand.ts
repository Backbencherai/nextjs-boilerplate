/* A link can bring something along. */
export type Errand = { /** what the first page says */ line: string; /** the short way there, without the film */ to?: string; /** nobody has to press anything */ now?: boolean; torn?: boolean; run?: () => void };
export async function errand(): Promise<Errand | null> { return null; }
