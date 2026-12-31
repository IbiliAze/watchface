import { CANVAS, CENTER, type Layer } from '@watchface/face';
import { isRound, layerSize, toLocal } from './bounds';

/** Moving, resizing and aligning layers on the face. All of it is arithmetic: the 3D screen only supplies the points. */

export type HandleId = 'nw' | 'ne' | 'se' | 'sw' | 'n' | 'e' | 's' | 'w';
export interface Point {
  x: number;
  y: number;
}
export interface Handle extends Point {
  id: HandleId;
}

/** The selection's outline stands this far off the layer. */
export const OUTLINE_GAP = 4;
/** Handles stay inside the round screen, where they can be seen and held. */
const HANDLE_RADIUS = 214;

const DIRECTION: Record<HandleId, [number, number]> = {
  nw: [-1, -1],
  ne: [1, -1],
  se: [1, 1],
  sw: [-1, 1],
  n: [0, -1],
  e: [1, 0],
  s: [0, 1],
  w: [-1, 0],
};
const CORNERS: HandleId[] = ['nw', 'ne', 'se', 'sw'];
const SIDES: HandleId[] = ['n', 'e', 's', 'w'];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** A layer's own point on the face. The way back is `toLocal`. */
export function fromLocal(layer: Layer, x: number, y: number): Point {
  const a = (layer.rotation * Math.PI) / 180;
  const sx = x * layer.scale;
  const sy = y * layer.scale;
  return { x: layer.x + sx * Math.cos(a) - sy * Math.sin(a), y: layer.y + sx * Math.sin(a) + sy * Math.cos(a) };
}

/** Slides a point towards its layer's centre until it is on the screen. */
function pullIn(p: Point, centre: Point): Point {
  const [px, py, cx, cy] = [p.x - CENTER, p.y - CENTER, centre.x - CENTER, centre.y - CENTER];
  if (Math.hypot(px, py) <= HANDLE_RADIUS || Math.hypot(cx, cy) >= HANDLE_RADIUS) return p;
  const [dx, dy] = [px - cx, py - cy];
  const a = dx * dx + dy * dy;
  const b = cx * dx + cy * dy;
  const t = (-b + Math.sqrt(b * b - a * (cx * cx + cy * cy - HANDLE_RADIUS ** 2))) / a;
  return { x: centre.x + dx * t, y: centre.y + dy * t };
}

/** Whether width and height change apart from each other. */
const hasSides = (l: Layer) => l.kind === 'shape' || l.kind === 'image' || (l.kind === 'data' && l.view === 'bar');

export function handles(layer: Layer): Handle[] {
  if (layer.kind === 'background' || layer.locked) return [];
  const { w, h } = layerSize(layer);
  const diagonal = isRound(layer) ? Math.SQRT1_2 : 1;
  return (hasSides(layer) ? [...CORNERS, ...SIDES] : CORNERS).map((id) => {
    const [dx, dy] = DIRECTION[id];
    const k = dx && dy ? diagonal : 1;
    return { id, ...pullIn(fromLocal(layer, dx * k * (w / 2 + OUTLINE_GAP), dy * k * (h / 2 + OUTLINE_GAP)), layer) };
  });
}

/** The handle within `reach` of a point. A small layer gives up some of that reach, so its middle can still be dragged. */
export function handleAt(layer: Layer, p: Point, reach: number): HandleId | null {
  const { w, h } = layerSize(layer);
  const limit = Math.min(reach, Math.max(7, Math.min(w, h) * layer.scale * 0.35));
  let best: HandleId | null = null;
  let nearest = limit;
  for (const handle of handles(layer)) {
    const d = Math.hypot(handle.x - p.x, handle.y - p.y);
    if (d <= nearest) {
      nearest = d;
      best = handle.id;
    }
  }
  return best;
}

