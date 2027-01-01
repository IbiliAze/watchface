import { CANVAS } from './types';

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

/** Where a live ring's value and caption sit, measured from its centre. The same proportions as a complication's. */
export function ringText({ width, caption }: { width: number; caption: string }) {
  const value = { size: width * 0.24, dy: caption ? width * 0.08 : 0 };
  return { value, caption: caption ? { size: width * 0.13, dy: -width * 0.16 } : null };
}

/** The same for a complication, whose title comes from the watch. */
export const complicationText = ({ size, showTitle }: { size: number; showTitle: boolean }) =>
  ringText({ width: size, caption: showTitle ? 'title' : '' });
