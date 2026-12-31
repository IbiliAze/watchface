import { CANVAS, cssFont, formatDate, formatTime, WIDEST, type Layer, type WatchFaceDoc } from '@watchface/face';

let measureCtx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
function mctx() {
  if (!measureCtx) {
    measureCtx =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(8, 8).getContext('2d')
        : document.createElement('canvas').getContext('2d');
  }
  return measureCtx!;
}

export function measureText(text: string, font: Parameters<typeof cssFont>[0], size: number, weight: number) {
  const c = mctx();
  c.font = cssFont(font, size, weight);
  return c.measureText(text).width;
}

/** Layer extent in its local (unrotated, unscaled) space, centred on the anchor. */
export function layerSize(layer: Layer, date = new Date(2026, 10, 9, 10, 8, 30)): { w: number; h: number } {
  switch (layer.kind) {
    case 'background':
      return { w: CANVAS, h: CANVAS };
    case 'analogHands': {
      const r = Math.max(layer.hour.length, layer.minute.length, layer.second.enabled ? layer.second.length : 0);
      return { w: r * 2, h: r * 2 };
    }
    case 'indices':
      return { w: layer.radius * 2, h: layer.radius * 2 };
    case 'digitalTime': {
      // Measure a wide sample so the box doesn't jitter as digits change.
      const sample = formatTime(new Date(2026, 0, 1, 20, 48, 48), true, layer.showSeconds);
      return { w: measureText(sample, layer.font, layer.size, layer.weight) + 8, h: layer.size * 1.1 };
    }
    case 'date':
      return { w: measureText(formatDate(date, layer.format), layer.font, layer.size, layer.weight) + 8, h: layer.size * 1.3 };
    case 'text':
      return { w: measureText(layer.text, layer.font, layer.size, layer.weight) + 8, h: layer.size * 1.3 };
    case 'complication':
      return { w: layer.size, h: layer.size };
    case 'data':
      if (layer.view === 'text')
        return { w: measureText(WIDEST[layer.source], layer.font, layer.size, layer.weight) + 8, h: layer.size * 1.3 };
      return { w: layer.width, h: layer.view === 'bar' ? layer.height : layer.width };
    case 'shape':
    case 'image':
      return { w: layer.width, h: layer.height };
  }
}

/** Converts a face point into the layer's local space. */
export function toLocal(layer: Layer, px: number, py: number) {
  const a = (-layer.rotation * Math.PI) / 180;
  const dx = px - layer.x;
  const dy = py - layer.y;
  return {
    x: (dx * Math.cos(a) - dy * Math.sin(a)) / layer.scale,
    y: (dx * Math.sin(a) + dy * Math.cos(a)) / layer.scale,
  };
}

const ROUND_KINDS = new Set<Layer['kind']>(['analogHands', 'indices', 'complication']);

export const isRound = (l: Layer) =>
  ROUND_KINDS.has(l.kind) ||
  (l.kind === 'shape' && l.shape !== 'rect') ||
  (l.kind === 'data' && (l.view === 'ring' || l.view === 'picture'));

export function hitLayer(layer: Layer, px: number, py: number): boolean {
  const { w, h } = layerSize(layer);
  const p = toLocal(layer, px, py);
  if (isRound(layer)) {
    const rx = w / 2;
    const ry = h / 2;
    return (p.x * p.x) / (rx * rx) + (p.y * p.y) / (ry * ry) <= 1;
  }
  return Math.abs(p.x) <= w / 2 && Math.abs(p.y) <= h / 2;
}

/**
 * Picks the most specific layer under a point: the smallest visible, unlocked
 * layer whose bounds contain it. Full-face layers only win when nothing smaller does.
 */
export function pickLayer(doc: WatchFaceDoc, px: number, py: number): Layer | null {
  let best: Layer | null = null;
  let bestArea = Infinity;
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const l = doc.layers[i];
    if (!l.visible || l.locked) continue;
    if (!hitLayer(l, px, py)) continue;
    const { w, h } = layerSize(l);
    const area = w * h * l.scale * l.scale;
    if (area < bestArea - 1) {
      best = l;
      bestArea = area;
    }
  }
  return best;
}