/** What to change on `layer` when `handle` is dragged from one face point to another. Its centre stays put. */
export function resize(layer: Layer, handle: HandleId, from: Point, to: Point): Partial<Layer> {
  const a = toLocal(layer, from.x, from.y);
  const b = toLocal(layer, to.x, to.y);
  const [dx, dy] = DIRECTION[handle];
  const corner = !!dx && !!dy;
  const ratio = corner ? (a.x * b.x + a.y * b.y) / (a.x * a.x + a.y * a.y) : dx ? b.x / a.x : b.y / a.y;
  const f = Math.max(0.02, Number.isFinite(ratio) ? ratio : 1);
  const sized = (size: number, min: number, max: number) => clamp(Math.round(size * f), min, max);

  switch (layer.kind) {
    case 'background':
      return {};
    case 'digitalTime':
    case 'date':
    case 'text':
      return { size: sized(layer.size, 10, 200) };
    case 'complication':
      return { size: sized(layer.size, 48, 220) };
    case 'analogHands':
    case 'indices':
      return { scale: clamp(Math.round(layer.scale * f * 100) / 100, 0.1, 4) };
    case 'data':
      if (layer.view === 'text') return { size: sized(layer.size, 10, 200) };
      if (layer.view !== 'bar') return { width: sized(layer.width, 24, CANVAS) };
  }
  // Shapes, images and bars. A corner keeps the proportions, so the first side to reach its limit stops both.
  const { width, height } = layer;
  if (!corner) return dx ? { width: sized(width, 2, CANVAS) } : { height: sized(height, 2, CANVAS) };
  const fit = clamp(f, Math.max(2 / width, 2 / height), Math.min(CANVAS / width, CANVAS / height));
  return { width: Math.round(width * fit), height: Math.round(height * fit) };
}

/** Half the width and height a layer covers on the face, turned and scaled. */
export function extent(layer: Layer): Point {
  const { w, h } = layerSize(layer);
  const a = (layer.rotation * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  const [rx, ry] = [(w / 2) * layer.scale, (h / 2) * layer.scale];
  return isRound(layer) ? { x: Math.hypot(rx * c, ry * s), y: Math.hypot(rx * s, ry * c) } : { x: rx * c + ry * s, y: rx * s + ry * c };
}

/** Lines a dragged layer has caught, to draw across the face. */
export interface Guides {
  x: number | null;
  y: number | null;
}
export const NO_GUIDES: Guides = { x: null, y: null };

/** Hands and indices go round the whole face, so only their centre is worth lining up with. */
const centreOnly = (l: Layer) => l.kind === 'analogHands' || l.kind === 'indices';

/** Catches a moving layer's centre on the face's and other layers' centres, and its edges on their edges. */
export function snap(layer: Layer, to: Point, others: Layer[], reach = 6): Point & { guides: Guides } {
  const near = others.filter((l) => l.id !== layer.id && l.visible && l.kind !== 'background').map((l) => ({ l, e: extent(l) }));
  const own = extent(layer);
  const along = (axis: 'x' | 'y') => {
    const tries = [{ at: CENTER, line: CENTER }];
    for (const { l, e } of near) {
      tries.push({ at: l[axis], line: l[axis] });
      if (centreOnly(l) || centreOnly(layer)) continue;
      for (const line of [l[axis] - e[axis], l[axis] + e[axis]]) tries.push({ at: line + own[axis], line }, { at: line - own[axis], line });
    }
    let best: (typeof tries)[number] | null = null;
    for (const t of tries) {
      const d = Math.abs(t.at - to[axis]);
      if (d <= reach && (!best || d < Math.abs(best.at - to[axis]) - 0.01)) best = t;
    }
    return best;
  };
  const [x, y] = [along('x'), along('y')];
  return { x: x?.at ?? to.x, y: y?.at ?? to.y, guides: { x: x?.line ?? null, y: y?.line ?? null } };
}

export type Alignment = 'left' | 'centre' | 'right' | 'top' | 'middle' | 'bottom';

/** Room left between an aligned layer and the bezel. */
const EDGE_RADIUS = CENTER - 10;

/** Moves a layer to the middle of the face, or out to where its corners meet the round edge. */
export function align(layer: Layer, to: Alignment): Partial<Point> {
  if (to === 'centre') return { x: CENTER };
  if (to === 'middle') return { y: CENTER };
  const e = extent(layer);
  const sideways = to === 'left' || to === 'right';
  const across = sideways ? Math.abs(layer.y - CENTER) + e.y : Math.abs(layer.x - CENTER) + e.x;
  // A round layer touches the edge with its rim, not with the corners of its box.
  const room = isRound(layer)
    ? Math.sqrt(Math.max(0, (EDGE_RADIUS - (sideways ? e.x : e.y)) ** 2 - (sideways ? layer.y - CENTER : layer.x - CENTER) ** 2))
    : Math.sqrt(Math.max(0, EDGE_RADIUS ** 2 - across ** 2)) - (sideways ? e.x : e.y);
  const at = Math.round(CENTER + (to === 'left' || to === 'top' ? -1 : 1) * Math.max(0, room));
  return sideways ? { x: at } : { y: at };
}
