/**
 * Live headlines for the news ticker and the banner plane: world and India top stories from public RSS feeds.
 * Cached at the edge for 10 minutes so the feeds are fetched rarely, however many couples are flying.
 */
export const dynamic = "force-dynamic";

const FEEDS = [
  { src: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { src: "BBC India", url: "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml" },
  { src: "Times of India", url: "https://timesofindia.indiatimes.com/rssfeedstopstories.cms" },
  { src: "The Hindu", url: "https://www.thehindu.com/news/national/feeder/default.rss" },
];

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();

type Item = { title: string; link: string; src: string; at: number };

async function feed(f: (typeof FEEDS)[number]): Promise<Item[]> {
  try {
    const r = await fetch(f.url, { headers: { "user-agent": "SkyForTwo/1.0 (+news ticker)" }, signal: AbortSignal.timeout(6000), next: { revalidate: 600 } });
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].slice(0, 12).flatMap((m) => {
      const it = m[0];
      const title = decode(it.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
      const link = decode(it.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
      const at = Date.parse(decode(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "")) || 0;
      if (!title || !/^https?:\/\//.test(link)) return [];
      return [{ title: title.slice(0, 160), link, src: f.src, at }];
    });
  } catch {
    return [];
  }
}

export async function GET() {
  const all = (await Promise.all(FEEDS.map(feed))).flat();
  const seen = new Set<string>();
  const items = all
    .sort((a, b) => b.at - a.at)
    .filter((i) => {
      const k = i.title.toLowerCase().slice(0, 60);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 30);
  return Response.json(
    { ok: true, items, at: Date.now() },
    { headers: { "Cache-Control": items.length ? "public, s-maxage=600, stale-while-revalidate=1800" : "public, s-maxage=60" } }
  );
}
