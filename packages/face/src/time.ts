import { DEFAULT_SAMPLE, type Sample } from './data';
import type { AnalogHandsLayer, ComplicationProvider, DateFormat } from './types';

/** How many steps the second hand takes in a second: one when it ticks. */
export const secondRate = (l: Pick<AnalogHandsLayer, 'sweep' | 'sweepRate'>) => (l.sweep ? l.sweepRate : 1);

/** Hand angles in degrees (0 = 12 o'clock, clockwise). `rate` is the second hand's steps in a second. */
export function handAngles(date: Date, rate: number) {
  const s = date.getSeconds() + Math.floor((date.getMilliseconds() * rate) / 1000) / rate;
  const m = date.getMinutes() + s / 60;
  const h = (date.getHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6, second: s * 6 };
}

const DOW_S = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_F = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DATE_FORMATS: { id: DateFormat; label: string }[] = [
  { id: 'd', label: '7' },
  { id: 'EEE d', label: 'Mon 7' },
  { id: 'EEEE', label: 'Monday' },
  { id: 'd MMM', label: '7 Nov' },
  { id: 'MMM d', label: 'Nov 7' },
  { id: 'EEE d MMM', label: 'Mon 7 Nov' },
];

export function formatDate(date: Date, fmt: DateFormat): string {
  const dow = DOW_S[date.getDay()];
  const d = date.getDate();
  const mon = MON_S[date.getMonth()];
  switch (fmt) {
    case 'd':
      return String(d);
    case 'EEE d':
      return `${dow} ${d}`;
    case 'EEEE':
      return DOW_F[date.getDay()];
    case 'd MMM':
      return `${d} ${mon}`;
    case 'MMM d':
      return `${mon} ${d}`;
    case 'EEE d MMM':
      return `${dow} ${d} ${mon}`;
  }
}

export function formatTime(date: Date, hour24: boolean, seconds: boolean) {
  let h = date.getHours();
  if (!hour24) h = h % 12 || 12;
  const pad = (n: number) => String(n).padStart(2, '0');
  const t = `${pad(h)}:${pad(date.getMinutes())}`;
  return seconds ? `${t}:${pad(date.getSeconds())}` : t;
}

/** Plausible preview data for complications (the watch supplies real values). */
export function complicationPreview(p: ComplicationProvider, date: Date, sample: Sample = DEFAULT_SAMPLE) {
  switch (p) {
    case 'steps':
      return { title: 'STEPS', text: sample.steps.toLocaleString('en-US'), progress: 0 };
    case 'sunrise':
      return { title: 'SUNSET', text: '16:42', progress: 0 };
    case 'battery':
      return { title: 'BATT', text: `${sample.battery}%`, progress: sample.battery / 100 };
    case 'date':
      return { title: DOW_S[date.getDay()].toUpperCase(), text: String(date.getDate()), progress: 0 };
    case 'heartRate':
      return { title: 'BPM', text: String(sample.heartRate), progress: 0 };
    case 'nextEvent':
      return { title: 'NEXT', text: '14:30', progress: 0 };
  }
}

export const PROVIDERS: { id: ComplicationProvider; label: string }[] = [
  { id: 'battery', label: 'Battery' },
  { id: 'steps', label: 'Steps' },
  { id: 'sunrise', label: 'Sunrise / sunset' },
  { id: 'date', label: 'Date' },
  { id: 'nextEvent', label: 'Next event' },
  { id: 'heartRate', label: 'Heart rate' },
];
