import data from "./guides.json";

export type Guide = {
  path: string; title: string; description: string; name: string; h1: string; lead: string;
  facts: string[][]; cost: string[][]; steps: string[][]; faq: string[][];
};
/** Construction guides, keyed by sport slug (plus "societies" and "play"). */
export const guides: Record<string, Guide | undefined> = data;

/** Guide pages keep the addresses they have always had, so existing links and rankings carry over. */
export const pathOf = (slug: string) => `/${guides[slug]?.path ?? `${slug}-construction`}/`;
