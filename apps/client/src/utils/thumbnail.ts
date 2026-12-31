import { CANVAS, type WatchFaceDoc } from '@watchface/face';
import { renderFace } from '../render/faceRenderer';

/** The time watch adverts show: the hands frame the maker's name and cover nothing. */
const SHOWN_AT = new Date(2026, 8, 28, 10, 8, 32);

export function thumbnail(doc: WatchFaceDoc, size = 224) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  renderFace(c.getContext('2d')!, doc, SHOWN_AT, { scale: size / CANVAS, shadows: true });
  return c.toDataURL('image/png');
}
