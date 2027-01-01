import {
  ACCENT,
  CANVAS,
  CAPTION_ALPHA,
  COMPLICATION_RING_RATIO,
  NO_DATA,
  NO_DATA_RATIO,
  DEFAULT_SAMPLE,
  RADIAL_RADIUS,
  arrowHead,
  complicationPreview,
  complicationText,
  cssFont,
  dataProgress,
  dataText,
  formatDate,
  formatTime,
  handAngles,
  handColors,
  handCorner,
  handExtent,
  isHollow,
  linearEndpoints,
  moonShape,
  needleDisc,
  pommeRing,
  ringText,
  secondRate,
  strokeBox,
  weatherIcon,
  type AccentMode,
  type AnalogHandsLayer,
  type BackgroundLayer,
  type Color,
  type ComplicationLayer,
  type DataLayer,
  type HandStyle,
  type IndicesLayer,
  type Layer,
  type Sample,
  type ShapeLayer,
  type WatchFaceDoc,
  type WeatherIcon,
} from '@watchface/face';
import { getImage } from './assets';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface RenderOptions {
  ambient?: boolean;
  accent?: string;
  /** Draw only this layer (exploded view, export rasterization). */
  onlyLayerId?: string;
  /** Skip the black base (transparent output). */
  transparent?: boolean;
  accentMode?: AccentMode;
  /** Pixel ratio: canvas px per face px. */
  scale?: number;
  shadows?: boolean;
  /** Stands in for the watch's live values. */
  sample?: Sample;
}

interface DrawEnv {
  ambient: boolean;
  accent: string;
  accentMode: AccentMode;
  date: Date;
  shadows: boolean;
  sample: Sample;
}

const TRANSPARENT = 'rgba(0,0,0,0)';

export function resolveColor(c: Color, env: Pick<DrawEnv, 'accent' | 'accentMode'>): string {
  const isAccent = c === ACCENT;
  if (env.accentMode === 'only') return isAccent ? '#ffffff' : TRANSPARENT;
  if (env.accentMode === 'hide') return isAccent ? TRANSPARENT : c;
  return isAccent ? env.accent : c;
}

export function renderFace(ctx: Ctx, doc: WatchFaceDoc, date: Date, opts: RenderOptions = {}) {
  const scale = opts.scale ?? ctx.canvas.width / CANVAS;
  const env: DrawEnv = {
    ambient: opts.ambient ?? false,
    accent: opts.accent ?? doc.accents[0] ?? '#ffffff',
    accentMode: opts.accentMode ?? 'normal',
    date,
    shadows: opts.shadows ?? true,
    sample: opts.sample ?? DEFAULT_SAMPLE,
  };

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, CANVAS, CANVAS);
  if (!opts.transparent) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS, CANVAS);
  }

  for (const layer of doc.layers) {
    if (opts.onlyLayerId ? layer.id !== opts.onlyLayerId : !layer.visible) continue;
    if (opts.ambient && !layer.ambientVisible) continue;
    drawLayer(ctx, layer, env);
  }
  ctx.restore();
}

export function drawLayer(ctx: Ctx, layer: Layer, env: DrawEnv) {
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.scale(layer.scale, layer.scale);
  ctx.globalAlpha *= layer.opacity;
  switch (layer.kind) {
    case 'background':
      drawBackground(ctx, layer, env);
      break;
    case 'analogHands':
      drawHands(ctx, layer, env);
      break;
    case 'indices':
      drawIndices(ctx, layer, env);
      break;
    case 'digitalTime':
      drawText(
        ctx,
        formatTime(env.date, layer.hour24, layer.showSeconds),
        layer.font,
        layer.size,
        layer.weight,
        resolveColor(layer.color, env),
      );
      break;
    case 'date':
      drawText(ctx, formatDate(env.date, layer.format), layer.font, layer.size, layer.weight, resolveColor(layer.color, env));
      break;
    case 'text':
      drawText(ctx, layer.text, layer.font, layer.size, layer.weight, resolveColor(layer.color, env));
      break;
    case 'complication':
      drawComplication(ctx, layer, env);
      break;
    case 'data':
      drawData(ctx, layer, env);
      break;
    case 'shape':
      drawShape(ctx, layer, env);
      break;
    case 'image': {
      const img = getImage(layer.src);
      if (img && env.accentMode !== 'only') ctx.drawImage(img, -layer.width / 2, -layer.height / 2, layer.width, layer.height);
      break;
    }
  }
  ctx.restore();
}

