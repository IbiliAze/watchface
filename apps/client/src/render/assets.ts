/** Tiny image cache so the synchronous renderer can draw user images once they decode. */
const cache = new Map<string, HTMLImageElement>();
const listeners = new Set<() => void>();

export function getImage(src: string): HTMLImageElement | null {
  if (!src || typeof Image === 'undefined') return null;
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => listeners.forEach((l) => l());
    img.src = src;
    cache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function onAssetLoaded(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
