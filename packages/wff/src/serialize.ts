/**
 * Watch Face Format serializer: WatchFaceDoc -> res/raw/watchface.xml, in version 1, or 2 when a layer needs it.
 *
 * Pure (no DOM): text measurement is injected and raster work is returned as
 * jobs, so this module is unit-testable and the browser-side exporter renders
 * the PNGs with the same renderer the live preview uses.
 *
 * Accent colours: elements bound to the accent are drawn white and tinted on
 * the watch with tintColor="[CONFIGURATION.themeColor]" so the wearer's colour
 * choice applies. Rasterized layers are split into a plain image and a white
 * accent-only image for the same reason.
 */
import {
  ACCENT,
  CANVAS,
  CENTER,
  CAPTION_ALPHA,
  COMPLICATION_RING_RATIO,
  NO_DATA,
  NO_DATA_RATIO,
  RADIAL_RADIUS,
  complicationText,
  WEATHER_ICONS,
  WEATHER_PICTURES,
  WIDEST,
  formatTime,
  formatVersion,
  handColors,
  handExtent,
  isHollow,
  linearEndpoints,
  ringText,
  strokeBox,
  type AccentMode,
  type AnalogHandsLayer,
  type Color,
  type ComplicationLayer,
  type ComplicationProvider,
  type DataLayer,
  type DataSource,
  type DateFormat,
  type FontId,
  type HandStyle,
  type Layer,
  type WatchFaceDoc,
  type WeatherIcon,
} from '@watchface/face';

export const THEME_ID = 'themeColor';
const TINT = `[CONFIGURATION.${THEME_ID}]`;

export type Measure = (text: string, font: FontId, size: number, weight: number) => number;

export type RasterJob =
  | { type: 'layer'; name: string; layerId: string; width: number; height: number; accentMode: AccentMode }
  | {
      type: 'hand';
      name: string;
      layerId: string;
      hand: 'hour' | 'minute' | 'second';
      width: number;
      height: number;
      pivotFromTop: number;
      accentMode: AccentMode;
    }
  /** The lit part of the moon at one phase, in white when the wearer's colour tints it. */
  | { type: 'moon'; name: string; layerId: string; phase: number; width: number; height: number; accentMode: AccentMode }
  | { type: 'weather'; name: string; layerId: string; icon: WeatherIcon; width: number; height: number; accentMode: AccentMode }
  | { type: 'image'; name: string; layerId: string; width: number; height: number }
  | { type: 'preview'; name: 'preview'; width: number; height: number };

type TextBlock = (o: {
  x: number;
  y: number;
  w: number;
  h: number;
  font: FontId;
  size: number;
  weight: number;
  color: Color;
  alpha?: number;
  content: string;
  indent: string;
}) => string;
type TextBox = (
  text: string,
  font: FontId,
  size: number,
  weight: number,
  cx: number,
  cy: number,
) => { x: number; y: number; w: number; h: number };

export interface WffBuild {
  /** Of Watch Face Format. */
  version: 1 | 2;
  xml: string;
  strings: Record<string, string>;
  jobs: RasterJob[];
  fonts: FontId[];
  warnings: string[];
  complicationCount: number;
}

/* ---------------------------------------------------------------- helpers */

export const num = (n: number) => String(Math.round(n * 100) / 100);

export function escapeXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** CSS #rrggbb[aa] -> WFF #AARRGGBB. */
export function argb(hex: string): string {
  const h = hex.replace('#', '');
  const rgb = h.slice(0, 6).toUpperCase();
  const a = (h.length === 8 ? h.slice(6, 8) : 'ff').toUpperCase();
  return `#${a}${rgb}`;
}

/** Fill/stroke colour plus an optional container tint for accent bindings. */
function paint(c: Color, alphaMul = 1): { color: string; tint?: string } {
  if (c === ACCENT) {
    const a = Math.round(alphaMul * 255)
      .toString(16)
      .padStart(2, '0');
    return { color: argb(`#ffffff${a}`), tint: TINT };
  }
  if (alphaMul >= 1) return { color: argb(c) };
  const base = c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1;
  const a = Math.round(base * alphaMul * 255)
    .toString(16)
    .padStart(2, '0');
  return { color: argb(`${c.slice(0, 7)}${a}`) };
}