/* ---------------------------------- background ---------------------------------- */

function drawBackground(ctx: Ctx, layer: BackgroundLayer, env: DrawEnv) {
  const h = CANVAS / 2;
  const f = layer.fill;
  if (f.type === 'image') {
    const img = getImage(f.src);
    if (img && env.accentMode !== 'only') {
      const s = Math.max(CANVAS / img.naturalWidth, CANVAS / img.naturalHeight);
      const w = img.naturalWidth * s;
      const hh = img.naturalHeight * s;
      ctx.drawImage(img, -w / 2, -hh / 2, w, hh);
    }
    return;
  }
  if (f.type === 'solid') {
    ctx.fillStyle = resolveColor(f.color, env);
  } else if (env.accentMode === 'only') {
    return;
  } else if (f.type === 'linear') {
    const { x0, y0, x1, y1 } = linearEndpoints(f.angle);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    f.stops.forEach((s) => g.addColorStop(s.offset, s.color));
    ctx.fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, RADIAL_RADIUS);
    f.stops.forEach((s) => g.addColorStop(s.offset, s.color));
    ctx.fillStyle = g;
  }
  ctx.fillRect(-h, -h, CANVAS, CANVAS);
}

/* ------------------------------------- hands ------------------------------------ */

/** Hand outline in local coords: pivot at 0,0, pointing up (negative y). */
export function handPath(ctx: Ctx, s: HandStyle) {
  const { length: L, width: w, tail: t } = s;
  const corner = handCorner(s);
  ctx.beginPath();
  switch (s.shape) {
    case 'baton':
      roundRect(ctx, -w / 2, -L, w, L + t, corner);
      break;
    case 'dauphine':
      polygon(ctx, mirrored([0, -L], [w / 2, -L * 0.12], [w * 0.18, t]), corner);
      break;
    case 'sword': {
      const tip = Math.min(L * 0.18, w * 1.8);
      polygon(ctx, mirrored([0, -L], [w / 2, -L + tip], [w * 0.32, t]), corner);
      break;
    }
    case 'needle': {
      const disc = needleDisc(s);
      roundRect(ctx, -w / 2, -L, w, L + t, w / 2);
      if (disc) ctx.arc(0, disc.y, disc.r, 0, Math.PI * 2);
      break;
    }
    case 'leaf': {
      const stem = Math.max(w * 0.12, 0.75);
      // A curve reaches half way to its control point: these touch the full width at the middle of the hand.
      const bulge = w - stem / 2;
      ctx.moveTo(0, -L);
      ctx.quadraticCurveTo(bulge, -L * 0.5, stem, 0);
      ctx.lineTo(stem, t);
      ctx.lineTo(-stem, t);
      ctx.lineTo(-stem, 0);
      ctx.quadraticCurveTo(-bulge, -L * 0.5, 0, -L);
      ctx.closePath();
      break;
    }
    case 'pencil':
      polygon(ctx, mirrored([0, -L], [w / 2, -L + Math.min(L * 0.15, w * 0.9)], [w / 2, t]), corner);
      break;
    case 'arrow': {
      const head = arrowHead(s);
      const neck = -L + head.length;
      polygon(ctx, mirrored([0, -L], [head.half, neck], [w * 0.25, neck], [w * 0.25, t]), corner);
      break;
    }
    case 'pomme': {
      const ring = pommeRing(s);
      const stem = Math.max(w * 0.2, 0.75);
      const line = ring.r * 0.4;
      polygon(ctx, mirrored([0, -L], [stem, ring.y - ring.r + line / 2]), 0);
      ctx.moveTo(ring.r, ring.y);
      ctx.arc(0, ring.y, ring.r, 0, Math.PI * 2);
      // The other way round, which makes it a hole.
      ctx.moveTo(ring.r - line, ring.y);
      ctx.arc(0, ring.y, ring.r - line, 0, Math.PI * 2, true);
      polygon(ctx, mirrored([stem, ring.y + ring.r - line / 2], [stem, t]), 0);
      break;
    }
    case 'skeleton': {
      roundRect(ctx, -w / 2, -L, w, L + t, corner);
      const line = Math.max(1.5, w * 0.2);
      const half = w / 2 - line;
      if (half > 0.5) polygon(ctx, mirrored([half, -L + line], [half, -L * 0.25]).reverse(), Math.max(0, corner - line));
      break;
    }
  }
}

