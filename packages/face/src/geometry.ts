import { CANVAS, type Color, type HandShape, type HandStyle, type ShapeLayer } from './types';

/**
 * Geometry the canvas renderer and the Watch Face Format serializer both draw from, so the preview and the export
 * agree.
 */

/** Endpoints for a CSS-style angle (0 = to top, 90 = to right) over the face's box, centred at 0,0. */
export function linearEndpoints(angleDeg: number) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (CANVAS / 2) * (Math.abs(dx) + Math.abs(dy));
  return { x0: -dx * half, y0: -dy * half, x1: dx * half, y1: dy * half };
}

export const RADIAL_RADIUS = CANVAS / 2;

/** A complication ring's thickness as a share of its diameter. */
export const COMPLICATION_RING_RATIO = 0.08;

export const CAPTION_ALPHA = 0.7;

/** The size of the words that stand in for a missing picture, as a share of its width. */
export const NO_DATA_RATIO = 0.4;

/** Where a live ring's value and caption sit, measured from its centre. The same proportions as a complication's. */
export function ringText({ width, caption }: { width: number; caption: string }) {
  const value = { size: width * 0.24, dy: caption ? width * 0.08 : 0 };
  return { value, caption: caption ? { size: width * 0.13, dy: -width * 0.16 } : null };
}

/** The same for a complication, whose title comes from the watch. */
export const complicationText = ({ size, showTitle }: { size: number; showTitle: boolean }) =>
  ringText({ width: size, caption: showTitle ? 'title' : '' });

/** Whether a shape is a line around nothing. */
export const isHollow = (l: Pick<ShapeLayer, 'shape' | 'outline'>) => l.shape === 'ring' || l.shape === 'arc' || l.outline;

/**
 * The middle of a hollow shape's line, which lies wholly inside the shape's box: how far in it starts, its size and its
 * corners. A line too thick for its shape is made thinner, since the middle of it would have a size below zero.
 */
export function strokeBox(l: Pick<ShapeLayer, 'width' | 'height' | 'strokeWidth' | 'cornerRadius'>) {
  const thickness = Math.min(l.strokeWidth, Math.max(1, Math.min(l.width, l.height) - 1));
  return {
    thickness,
    inset: thickness / 2,
    width: l.width - thickness,
    height: l.height - thickness,
    radius: Math.max(0, l.cornerRadius - thickness / 2),
  };
}

/** The shapes whose corners can be rounded. The others are made of curves. */
export const HAS_CORNERS: ReadonlySet<HandShape> = new Set<HandShape>(['baton', 'dauphine', 'sword', 'pencil', 'arrow', 'skeleton']);

/** A hand's corner radius: the person's own, else the shape's, and never more than half the hand's width. */
export const handCorner = (s: Pick<HandStyle, 'shape' | 'corner' | 'width'>) =>
  Math.min(s.corner ?? (s.shape === 'baton' ? 6 : 0), s.width / 2);

/** The colours in front of the pivot and behind it. */
export const handColors = (s: HandStyle): [front: Color, tail: Color] => [s.color, (s.tail > 0 && s.tailColor) || s.color];

/** The disc near the end of a needle's tail, or null when the tail is too short for one. */
export const needleDisc = (s: Pick<HandStyle, 'width' | 'tail'>) =>
  s.tail > 8 ? { y: s.tail * 0.75, r: Math.max(s.width * 1.8, 4) } : null;

/** The head of an arrow hand: half its width, and its length. */
export const arrowHead = (s: Pick<HandStyle, 'width' | 'length'>) => ({
  half: s.width * 0.9,
  length: Math.min(s.length * 0.25, s.width * 1.6),
});

/** The open circle near the tip of a pomme hand. */
export const pommeRing = (s: Pick<HandStyle, 'width' | 'length'>) => ({
  y: -s.length * 0.72,
  r: Math.min(Math.max(s.width * 0.9, 3), s.length * 0.2),
});

/** How far a hand reaches to each side of its pivot and behind it. In front it reaches its length. */
export function handExtent(s: HandStyle) {
  const disc = s.shape === 'needle' ? needleDisc(s) : null;
  const wide = disc ? disc.r : s.shape === 'arrow' ? arrowHead(s).half : s.shape === 'pomme' ? pommeRing(s).r : 0;
  return { half: Math.max(s.width / 2, wide), below: Math.max(s.tail, disc ? disc.y + disc.r : 0) };
}
