import { CANVAS, type Layer } from '@watchface/face';
import { isRound, layerSize } from './bounds';
import { handles, OUTLINE_GAP, type Guides } from './edit';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const LINE = 'rgba(150,180,255,0.95)';
const EDGE = 'rgb(70,105,220)';

/** The dashed outline of a selected or hovered layer, with the handles that resize it. */
export function drawSelection(ctx: Ctx, layer: Layer, scale: number, hover = false) {
  const { w, h } = layerSize(layer);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.scale(layer.scale, layer.scale);
  ctx.lineWidth = 2 / layer.scale;
  ctx.strokeStyle = hover ? 'rgba(255,255,255,0.5)' : LINE;
  ctx.setLineDash((hover ? [4, 4] : [8, 6]).map((n) => n / layer.scale));
  ctx.beginPath();
  if (isRound(layer)) ctx.ellipse(0, 0, w / 2 + OUTLINE_GAP, h / 2 + OUTLINE_GAP, 0, 0, Math.PI * 2);
  else ctx.rect(-w / 2 - OUTLINE_GAP, -h / 2 - OUTLINE_GAP, w + OUTLINE_GAP * 2, h + OUTLINE_GAP * 2);
  ctx.stroke();
  ctx.restore();
  if (!hover) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1.5;
    for (const p of handles(layer)) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The lines a dragged layer has lined up with. */
export function drawGuides(ctx: Ctx, guides: Guides, scale: number) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (guides.x != null) {
    ctx.moveTo(guides.x, 0);
    ctx.lineTo(guides.x, CANVAS);
  }
  if (guides.y != null) {
    ctx.moveTo(0, guides.y);
    ctx.lineTo(CANVAS, guides.y);
  }
  ctx.stroke();
  ctx.restore();
}