type Corner = readonly [x: number, y: number];

/** A hand's outline, clockwise, from its right half listed from the tip down. A point on the axis is not repeated. */
const mirrored = (...right: Corner[]): Corner[] => [
  ...right,
  ...right
    .filter(([x]) => x !== 0)
    .map(([x, y]) => [-x, y] as const)
    .reverse(),
];

/**
 * A closed outline with rounded corners. A sharp tip is only blunted: to fit the whole radius into one, the curve would
 * have to start far down the hand, and the hand would end up much shorter than its length.
 */
function polygon(ctx: Ctx, points: Corner[], radius: number) {
  const at = (i: number) => points[(i + points.length) % points.length];
  if (radius <= 0) {
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    return;
  }
  const [[ax, ay], [bx, by]] = [at(-1), at(0)];
  ctx.moveTo((ax + bx) / 2, (ay + by) / 2);
  points.forEach(([x, y], i) => {
    const [px, py] = at(i - 1);
    const [nx, ny] = at(i + 1);
    const before = Math.hypot(px - x, py - y);
    const after = Math.hypot(nx - x, ny - y);
    const cos = ((px - x) * (nx - x) + (py - y) * (ny - y)) / (before * after);
    const slope = Math.tan(Math.acos(Math.min(1, Math.max(-1, cos))) / 2);
    const reach = Math.min(radius / slope, radius * 3, before / 2, after / 2);
    ctx.arcTo(x, y, nx, ny, reach * slope);
  });
  ctx.closePath();
}

export function drawHand(ctx: Ctx, s: HandStyle, angleDeg: number, env: Pick<DrawEnv, 'accent' | 'accentMode' | 'shadows'>) {
  const [front, tail] = handColors(s);
  ctx.save();
  ctx.rotate((angleDeg * Math.PI) / 180);
  if (front === tail) fillHand(ctx, s, front, env);
  else {
    const { half, below } = handExtent(s);
    const room = 20; // for the shadow
    const width = (half + room) * 2;
    // The tail goes a pixel under the front, so no gap shows between them when the hand is turned.
    for (const [color, y, height] of [
      [tail, -1, below + room + 1],
      [front, -s.length - room, s.length + room],
    ] as const) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-width / 2, y, width, height);
      ctx.clip();
      fillHand(ctx, s, color, env);
      ctx.restore();
    }
  }
  ctx.restore();
}

function fillHand(ctx: Ctx, s: HandStyle, color: Color, env: Pick<DrawEnv, 'accent' | 'accentMode' | 'shadows'>) {
  const plain = color !== ACCENT;
  if (env.accentMode === 'only' ? plain : env.accentMode === 'hide' && !plain) return;
  ctx.save();
  if (env.shadows && plain) {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 8;
  }
  handPath(ctx, s);
  ctx.fillStyle = resolveColor(color, env);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // Bevel: darken one half for a faceted, lit-from-the-left look.
  if ((s.shape === 'dauphine' || s.shape === 'sword') && env.accentMode !== 'only') {
    handPath(ctx, s);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, -s.length, s.width, s.length + s.tail + 1);
  }
  ctx.restore();
}

function drawHands(ctx: Ctx, layer: AnalogHandsLayer, env: DrawEnv) {
  const a = handAngles(env.date, secondRate(layer));
  drawHand(ctx, layer.hour, a.hour, env);
  drawHand(ctx, layer.minute, a.minute, env);
  // Second hands are hidden in ambient (exported as an AMBIENT alpha variant).
  if (layer.second.enabled && !env.ambient) drawHand(ctx, layer.second, a.second, env);
  drawCap(ctx, layer, env);
}

