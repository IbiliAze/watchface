import type { DataSource, DataView, WatchFaceDoc } from './types';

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
}

export const DEFAULT_SAMPLE: Sample = { steps: 6240, stepGoal: 10000, battery: 84, notifications: 3, moon: 3 };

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

/** Heart rate is left out: no export has yet been seen to show it on a real watch. */
export const SOURCES: Record<DataSource, { label: string; views: DataView[]; caption: string }> = {
  steps: { label: 'Steps', views: ['text', 'ring', 'bar'], caption: 'STEPS' },
  stepGoal: { label: 'Step goal', views: ['text'], caption: 'GOAL' },
  battery: { label: 'Battery', views: ['text', 'ring', 'bar'], caption: 'BATT' },
  notifications: { label: 'Unread notifications', views: ['text'], caption: 'UNREAD' },
  moon: { label: 'Moon phase', views: ['picture', 'text'], caption: 'MOON' },
  ampm: { label: 'AM or PM', views: ['text'], caption: '' },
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
};

/** How far along a ring or a bar is, from 0 to 1. */
export function dataProgress(source: DataSource, sample: Sample): number {
  const part =
    source === 'steps' ? (sample.stepGoal > 0 ? sample.steps / sample.stepGoal : 0) : source === 'battery' ? sample.battery / 100 : 0;
  return Math.min(1, Math.max(0, part));
}

export const usesData = (doc: WatchFaceDoc) =>
  doc.layers.some((l) => l.kind === 'data' || (l.kind === 'complication' && (l.provider === 'steps' || l.provider === 'battery')));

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
