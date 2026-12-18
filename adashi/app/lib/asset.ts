// Resolves a photo path to something an <img>/texture can load.
// In the single-file build the photos are embedded and arrive at the end of the page;
// this waits for them and returns the embedded data. On a normal host it returns the path.

type W = { __assetsReady?: Promise<void>; __asset?: (u: string) => string };

export async function resolveAsset(url: string): Promise<string> {
  const w = window as unknown as W;
  if (w.__assetsReady) await w.__assetsReady;
  return w.__asset ? w.__asset(url) : url;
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