/** Part/Group/Slot boxes are integer dimensions in WFF (shapes inside them may be fractional). */
const box = (x: number, y: number, width: number, height: number) => ({
  x: Math.round(x),
  y: Math.round(y),
  width: Math.max(1, Math.round(width)),
  height: Math.max(1, Math.round(height)),
});

const tintAttr = (tint?: string) => (tint ? ` tintColor="${tint}"` : '');

const attrs = (o: Record<string, string | number | undefined>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${typeof v === 'number' ? num(v) : escapeXml(v!)}"`)
    .join('');

const WEIGHTS: Record<number, string> = {
  100: 'THIN',
  200: 'EXTRA_LIGHT',
  300: 'LIGHT',
  400: 'NORMAL',
  500: 'MEDIUM',
  600: 'SEMI_BOLD',
  700: 'BOLD',
  800: 'EXTRA_BOLD',
  900: 'BLACK',
};
export const weightName = (w: number) => WEIGHTS[Math.round(w / 100) * 100] ?? 'NORMAL';

const AMBIENT_HIDE = '<Variant mode="AMBIENT" target="alpha" value="0"/>';

/* ---------------------------------------------------------- hand geometry */

export const HAND_PAD = 10;

/** PNG box for a hand drawn pointing up, with the pivot at (width/2, pivotFromTop). */
export function handBox(s: HandStyle) {
  const { half, below } = handExtent(s);
  const width = Math.ceil(half * 2 + HAND_PAD * 2);
  const height = Math.ceil(s.length + below + HAND_PAD * 2);
  return { width, height, pivotFromTop: HAND_PAD + s.length };
}

/** Colours a layer actually renders (hidden options don't count). */
export function renderedColors(l: Layer): Color[] {
  switch (l.kind) {
    case 'background':
      return l.fill.type === 'solid' ? [l.fill.color] : [];
    case 'analogHands':
      return [
        ...handColors(l.hour),
        ...handColors(l.minute),
        ...(l.second.enabled ? handColors(l.second) : []),
        ...(l.capSize > 0 ? [l.capColor] : []),
      ];
    case 'indices':
      return [l.color, ...(l.showMinor ? [l.minorColor] : [])];
    case 'complication':
      return [l.textColor, ...(l.style === 'ring' ? [l.ringColor] : [])];
    case 'digitalTime':
    case 'date':
    case 'text':
    case 'shape':
      return [l.color];
    case 'data':
      return [l.color, ...(l.view === 'ring' && l.showValue ? [l.textColor] : [])];
    case 'image':
      return [];
  }
}
const usesAccent = (layer: Layer) => renderedColors(layer).includes(ACCENT);
const usesPlain = (layer: Layer) => renderedColors(layer).some((c) => c !== ACCENT);

/* --------------------------------------------------------- date templates */

const DATE_PARTS: Record<DateFormat, { fmt: string; params: string[] }> = {
  d: { fmt: '%d', params: ['[DAY]'] },
  'EEE d': { fmt: '%s %d', params: ['[DAY_OF_WEEK_S]', '[DAY]'] },
  EEEE: { fmt: '%s', params: ['[DAY_OF_WEEK_F]'] },
  'd MMM': { fmt: '%d %s', params: ['[DAY]', '[MONTH_S]'] },
  'MMM d': { fmt: '%s %d', params: ['[MONTH_S]', '[DAY]'] },
  'EEE d MMM': { fmt: '%s %d %s', params: ['[DAY_OF_WEEK_S]', '[DAY]', '[MONTH_S]'] },
};

const PROVIDER: Record<ComplicationProvider, { id: string; type: 'SHORT_TEXT' | 'RANGED_VALUE' }> = {
  battery: { id: 'WATCH_BATTERY', type: 'RANGED_VALUE' },
  steps: { id: 'STEP_COUNT', type: 'SHORT_TEXT' },
  date: { id: 'DAY_AND_DATE', type: 'SHORT_TEXT' },
  nextEvent: { id: 'NEXT_EVENT', type: 'SHORT_TEXT' },
  sunrise: { id: 'SUNRISE_SUNSET', type: 'SHORT_TEXT' },
  heartRate: { id: 'HEART_RATE', type: 'SHORT_TEXT' },
};

/* -------------------------------------------------------------- live data */

/** `%%` is a percent sign, as in Java's String.format. */
const DATA_TEXT: Record<DataSource, { fmt: string; value: string }> = {
  steps: { fmt: '%s', value: '[STEP_COUNT]' },
  stepGoal: { fmt: '%s', value: '[STEP_GOAL]' },
  battery: { fmt: '%s%%', value: '[BATTERY_PERCENT]' },
  notifications: { fmt: '%s', value: '[UNREAD_NOTIFICATION_COUNT]' },
  moon: { fmt: '%s', value: '[MOON_PHASE_TYPE_STRING]' },
  ampm: { fmt: '%s', value: '[AMPM_STRING]' },
  temperature: { fmt: '%s°', value: '[WEATHER.TEMPERATURE]' },
  weather: { fmt: '%s', value: '[WEATHER.CONDITION_NAME]' },
};
const dataTemplate = (s: DataSource) => `<Template>${DATA_TEXT[s].fmt}<Parameter expression="${DATA_TEXT[s].value}"/></Template>`;

/**
 * How much of `full` a value fills. It multiplies before it divides, since steps and goal are whole numbers, and a watch
 * without a goal shows an empty ring.
 */
export function progressExpression(source: DataSource, full: number) {
  const f = num(full);
  return source === 'steps'
    ? `[STEP_GOAL] > 0 ? clamp(${f} * [STEP_COUNT] / [STEP_GOAL], 0, ${f}) : 0`
    : `clamp(${f} * [BATTERY_PERCENT] / 100, 0, ${f})`;
}
/** Just short of a full turn, which could be read as no turn at all. */
const FULL_TURN = 359.9;
const LIT_PHASES = [1, 2, 3, 4, 5, 6, 7];

/* ------------------------------------------------------------- serializer */

export function buildWatchFace(doc: WatchFaceDoc, measure: Measure): WffBuild {
  const version = formatVersion(doc);
  const jobs: RasterJob[] = [{ type: 'preview', name: 'preview', width: CANVAS, height: CANVAS }];
  const fonts = new Set<FontId>();
  const warnings: string[] = [];
  const scene: string[] = [];
  let slotId = 0;
  let accentUsed = false;

  const textBlock: TextBlock = (opts) => {
    fonts.add(opts.font);
    const p = paint(opts.color, opts.alpha ?? 1);
    const i = opts.indent;
    return [
      `${i}<PartText${attrs(box(opts.x, opts.y, opts.w, opts.h))}${tintAttr(p.tint)}>`,
      `${i}  <Text align="CENTER">`,
      `${i}    <Font${attrs({ family: opts.font, size: opts.size, color: p.color, weight: weightName(opts.weight) })}>${opts.content}</Font>`,
      `${i}  </Text>`,
      `${i}</PartText>`,
    ].join('\n');
  };

  const textBox: TextBox = (text, font, size, weight, cx, cy) => {
    const w = Math.ceil(measure(text, font, size, weight) + 24);
    const h = Math.ceil(size * 1.4);
    return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
  };

  doc.layers.forEach((layer, index) => {
    if (!layer.visible) return;
    if (usesAccent(layer)) accentUsed = true;
    const name = `layer_${index}`;

    if (layer.kind === 'complication') {
      if (slotId >= 8) {
        warnings.push(`"${layer.name}" skipped: Watch Face Format allows at most 8 complications.`);
        return;
      }
      scene.push(complicationSlot(layer, slotId++, textBlock));
      return;
    }

    // Every other layer: a Group carrying its transform, opacity and AOD visibility.
    const g: Record<string, string | number | undefined> = {
      name,
      x: 0,
      y: 0,
      width: CANVAS,
      height: CANVAS,
    };
    if (layer.kind !== 'background') {
      if (layer.rotation || layer.scale !== 1) {
        g.pivotX = layer.x / CANVAS;
        g.pivotY = layer.y / CANVAS;
      }
      if (layer.rotation) g.angle = layer.rotation;
      if (layer.scale !== 1) {
        g.scaleX = layer.scale;
        g.scaleY = layer.scale;
      }
    }
    if (layer.opacity < 1) g.alpha = Math.round(layer.opacity * 255);
    const body: string[] = [];
    if (!layer.ambientVisible) body.push(`    ${AMBIENT_HIDE}`);

    switch (layer.kind) {
      case 'background': {
        const f = layer.fill;
        if (f.type === 'image') {
          jobs.push({ type: 'layer', name, layerId: layer.id, width: CANVAS, height: CANVAS, accentMode: 'normal' });
          body.push(`    <PartImage x="0" y="0" width="${CANVAS}" height="${CANVAS}"><Image resource="${name}"/></PartImage>`);
        } else if (f.type === 'solid') {
          const p = paint(f.color);
          body.push(
            `    <PartDraw x="0" y="0" width="${CANVAS}" height="${CANVAS}"${tintAttr(p.tint)}>`,
            `      <Rectangle x="0" y="0" width="${CANVAS}" height="${CANVAS}"><Fill color="${p.color}"/></Rectangle>`,
            `    </PartDraw>`,
          );
        } else {
          const colors = f.stops.map((s) => argb(s.color)).join(' ');
          const positions = f.stops.map((s) => num(s.offset)).join(' ');
          const grad =
            f.type === 'linear'
              ? (() => {
                  const e = linearEndpoints(f.angle);
                  return `<LinearGradient${attrs({ startX: CENTER + e.x0, startY: CENTER + e.y0, endX: CENTER + e.x1, endY: CENTER + e.y1, colors, positions })}/>`;
                })()
              : `<RadialGradient${attrs({ centerX: CENTER, centerY: CENTER, radius: RADIAL_RADIUS, colors, positions })}/>`;
          body.push(
            `    <PartDraw x="0" y="0" width="${CANVAS}" height="${CANVAS}">`,
            `      <Rectangle x="0" y="0" width="${CANVAS}" height="${CANVAS}">`,
            `        <Fill color="${argb(f.stops[0].color)}">${grad}</Fill>`,
            `      </Rectangle>`,
            `    </PartDraw>`,
          );
        }
        break;
      }

      case 'indices': {
        if (usesPlain(layer)) {
          jobs.push({ type: 'layer', name, layerId: layer.id, width: CANVAS, height: CANVAS, accentMode: 'hide' });
          body.push(`    <PartImage x="0" y="0" width="${CANVAS}" height="${CANVAS}"><Image resource="${name}"/></PartImage>`);
        }
        if (usesAccent(layer)) {
          jobs.push({ type: 'layer', name: `${name}_accent`, layerId: layer.id, width: CANVAS, height: CANVAS, accentMode: 'only' });
          body.push(
            `    <PartImage x="0" y="0" width="${CANVAS}" height="${CANVAS}"${tintAttr(TINT)}><Image resource="${name}_accent"/></PartImage>`,
          );
        }
        break;
      }

      case 'analogHands':
        body.push(analogClock(layer, name, jobs));
        break;

      case 'digitalTime': {
        fonts.add(layer.font);
        const sample = formatTime(new Date(2026, 0, 1, 20, 48, 48), true, layer.showSeconds);
        const b = textBox(sample, layer.font, layer.size, layer.weight, layer.x, layer.y);
        const p = paint(layer.color);
        body.push(
          `    <DigitalClock${attrs({ x: b.x, y: b.y, width: b.w, height: b.h })}${tintAttr(p.tint)}>`,
          `      <TimeText${attrs({ x: 0, y: 0, width: b.w, height: b.h, format: layer.showSeconds ? 'hh:mm:ss' : 'hh:mm', hourFormat: layer.hour24 ? '24' : '12', align: 'CENTER' })}>`,
          `        <Font${attrs({ family: layer.font, size: layer.size, color: p.color, weight: weightName(layer.weight) })}/>`,
          `      </TimeText>`,
          `    </DigitalClock>`,
        );
        break;
      }

      case 'date': {
        const parts = DATE_PARTS[layer.format];
        const b = textBox('Wed 28 Sep', layer.font, layer.size, layer.weight, layer.x, layer.y);
        const wide = layer.format === 'EEEE' ? textBox('Wednesday', layer.font, layer.size, layer.weight, layer.x, layer.y) : b;
        const content = `<Template>${parts.fmt}${parts.params.map((e) => `<Parameter expression="${e}"/>`).join('')}</Template>`;
        body.push(
          textBlock({ ...wide, font: layer.font, size: layer.size, weight: layer.weight, color: layer.color, content, indent: '    ' }),
        );
        break;
      }

      case 'text': {
        const b = textBox(layer.text, layer.font, layer.size, layer.weight, layer.x, layer.y);
        body.push(
          textBlock({
            ...b,
            font: layer.font,
            size: layer.size,
            weight: layer.weight,
            color: layer.color,
            content: escapeXml(layer.text),
            indent: '    ',
          }),
        );
        break;
      }

      case 'shape': {
        const w = layer.width;
        const h = layer.height;
        const line = strokeBox(layer);
        const p = paint(layer.color);
        const hollow = isHollow(layer);
        // Filled to the edges, or a line whose middle is half its thickness in from them.
        const at = hollow ? { x: line.inset, y: line.inset, width: line.width, height: line.height } : { x: 0, y: 0, width: w, height: h };
        const ink = hollow ? `<Stroke${attrs({ color: p.color, thickness: line.thickness })}/>` : `<Fill color="${p.color}"/>`;
        const radius = hollow ? line.radius : layer.cornerRadius;
        let shape = '';
        if (layer.shape === 'circle' || layer.shape === 'ring') shape = `<Ellipse${attrs(at)}>${ink}</Ellipse>`;
        if (layer.shape === 'arc')
          shape = `<Arc${attrs({ centerX: w / 2, centerY: h / 2, width: line.width, height: line.height, startAngle: layer.startAngle, endAngle: layer.startAngle + layer.sweepAngle })}><Stroke${attrs({ color: p.color, thickness: line.thickness, cap: 'ROUND' })}/></Arc>`;
        if (layer.shape === 'rect')
          shape =
            radius > 0
              ? `<RoundRectangle${attrs({ ...at, cornerRadiusX: radius, cornerRadiusY: radius })}>${ink}</RoundRectangle>`
              : `<Rectangle${attrs(at)}>${ink}</Rectangle>`;
        body.push(
          `    <PartDraw${attrs(box(layer.x - w / 2, layer.y - h / 2, w, h))}${tintAttr(p.tint)}>`,
          `      ${shape}`,
          `    </PartDraw>`,
        );
        break;
      }

      case 'data':
        body.push(...dataParts(layer, name, jobs, textBlock, textBox));
        break;

      case 'image': {
        if (!layer.src) return;
        const w = Math.round(layer.width);
        const h = Math.round(layer.height);
        jobs.push({ type: 'image', name, layerId: layer.id, width: w, height: h });
        body.push(
          `    <PartImage${attrs({ x: Math.round(layer.x - w / 2), y: Math.round(layer.y - h / 2), width: w, height: h })}><Image resource="${name}"/></PartImage>`,
        );
        break;
      }
    }

    scene.push(`  <Group${attrs(g)}>\n${body.join('\n')}\n  </Group>`);
  });

  const hasAnalog = doc.layers.some((l) => l.visible && l.kind === 'analogHands');
  const strings: Record<string, string> = { app_name: doc.name || 'Watch face' };
  const config: string[] = [];
  if (accentUsed) {
    strings.theme_color_label = 'Accent colour';
    const options = doc.accents.map((c, i) => {
      strings[`theme_color_${i}`] = `Accent ${i + 1}`;
      return `      <ColorOption id="${i}" displayName="theme_color_${i}" colors="${argb(c)}"/>`;
    });
    config.push(
      '  <UserConfigurations>',
      `    <ColorConfiguration id="${THEME_ID}" displayName="theme_color_label" defaultValue="0">`,
      ...options,
      '    </ColorConfiguration>',
      '  </UserConfigurations>',
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<!-- Generated by Watchface, https://watchface.cloud · Watch Face Format v${version} -->`,
    `<WatchFace width="${CANVAS}" height="${CANVAS}" clipShape="CIRCLE">`,
    `  <Metadata key="CLOCK_TYPE" value="${hasAnalog ? 'ANALOG' : 'DIGITAL'}"/>`,
    '  <Metadata key="PREVIEW_TIME" value="10:08:32"/>',
    ...config,
    '  <Scene backgroundColor="#FF000000">',
    ...scene.map((s) => s.replace(/^/gm, '  ')),
    '  </Scene>',
    '</WatchFace>',
    '',
  ].join('\n');

  return { version, xml, strings, jobs, fonts: [...fonts], warnings, complicationCount: slotId };
}

/** A tick is over in a tenth of a second and does not overshoot. The preview shows it as a jump. */
const movement = (l: AnalogHandsLayer) => (l.sweep ? `<Sweep frequency="${l.sweepRate}"/>` : '<Tick strength="0" duration="0.1"/>');

function analogClock(layer: AnalogHandsLayer, name: string, jobs: RasterJob[]) {
  const lines = [`    <AnalogClock x="0" y="0" width="${CANVAS}" height="${CANVAS}">`];
  const hands: ['hour' | 'minute' | 'second', string][] = [
    ['hour', 'HourHand'],
    ['minute', 'MinuteHand'],
    ['second', 'SecondHand'],
  ];
  for (const [key, tag] of hands) {
    const s = layer[key];
    if (key === 'second' && !layer.second.enabled) continue;
    const box = handBox(s);
    const res = `${name}_${key}`;
    const at = attrs({
      x: Math.round(layer.x - box.width / 2),
      y: Math.round(layer.y - box.pivotFromTop),
      width: box.width,
      height: box.height,
      pivotX: 0.5,
      pivotY: Math.round((box.pivotFromTop / box.height) * 10000) / 10000,
    });
    const accents = handColors(s).filter((c) => c === ACCENT).length;
    // The watch tints a whole picture. A hand with the accent on one side of its pivot is two, one over the other: the
    // format allows two of each hand.
    const pictures: { name: string; accentMode: AccentMode }[] =
      accents === 1
        ? [
            { name: res, accentMode: 'hide' },
            { name: `${res}_accent`, accentMode: 'only' },
          ]
        : [{ name: res, accentMode: accents ? 'only' : 'normal' }];
    for (const picture of pictures) {
      jobs.push({ type: 'hand', layerId: layer.id, hand: key, ...box, ...picture });
      const open = `<${tag} resource="${picture.name}"${at}${tintAttr(picture.accentMode === 'only' ? TINT : undefined)}`;
      if (key === 'second') lines.push(`      ${open}>`, `        ${AMBIENT_HIDE}`, `        ${movement(layer)}`, `      </${tag}>`);
      else lines.push(`      ${open}/>`);
    }
  }
  lines.push('    </AnalogClock>');
  if (layer.capSize > 0) {
    const p = paint(layer.capColor);
    const c = layer.capSize;
    lines.push(
      `    <PartDraw${attrs(box(layer.x - c / 2, layer.y - c / 2, c, c))}${tintAttr(p.tint)}>`,
      `      <Ellipse x="0" y="0" width="${num(c)}" height="${num(c)}"><Fill color="${p.color}"/></Ellipse>`,
      '    </PartDraw>',
    );
  }
  return lines.join('\n');
}

function dataParts(layer: DataLayer, name: string, jobs: RasterJob[], textBlock: TextBlock, textBox: TextBox): string[] {
  const { source, view, width: w, x, y } = layer;
  const p = paint(layer.color);
  const track = argb(layer.trackColor);
  const content = dataTemplate(source);
  const indent = '    ';
  const part = (h: number, tint: string | undefined, ...shape: string[]) => [
    `    <PartDraw${attrs(box(x - w / 2, y - h / 2, w, h))}${tintAttr(tint)}>`,
    ...shape.map((s) => `      ${s}`),
    '    </PartDraw>',
  ];

  if (view === 'text') {
    const { font, size, weight, color } = layer;
    const text = (sample: string, inside: string) =>
      textBlock({ ...textBox(sample, font, size, weight, x, y), font, size, weight, color, content: inside, indent });
    if (!isWeather(source)) return [text(WIDEST[source], content)];
    // The watch names the weather in the wearer's language, which can take far more room than English.
    return ifWeather([text(source === 'weather' ? WIDEST.weather.repeat(2) : WIDEST[source], content)], [text(NO_DATA, NO_DATA)]);
  }

  if (view === 'bar') {
    const h = layer.height;
    const bar = (fill: string, inner = '') =>
      `<RoundRectangle${attrs({ x: 0, y: 0, width: w, height: h, cornerRadiusX: h / 2, cornerRadiusY: h / 2 })}><Fill color="${fill}"/>${inner}</RoundRectangle>`;
    return [
      ...part(h, undefined, bar(track)),
      ...part(h, p.tint, bar(p.color, `<Transform${attrs({ target: 'width', value: progressExpression(source, w) })}/>`)),
    ];
  }

  if (view === 'ring') {
    const t = layer.thickness;
    const lines = [
      ...part(
        w,
        undefined,
        `<Ellipse${attrs({ x: t / 2, y: t / 2, width: w - t, height: w - t })}><Stroke${attrs({ color: track, thickness: t })}/></Ellipse>`,
      ),
      ...part(
        w,
        p.tint,
        `<Arc${attrs({ centerX: w / 2, centerY: w / 2, width: w - t, height: w - t, startAngle: 0, endAngle: 0 })}>`,
        `  <Stroke${attrs({ color: p.color, thickness: t, cap: 'ROUND' })}/>`,
        `  <Transform${attrs({ target: 'endAngle', value: progressExpression(source, FULL_TURN) })}/>`,
        '</Arc>',
      ),
    ];
    if (!layer.showValue) return lines;
    const text = ringText(layer);
    const line = (at: { dy: number; size: number }, inside: string, alpha?: number) =>
      textBlock({
        x: x - w / 2,
        y: y + at.dy - at.size * 0.7,
        w,
        h: at.size * 1.4,
        font: layer.font,
        size: at.size,
        weight: layer.weight,
        color: layer.textColor,
        alpha,
        content: inside,
        indent,
      });
    if (text.caption) lines.push(line(text.caption, escapeXml(layer.caption), CAPTION_ALPHA));
    lines.push(line(text.value, content));
    return lines;
  }

  if (source === 'weather') {
    const { font, weight, color } = layer;
    const size = w * NO_DATA_RATIO;
    const none = textBlock({ ...textBox(NO_DATA, font, size, weight, x, y), font, size, weight, color, content: NO_DATA, indent });
    const picture = (icon: WeatherIcon) =>
      `<PartImage${attrs(box(x - w / 2, y - w / 2, w, w))}${tintAttr(p.tint)}><Image resource="${weatherFile(name, icon)}"/></PartImage>`;
    for (const icon of WEATHER_ICONS)
      jobs.push({
        type: 'weather',
        name: weatherFile(name, icon),
        layerId: layer.id,
        icon,
        width: Math.round(w),
        height: Math.round(w),
        accentMode: p.tint ? 'only' : 'normal',
      });
    return ifWeather(
      [
        '    <Condition>',
        '      <Expressions>',
        ...WEATHER_ICONS.map(
          (icon) => `        <Expression name="${icon.toLowerCase()}">${escapeXml(weatherExpression(icon))}</Expression>`,
        ),
        '      </Expressions>',
        ...WEATHER_ICONS.map((icon) => `      <Compare expression="${icon.toLowerCase()}">${picture(icon)}</Compare>`),
        '      <Default>',
        none,
        '      </Default>',
        '    </Condition>',
      ],
      [none],
    );
  }

  // The moon: a dark disc, and over it the lit part for the phase the watch reports. A new moon is the disc alone.
  const at = attrs(box(x - w / 2, y - w / 2, w, w));
  for (const phase of LIT_PHASES)
    jobs.push({
      type: 'moon',
      name: `${name}_moon_${phase}`,
      layerId: layer.id,
      phase,
      width: Math.round(w),
      height: Math.round(w),
      accentMode: p.tint ? 'only' : 'normal',
    });
  return [
    ...part(w, undefined, `<Ellipse${attrs({ x: 0, y: 0, width: w, height: w })}><Fill color="${track}"/></Ellipse>`),
    '    <Condition>',
    '      <Expressions>',
    ...LIT_PHASES.map((n) => `        <Expression name="phase_${n}">[MOON_PHASE_TYPE] == ${n}</Expression>`),
    '      </Expressions>',
    ...LIT_PHASES.map(
      (n) =>
        `      <Compare expression="phase_${n}"><PartImage${at}${tintAttr(p.tint)}><Image resource="${name}_moon_${n}"/></PartImage></Compare>`,
    ),
    '    </Condition>',
  ];
}

const isWeather = (s: DataSource) => s === 'temperature' || s === 'weather';
/** Android takes only small letters, digits and underscores in the name of a picture. */
const weatherFile = (layer: string, icon: WeatherIcon) => `${layer}_weather_${icon.toLowerCase()}`;

/** When the watch should show a picture: for any of the conditions it stands for, at its time of day if it has one. */
export function weatherExpression(icon: WeatherIcon) {
  const is = (codes: number[]) => `(${codes.map((c) => `[WEATHER.CONDITION] == ${c}`).join(' || ')})`;
  const codes = (match: (p: (typeof WEATHER_PICTURES)[number]) => boolean) =>
    Object.keys(WEATHER_PICTURES)
      .map(Number)
      .filter((c) => match(WEATHER_PICTURES[c]));
  const day = codes((p) => typeof p === 'object' && p.day === icon);
  if (day.length) return `[WEATHER.IS_DAY] && ${is(day)}`;
  const night = codes((p) => typeof p === 'object' && p.night === icon);
  if (night.length) return `![WEATHER.IS_DAY] && ${is(night)}`;
  return is(codes((p) => p === icon));
}

/** Google asks for this check before any other weather is read. */
const ifWeather = (then: string[], otherwise: string[]) => [
  '    <Condition>',
  '      <Expressions>',
  '        <Expression name="has_weather">[WEATHER.IS_AVAILABLE]</Expression>',
  '      </Expressions>',
  '      <Compare expression="has_weather">',
  ...then,
  '      </Compare>',
  '      <Default>',
  ...otherwise,
  '      </Default>',
  '    </Condition>',
];

function complicationSlot(layer: ComplicationLayer, id: number, textBlock: TextBlock) {
  const s = layer.size;
  const t = Math.max(3, s * COMPLICATION_RING_RATIO);
  const prov = PROVIDER[layer.provider];
  const slot = attrs({
    slotId: String(id),
    name: layer.name,
    ...box(layer.x - s / 2, layer.y - s / 2, s, s),
    angle: layer.rotation || undefined,
    scaleX: layer.scale !== 1 ? layer.scale : undefined,
    scaleY: layer.scale !== 1 ? layer.scale : undefined,
    alpha: layer.opacity < 1 ? Math.round(layer.opacity * 255) : undefined,
    supportedTypes: 'RANGED_VALUE SHORT_TEXT',
    isCustomizable: 'TRUE',
  });
  const track =
    layer.style === 'ring'
      ? [
          `        <PartDraw${attrs(box(0, 0, s, s))}>`,
          `          <Ellipse${attrs({ x: t / 2, y: t / 2, width: s - t, height: s - t })}><Stroke${attrs({ color: argb(layer.trackColor), thickness: t })}/></Ellipse>`,
          '        </PartDraw>',
        ]
      : [];
  const ring = paint(layer.ringColor);
  const progress =
    layer.style === 'ring'
      ? [
          `        <PartDraw${attrs(box(0, 0, s, s))}${tintAttr(ring.tint)}>`,
          `          <Arc${attrs({ centerX: s / 2, centerY: s / 2, width: s - t, height: s - t, startAngle: 0, endAngle: 0 })}>`,
          `            <Stroke${attrs({ color: ring.color, thickness: t, cap: 'ROUND' })}/>`,
          '            <Transform target="endAngle" value="360 * ([COMPLICATION.RANGED_VALUE_VALUE] - [COMPLICATION.RANGED_VALUE_MIN]) / ([COMPLICATION.RANGED_VALUE_MAX] - [COMPLICATION.RANGED_VALUE_MIN])"/>',
          '          </Arc>',
          '        </PartDraw>',
        ]
      : [];
  const at = complicationText(layer);
  const texts = [
    ...(at.caption
      ? [
          textBlock({
            x: 0,
            y: s / 2 + at.caption.dy - at.caption.size * 0.75,
            w: s,
            h: at.caption.size * 1.5,
            font: layer.font,
            size: at.caption.size,
            weight: 600,
            color: layer.textColor,
            alpha: CAPTION_ALPHA,
            content: '<Template>%s<Parameter expression="[COMPLICATION.TITLE]"/></Template>',
            indent: '        ',
          }),
        ]
      : []),
    textBlock({
      x: 0,
      y: s / 2 + at.value.dy - at.value.size * 0.7,
      w: s,
      h: at.value.size * 1.4,
      font: layer.font,
      size: at.value.size,
      weight: 600,
      color: layer.textColor,
      content: '<Template>%s<Parameter expression="[COMPLICATION.TEXT]"/></Template>',
      indent: '        ',
    }),
  ];
  return [
    `  <ComplicationSlot${slot}>`,
    ...(layer.ambientVisible ? [] : [`    ${AMBIENT_HIDE}`]),
    `    <DefaultProviderPolicy defaultSystemProvider="${prov.id}" defaultSystemProviderType="${prov.type}"/>`,
    `    <BoundingOval${attrs(box(0, 0, s, s))}/>`,
    '    <Complication type="RANGED_VALUE">',
    ...track,
    ...progress,
    ...texts,
    '    </Complication>',
    '    <Complication type="SHORT_TEXT">',
    ...track,
    ...texts,
    '    </Complication>',
    '  </ComplicationSlot>',
  ].join('\n');
}
