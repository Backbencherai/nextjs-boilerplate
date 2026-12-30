/** A rendered picture of a court. Three sizes are made in advance, so it needs no image server. */
export function Shot({ slug, alt = "", sizes = "100vw", eager, className }: { slug: string; alt?: string; sizes?: string; eager?: boolean; className?: string }) {
  const at = (w: number) => `/img/courts/${slug}-${w}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={at(960)} srcSet={`${at(480)} 480w, ${at(960)} 960w, ${at(1440)} 1440w`} sizes={sizes} width={1440} height={960} alt={alt}
      loading={eager ? "eager" : "lazy"} decoding="async" {...(eager ? { fetchPriority: "high" as const } : {})} />
  );
}
