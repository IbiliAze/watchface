import type { DataSource, DataView, Layer, WatchFaceDoc } from './types';

/**
 * What the wearer's day looks like while a face is being designed. The watch has the real values; these are never saved
 * in a design.
 */
export interface Sample {
  steps: number;
  stepGoal: number;
  battery: number;
  notifications: number;
  /** As the watch numbers them: 0 is a new moon, 4 a full one, 7 the last crescent. */
  moon: number;
  /** Degrees, in the unit the wearer uses. */
  temperature: number;
  /** A condition by the number the watch gives it: an index of `WEATHER_NAMES`. */
  weather: number;
  /** Beats a minute. */
  heartRate: number;
}

export const DEFAULT_SAMPLE: Sample = {
  steps: 6240,
  stepGoal: 10000,
  battery: 84,
  notifications: 3,
  moon: 3,
  temperature: 18,
  weather: 14,
  heartRate: 72,
};

/** The names the watch itself gives the phases. */
export const MOON_NAMES = [
  'New Moon',
  'Evening Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Morning Crescent',
];

/** What the watch calls each kind of weather, in the wearer's language: https://developer.android.com/training/wearables/wff/weather */
export const WEATHER_NAMES = [
  'Unknown',
  'Clear',
  'Cloudy',
  'Fog',
  'Heavy rain',
  'Heavy snow',
  'Rain',
  'Snow',
  'Sunny',
  'Thunderstorm',
  'Sleet',
  'Light snow',
  'Light rain',
  'Mist',
  'Partly cloudy',
  'Windy',
];

export const WEATHER_ICONS = [
  'sun',
  'moon',
  'sunCloud',
  'moonCloud',
  'cloud',
  'fog',
  'rain1',
  'rain2',
  'rain3',
  'snow1',
  'snow2',
  'snow3',
  'sleet',
  'thunder',
  'wind',
] as const;
export type WeatherIcon = (typeof WEATHER_ICONS)[number];

/** The picture for each condition by its number, or one by day and another by night. More rain or snow, more of it. */
export const WEATHER_PICTURES: Record<number, WeatherIcon | { day: WeatherIcon; night: WeatherIcon }> = {
  1: { day: 'sun', night: 'moon' },
  2: 'cloud',
  3: 'fog',
  4: 'rain3',
  5: 'snow3',
  6: 'rain2',
  7: 'snow2',
  8: { day: 'sun', night: 'moon' },
  9: 'thunder',
  10: 'sleet',
  11: 'snow1',
  12: 'rain1',
  13: 'fog',
  14: { day: 'sunCloud', night: 'moonCloud' },
  15: 'wind',
};

/** The picture at a time of day. The preview takes day to be from six to six; the watch knows when the sun sets. */
export function weatherIcon(condition: number, date: Date): WeatherIcon | null {
  const p = WEATHER_PICTURES[condition];
  if (!p || typeof p === 'string') return p ?? null;
  return date.getHours() >= 6 && date.getHours() < 18 ? p.day : p.night;
}

/** What stands in for weather the watch does not have. */
export const NO_DATA = '--';

/** `version` is the version of Watch Face Format a source needs, when that is not 1 (docs/adrs/0007). */
export const SOURCES: Record<DataSource, { label: string; views: DataView[]; caption: string; version?: 2 }> = {
  steps: { label: 'Steps', views: ['text', 'ring', 'bar'], caption: 'STEPS' },
  stepGoal: { label: 'Step goal', views: ['text'], caption: 'GOAL' },
  battery: { label: 'Battery', views: ['text', 'ring', 'bar'], caption: 'BATT' },
  notifications: { label: 'Unread notifications', views: ['text'], caption: 'UNREAD' },
  moon: { label: 'Moon phase', views: ['picture', 'text'], caption: 'MOON' },
  ampm: { label: 'AM or PM', views: ['text'], caption: '' },
  temperature: { label: 'Temperature', views: ['text'], caption: 'TEMP', version: 2 },
  weather: { label: 'Weather', views: ['picture', 'text'], caption: 'WEATHER', version: 2 },
};

export function dataText(source: DataSource, sample: Sample, date: Date): string {
  switch (source) {
    case 'steps':
      return String(sample.steps);
    case 'stepGoal':
      return String(sample.stepGoal);
    case 'battery':
      return `${sample.battery}%`;
    case 'notifications':
      return String(sample.notifications);
    case 'moon':
      return MOON_NAMES[sample.moon] ?? MOON_NAMES[0];
    case 'ampm':
      return date.getHours() < 12 ? 'AM' : 'PM';
    case 'temperature':
      return `${sample.temperature}°`;
    case 'weather':
      return WEATHER_NAMES[sample.weather] ?? NO_DATA;
  }
}

/** The widest text a source is expected to show, so its box holds every value. */
export const WIDEST: Record<DataSource, string> = {
  steps: '88888',
  stepGoal: '88888',
  battery: '100%',
  notifications: '88',
  moon: 'Evening Crescent',
  ampm: 'PM',
  temperature: '-88°',
  weather: 'Thunderstorm',
};

/** How far along a ring or a bar is, from 0 to 1. */
export function dataProgress(source: DataSource, sample: Sample): number {
  const part =
    source === 'steps' ? (sample.stepGoal > 0 ? sample.steps / sample.stepGoal : 0) : source === 'battery' ? sample.battery / 100 : 0;
  return Math.min(1, Math.max(0, part));
}

const SAMPLED = new Set(['steps', 'battery', 'heartRate']);
export const usesData = (doc: WatchFaceDoc) =>
  doc.layers.some((l) => l.kind === 'data' || (l.kind === 'complication' && SAMPLED.has(l.provider)));

/** The version of Watch Face Format a layer needs. */
export const layerVersion = (l: Layer): 1 | 2 =>
  (l.kind === 'data' && SOURCES[l.source].version) || (l.kind === 'complication' && l.provider === 'heartRate' ? 2 : 1);

/** The lowest version that has everything a face shows, so that it installs on as many watches as it can. */
export const formatVersion = (doc: WatchFaceDoc): 1 | 2 => (doc.layers.some((l) => l.visible && layerVersion(l) === 2) ? 2 : 1);

/** What a watch needs for each version: https://developer.android.com/training/wearables/wff */
export const NEEDS = { 1: { wearOs: 4, sdk: 33 }, 2: { wearOs: 5, sdk: 34 } } as const;

/**
 * The lit part of a moon of radius `r`, centred on 0,0: a half circle on the lit side, closed by the terminator, which
 * is half an ellipse `rx` wide. `rx` below zero bulges into the dark side.
 */
export function moonShape(phase: number, r: number): { side: 'left' | 'right' | 'full'; rx: number } | null {
  if (phase <= 0 || phase > 7) return null;
  if (phase === 4) return { side: 'full', rx: 0 };
  const crescent = 0.55 * r;
  const rx = { 1: crescent, 2: 0, 3: -crescent, 5: -crescent, 6: 0, 7: crescent }[phase]!;
  return { side: phase < 4 ? 'right' : 'left', rx };
}
