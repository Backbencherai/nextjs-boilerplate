// Resolves a photo path to something an <img>/texture can load.
// In the single-file build the photos are embedded and arrive at the end of the page, the ones
// the opening needs first; this waits for the one that is asked for. On a normal host it returns the path.

type W = { __assetFor?: (u: string) => Promise<string>; __asset?: (u: string) => string };

export async function resolveAsset(url: string): Promise<string> {
  const w = window as unknown as W;
  return w.__assetFor ? w.__assetFor(url) : url;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return resolveAsset(url).then(
    (src) =>
      new Promise((res, rej) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = src;
      })
  );
}

/** synchronous version for images that change while the page runs (lightbox, flipbook…) */
export function assetNow(url: string): string {
  const w = window as unknown as W;
  return w.__asset ? w.__asset(url) : url;
}
