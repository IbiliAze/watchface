/**
 * The watch face document. Every renderer (2D canvas, 3D exploded view, WFF
 * serializer) reads from this one model. Only features that Watch Face Format
 * can express are modelled here ("only offer what exports"). What needs its
 * version 2 is listed in `data.ts`; everything else is in version 1.
 */

export const CANVAS = 450;
export const CENTER = CANVAS / 2;

/** A color is `#rrggbb` / `#rrggbbaa`, or the token `accent` (bound to the user color option). */
export type Color = string;
export const ACCENT = 'accent';

/**
 * How a layer is drawn when it is turned into pictures for the watch: a layer with accent colours is split into a
 * plain picture ('hide') and a white accent-only one ('only') that the watch tints with the wearer's colour.
 */
export type AccentMode = 'normal' | 'hide' | 'only';

export type FontId = 'inter' | 'space_grotesk' | 'jetbrains_mono' | 'orbitron' | 'dm_serif';

export type DeviceId = 'round44' | 'round40' | 'classic' | 'cushion';
export type CaseFinish = 'graphite' | 'silver' | 'gold' | 'titanium';
export type StrapStyle = 'sport' | 'leather';

export interface GradientStop {
  offset: number; // 0..1
  color: string; // hex only (gradients can't bind accent)
}

export type Fill =
  | { type: 'solid'; color: Color }
  | { type: 'linear'; angle: number; stops: GradientStop[] }
  | { type: 'radial'; stops: GradientStop[] }
  | { type: 'image'; src: string };

interface BaseLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  /** Anchor position in face px (0..450). */
  x: number;
  y: number;
  /** Degrees, clockwise. */
  rotation: number;
  scale: number;
  /** 0..1 */
  opacity: number;
  /** Shown in Always-On (ambient) mode. */
  ambientVisible: boolean;
}

export type HandShape = 'baton' | 'dauphine' | 'sword' | 'needle' | 'leaf' | 'pencil' | 'arrow' | 'pomme' | 'skeleton';

export interface HandStyle {
  shape: HandShape;
  color: Color;
  length: number; // px from pivot
  width: number; // px
  tail: number; // px behind pivot
  /** The part behind the pivot, when it has a colour of its own. */
  tailColor?: Color;
  /** How round the corners are, in px. Each shape has its own when this is not set: see `handCorner`. */
  corner?: number;
}

export interface BackgroundLayer extends BaseLayer {
  kind: 'background';
  fill: Fill;
}

/** Of the rates the format has, the one that looks like a mechanical watch and the smoothest. */
export type SweepRate = 5 | 15;

export interface AnalogHandsLayer extends BaseLayer {
  kind: 'analogHands';
  hour: HandStyle;
  minute: HandStyle;
  second: HandStyle & { enabled: boolean };
  /** Whether the second hand moves between seconds, and then how many steps it takes in one. */
  sweep: boolean;
  sweepRate: SweepRate;
  capColor: Color;
  capSize: number;
}

export type IndexStyle = 'ticks' | 'dots' | 'numerals' | 'roman';

/** Every hour on the dial, in the order they are kept. */
export const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export interface IndicesLayer extends BaseLayer {
  kind: 'indices';
  style: IndexStyle;
  radius: number; // outer radius
  length: number; // major tick length / numeral size
  /** The hours that get the full tick, dot or number. */
  hours: number[];
  /** The length of the marks at the other hours: a shorter tick, a smaller dot, or a tick in a number's place. 0 for none. */
  otherLength: number;
  /** The ends of ticks: 0 is square, 1 is round. */
  roundness: number;
  width: number;
  color: Color;
  showMinor: boolean;
  minorColor: Color;
  font: FontId;
}

export interface DigitalTimeLayer extends BaseLayer {
  kind: 'digitalTime';
  font: FontId;
  size: number;
  color: Color;
  hour24: boolean;
  showSeconds: boolean;
  weight: number;
}

export type DateFormat = 'd' | 'EEE d' | 'EEEE' | 'd MMM' | 'MMM d' | 'EEE d MMM';

export interface DateLayer extends BaseLayer {
  kind: 'date';
  format: DateFormat;
  font: FontId;
  size: number;
  color: Color;
  weight: number;
}

export type ComplicationProvider = 'steps' | 'battery' | 'date' | 'nextEvent' | 'sunrise' | 'heartRate';

export interface ComplicationLayer extends BaseLayer {
  kind: 'complication';
  provider: ComplicationProvider;
  size: number; // diameter
  style: 'ring' | 'plain';
  /** The small word above the value, which the watch supplies. */
  showTitle: boolean;
  ringColor: Color;
  trackColor: string;
  textColor: Color;
  font: FontId;
}

export interface TextLayer extends BaseLayer {
  kind: 'text';
  text: string;
  font: FontId;
  size: number;
  color: Color;
  weight: number;
}

export type ShapeKind = 'circle' | 'ring' | 'arc' | 'rect';

export interface ShapeLayer extends BaseLayer {
  kind: 'shape';
  shape: ShapeKind;
  /** Circles and rectangles only: the line around them, empty inside. Rings and arcs are always that. */
  outline: boolean;
  width: number;
  height: number;
  strokeWidth: number;
  color: Color;
  startAngle: number;
  sweepAngle: number;
  cornerRadius: number;
}

export interface ImageLayer extends BaseLayer {
  kind: 'image';
  src: string; // data URL
  width: number;
  height: number;
}

export type DataSource = 'steps' | 'stepGoal' | 'battery' | 'notifications' | 'moon' | 'ampm' | 'temperature' | 'weather';
export type DataView = 'text' | 'ring' | 'bar' | 'picture';

/** A value the watch keeps up to date, drawn by the face itself. Unlike a complication, the wearer cannot swap it. */
export interface DataLayer extends BaseLayer {
  kind: 'data';
  source: DataSource;
  view: DataView;
  /** The text, or the filled part of a ring, bar or moon. */
  color: Color;
  /** What is left of a ring or bar, and the dark side of the moon. */
  trackColor: string;
  font: FontId;
  size: number;
  weight: number;
  /** The diameter of a ring or moon, or the length of a bar. */
  width: number;
  /** Bars only. */
  height: number;
  /** Rings only: the stroke, and the value inside with a word above it. */
  thickness: number;
  showValue: boolean;
  caption: string;
  textColor: Color;
}

export type Layer =
  | BackgroundLayer
  | AnalogHandsLayer
  | IndicesLayer
  | DigitalTimeLayer
  | DateLayer
  | ComplicationLayer
  | TextLayer
  | ShapeLayer
  | DataLayer
  | ImageLayer;

export type LayerKind = Layer['kind'];

export interface WatchFaceDoc {
  version: 2;
  id: string;
  /** The Android application id this face installs under. Made once; a rename never changes it. */
  packageId: string;
  name: string;
  device: DeviceId;
  finish: CaseFinish;
  strap: StrapStyle;
  strapColor: string;
  /** Accent color options exported as a WFF ColorConfiguration. The first is the default. */
  accents: string[];
  layers: Layer[];
  updatedAt: number;
}