export function drawCap(ctx: Ctx, layer: AnalogHandsLayer, env: Pick<DrawEnv, 'accent' | 'accentMode'>) {
  if (layer.capSize <= 0) return;
  ctx.beginPath();
  ctx.arc(0, 0, layer.capSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = resolveColor(layer.capColor, env);
  ctx.fill();
}

/* ------------------------------------ indices ----------------------------------- */

const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

function drawIndices(ctx: Ctx, l: IndicesLayer, env: DrawEnv) {
  const major = resolveColor(l.color, env);
  const minor = resolveColor(l.minorColor, env);
  const r = l.radius;
  const isMain = (hour: number) => l.hours.includes(hour || 12);

  if (l.style === 'numerals' || l.style === 'roman') {
    if (l.showMinor) {
      ctx.fillStyle = minor;
      for (let i = 0; i < 60; i++) tick(ctx, i * 6, r + l.length * 0.55, r + l.length * 0.55 - 8, 2, l.roundness);
    }
    ctx.fillStyle = major;
    ctx.font = cssFont(l.font, l.length, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const middle = r - l.length * 0.1;
    for (let i = 0; i < 12; i++) {
      if (isMain(i)) {
        const label = l.style === 'roman' ? ROMAN[i] : String(i === 0 ? 12 : i);
        const a = (i * 30 * Math.PI) / 180;
        ctx.fillText(label, Math.sin(a) * middle, -Math.cos(a) * middle + l.length * 0.04);
      } else if (l.otherLength > 0) {
        tick(ctx, i * 30, middle + l.otherLength / 2, middle - l.otherLength / 2, l.width, l.roundness);
      }
    }
    return;
  }

  for (let i = 0; i < 60; i++) {
    const length = i % 5 ? 0 : isMain(i / 5) ? l.length : l.otherLength;
    // An hour without a mark of its own is a minute like any other.
    const isMajor = length > 0;
    if (!isMajor && !l.showMinor) continue;
    ctx.fillStyle = isMajor ? major : minor;
    if (l.style === 'dots') {
      const size = isMajor ? length : Math.max(2, l.length * 0.35);
      const a = (i * 6 * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(Math.sin(a) * (r - size / 2), -Math.cos(a) * (r - size / 2), size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const width = isMajor ? l.width : Math.max(1.5, l.width * 0.4);
      tick(ctx, i * 6, r - width / 2, r - (isMajor ? length : l.length * 0.4), width, l.roundness);
    }
  }
}

/** A mark along a radius, from `r0` to `r1`, with half its width added at each end, for the rounding. */
function tick(ctx: Ctx, angDeg: number, r0: number, r1: number, width: number, roundness: number) {
  const outer = Math.max(r0, r1) + width / 2;
  const inner = Math.min(r0, r1) - width / 2;
  ctx.save();
  ctx.rotate((angDeg * Math.PI) / 180);
  ctx.beginPath();
  roundRect(ctx, -width / 2, -outer, width, outer - inner, (width / 2) * roundness);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------- text ------------------------------------- */

function drawText(ctx: Ctx, text: string, font: IndicesLayer['font'], size: number, weight: number, color: string) {
  ctx.font = cssFont(font, size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
}

/* --------------------------------- complication --------------------------------- */

function drawComplication(ctx: Ctx, l: ComplicationLayer, env: DrawEnv) {
  const p = complicationPreview(l.provider, env.date, env.sample);
  const r = l.size / 2;
  const text = resolveColor(l.textColor, env);
  if (l.style === 'ring') {
    const thick = Math.max(3, l.size * COMPLICATION_RING_RATIO);
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.strokeStyle = env.accentMode === 'only' ? TRANSPARENT : l.trackColor;
    ctx.beginPath();
    ctx.arc(0, 0, r - thick / 2, 0, Math.PI * 2);
    ctx.stroke();
    if (p.progress > 0) {
      ctx.strokeStyle = resolveColor(l.ringColor, env);
      ctx.beginPath();
      ctx.arc(0, 0, r - thick / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.progress);
      ctx.stroke();
    }
  }
  ctx.fillStyle = text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const at = complicationText(l);
  if (at.caption) {
    ctx.font = cssFont(l.font, at.caption.size, 600);
    ctx.globalAlpha *= CAPTION_ALPHA;
    ctx.fillText(p.title, 0, at.caption.dy);
    ctx.globalAlpha /= CAPTION_ALPHA;
  }
  ctx.font = cssFont(l.font, at.value.size, 600);
  ctx.fillText(p.text, 0, at.value.dy);
}

/* ----------------------------------- live data ---------------------------------- */

function drawData(ctx: Ctx, l: DataLayer, env: DrawEnv) {
  const color = resolveColor(l.color, env);
  const track = env.accentMode === 'only' ? TRANSPARENT : l.trackColor;
  const text = dataText(l.source, env.sample, env.date);
  const part = dataProgress(l.source, env.sample);
  const r = l.width / 2;
  switch (l.view) {
    case 'text':
      drawText(ctx, text, l.font, l.size, l.weight, color);
      break;
    case 'bar':
      for (const [width, fill] of [
        [l.width, track],
        [l.width * part, color],
      ] as const) {
        ctx.beginPath();
        roundRect(ctx, -r, -l.height / 2, width, l.height, l.height / 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      break;
    case 'ring': {
      ctx.lineWidth = l.thickness;
      ctx.lineCap = 'round';
      for (const [turn, stroke] of [
        [1, track],
        [part, color],
      ] as const) {
        if (turn <= 0) continue;
        ctx.beginPath();
        ctx.arc(0, 0, r - l.thickness / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * turn);
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      if (!l.showValue) break;
      const at = ringText(l);
      const ink = resolveColor(l.textColor, env);
      const line = (words: string, { dy, size }: { dy: number; size: number }, alpha: number) => {
        ctx.save();
        ctx.translate(0, dy);
        ctx.globalAlpha *= alpha;
        drawText(ctx, words, l.font, size, l.weight, ink);
        ctx.restore();
      };
      if (at.caption) line(l.caption, at.caption, CAPTION_ALPHA);
      line(text, at.value, 1);
      break;
    }
    case 'picture':
      if (l.source === 'weather') {
        const icon = weatherIcon(env.sample.weather, env.date);
        if (icon) drawWeather(ctx, icon, l.width, color);
        else drawText(ctx, NO_DATA, l.font, l.width * NO_DATA_RATIO, l.weight, color);
        break;
      }
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = track;
      ctx.fill();
      drawMoonLight(ctx, env.sample.moon, r, color);
      break;
  }
}

/** The lit part of the moon alone, centred on 0,0. */
export function drawMoonLight(ctx: Ctx, phase: number, r: number, color: string) {
  const moon = moonShape(phase, r);
  if (!moon) return;
  ctx.save();
  if (moon.side === 'left') ctx.scale(-1, 1);
  ctx.beginPath();
  if (moon.side === 'full') ctx.arc(0, 0, r, 0, Math.PI * 2);
  else {
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(0, 0, Math.abs(moon.rx), r, 0, Math.PI / 2, -Math.PI / 2, moon.rx >= 0);
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** An outline of a cloud in a box from -1 to 1. */
function cloudPath(ctx: Ctx) {
  ctx.beginPath();
  ctx.arc(-0.46, 0.2, 0.32, Math.PI * 0.5, Math.PI * 1.42);
  ctx.arc(-0.02, -0.08, 0.42, Math.PI * 1.08, Math.PI * 1.86);
  ctx.arc(0.5, 0.22, 0.3, Math.PI * 1.45, Math.PI * 0.5);
  ctx.closePath();
}

/** A picture of the weather, `size` wide and centred on 0,0. All of it is in one colour, so the watch can tint it. */
export function drawWeather(ctx: Ctx, icon: WeatherIcon, size: number, color: string) {
  const line = (...points: [number, number][]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  const dot = (x: number, y: number, r = 0.08) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const sun = (x: number, y: number, r: number, rays = [0, 1, 2, 3, 4, 5, 6, 7]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    for (const i of rays) {
      const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
      line([x + c * r * 1.55, y + s * r * 1.55], [x + c * r * 1.95, y + s * r * 1.95]);
    }
  };
  const moon = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 0.06, Math.PI * 1.44);
    ctx.arc(x + r * 0.5, y - r * 0.42, r * 0.78, Math.PI * 1.16, Math.PI * 0.34, true);
    ctx.closePath();
    ctx.stroke();
  };
  /** A cloud, and behind it whatever `back` draws, hidden where the cloud is. */
  const cloud = (y: number, scale: number, back?: () => void) => {
    const place = () => {
      ctx.translate(0, y);
      ctx.scale(scale, scale);
    };
    if (back) {
      ctx.save();
      ctx.save();
      place();
      ctx.scale(1.2, 1.25);
      cloudPath(ctx);
      ctx.restore();
      ctx.rect(-2, -2, 4, 4);
      ctx.clip('evenodd');
      back();
      ctx.restore();
    }
    ctx.save();
    place();
    cloudPath(ctx);
    ctx.restore();
    ctx.stroke();
  };
  /** One, two or three things falling from the cloud, spread about its middle. */
  const falling = (n: number, draw: (x: number, i: number) => void) => {
    cloud(-0.22, 0.92);
    for (let i = 0; i < n; i++) draw((i - (n - 1) / 2) * 0.42, i);
  };
  const drop = (x: number) => line([x + 0.06, 0.42], [x - 0.08, 0.76]);

  ctx.save();
  ctx.scale(size / 2, size / 2);
  ctx.lineWidth = 0.11;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = color;
  switch (icon) {
    case 'sun':
      sun(0, 0, 0.42);
      break;
    case 'moon':
      moon(-0.04, 0.04, 0.72);
      break;
    case 'sunCloud':
      cloud(0.2, 0.88, () => sun(0.34, -0.3, 0.3, [0, 1, 5, 6, 7]));
      break;
    case 'moonCloud':
      cloud(0.2, 0.88, () => moon(0.4, -0.38, 0.42));
      break;
    case 'cloud':
      cloud(0, 1);
      break;
    case 'fog':
      line([-0.55, -0.42], [0.55, -0.42]);
      line([-0.8, -0.14], [0.5, -0.14]);
      line([-0.5, 0.14], [0.8, 0.14]);
      line([-0.55, 0.42], [0.45, 0.42]);
      break;
    case 'rain1':
    case 'rain2':
    case 'rain3':
      falling(Number(icon.at(-1)), drop);
      break;
    case 'snow1':
    case 'snow2':
    case 'snow3':
      falling(Number(icon.at(-1)), (x, i) => dot(x, i % 2 ? 0.72 : 0.52, 0.1));
      break;
    case 'sleet':
      falling(2, (x, i) => (i ? dot(x, 0.6, 0.1) : drop(x)));
      break;
    case 'thunder':
      falling(1, () => line([0.1, 0.44], [-0.1, 0.65], [0.1, 0.65], [-0.06, 0.88]));
      break;
    case 'wind':
      for (const [y, to, r] of [
        [-0.2, -0.06, 0.2],
        [0.08, 0.5, 0.24],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(-0.8, y);
        ctx.lineTo(to, y);
        ctx.arc(to, y - r, r, Math.PI * 0.5, -Math.PI * 0.7, true);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-0.55, 0.34);
      ctx.lineTo(0.14, 0.34);
      ctx.arc(0.14, 0.54, 0.2, -Math.PI * 0.5, Math.PI * 0.8);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

/* ------------------------------------- shape ------------------------------------ */

function drawShape(ctx: Ctx, l: ShapeLayer, env: DrawEnv) {
  const color = resolveColor(l.color, env);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const line = strokeBox(l);
  ctx.lineWidth = line.thickness;
  ctx.lineCap = 'round';
  const rx = l.width / 2;
  const ry = l.height / 2;
  ctx.beginPath();
  switch (l.shape) {
    case 'circle':
    case 'ring':
      if (isHollow(l)) {
        ctx.ellipse(0, 0, line.width / 2, line.height / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'arc': {
      // 0° = 12 o'clock, clockwise (matches WFF).
      const s = ((l.startAngle - 90) * Math.PI) / 180;
      const e = ((l.startAngle + l.sweepAngle - 90) * Math.PI) / 180;
      ctx.ellipse(0, 0, line.width / 2, line.height / 2, 0, s, e);
      ctx.stroke();
      break;
    }
    case 'rect':
      if (isHollow(l)) {
        roundRect(ctx, -rx + line.inset, -ry + line.inset, line.width, line.height, line.radius);
        ctx.stroke();
      } else {
        roundRect(ctx, -rx, -ry, l.width, l.height, l.cornerRadius);
        ctx.fill();
      }
      break;
  }
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
