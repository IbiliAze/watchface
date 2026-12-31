import type { WatchFaceDoc } from '@watchface/face';
import { renderFace } from './faceRenderer';

/** The share of the screen a watch lets an Always-On face light: https://developer.android.com/training/wearables/wff/ambient */
export const LIT_LIMIT = 15;
export const LIT_NEAR = 12;

const SIZE = 225;
/** Darker than this is as good as off. */
const DARK = 32;
/** Digits light different amounts, so the fullest of a few times counts. */
const TIMES = [new Date(2026, 8, 28, 10, 8), new Date(2026, 8, 30, 20, 48), new Date(2026, 8, 30, 8, 58)];

export interface Lit {
  /** Of the round screen, from 0 to 100. */
  percent: number;
  /** The layer that lights the most by itself. */
  most: { id: string; name: string } | null;
}

/** The share of a square picture's inner circle that is not dark, from 0 to 100. */
export function litShare(data: Uint8ClampedArray, size: number) {
  let inside = 0;
  let lit = 0;
  const r = size / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if ((x + 0.5 - r) ** 2 + (y + 0.5 - r) ** 2 > r * r) continue;
      inside++;
      const i = (y * size + x) * 4;
      if (Math.max(data[i], data[i + 1], data[i + 2]) > DARK) lit++;
    }
  return (lit / inside) * 100;
}

let canvas: HTMLCanvasElement | null = null;

/** Estimates how much of the screen a face lights in Always-On, at its fullest. Null where nothing can be drawn. */
export function litPixels(doc: WatchFaceDoc): Lit | null {
  canvas ??= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const share = (date: Date, onlyLayerId?: string) => {
    renderFace(ctx, doc, date, { ambient: true, shadows: false, onlyLayerId });
    return litShare(ctx.getImageData(0, 0, SIZE, SIZE).data, SIZE);
  };
  const shares = TIMES.map((t) => share(t));
  const percent = Math.max(...shares);
  const fullest = TIMES[shares.indexOf(percent)];
  let most: Lit['most'] = null;
  let top = 0;
  for (const l of doc.layers) {
    if (!l.visible || !l.ambientVisible) continue;
    const own = share(fullest, l.id);
    if (own > top) {
      top = own;
      most = { id: l.id, name: l.name };
    }
  }
  return { percent, most };
}
