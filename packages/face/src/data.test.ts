import { describe, expect, it } from 'vitest';
import {
  dataProgress,
  dataText,
  DEFAULT_SAMPLE,
  formatVersion,
  moonShape,
  NO_DATA,
  SOURCES,
  usesData,
  WEATHER_ICONS,
  WEATHER_NAMES,
  WEATHER_PICTURES,
  weatherIcon,
} from './data';
import { createDoc, createLayer } from './defaults';
import { parseDoc } from './schema';
import { TEMPLATES } from './templates';
import type { DataSource, Layer } from './types';

const morning = new Date(2026, 0, 1, 9, 0);
const evening = new Date(2026, 0, 1, 21, 0);

describe('live values', () => {
  it('reads as the watch shows them', () => {
    const shown = (Object.keys(SOURCES) as DataSource[]).map((s) => dataText(s, DEFAULT_SAMPLE, morning));
    expect(shown).toEqual(['6240', '10000', '84%', '3', 'Waxing Gibbous', 'AM', '18°', 'Partly cloudy']);
    expect(dataText('ampm', DEFAULT_SAMPLE, evening)).toBe('PM');
    expect(dataText('moon', { ...DEFAULT_SAMPLE, moon: 99 }, morning)).toBe('New Moon');
    expect(dataText('weather', { ...DEFAULT_SAMPLE, weather: 99 }, morning)).toBe(NO_DATA);
  });
  it('fills a ring between empty and full, whatever the numbers', () => {
    expect(dataProgress('steps', DEFAULT_SAMPLE)).toBeCloseTo(0.624);
    expect(dataProgress('steps', { ...DEFAULT_SAMPLE, steps: 25000 })).toBe(1);
    expect(dataProgress('steps', { ...DEFAULT_SAMPLE, stepGoal: 0 })).toBe(0);
    expect(dataProgress('battery', DEFAULT_SAMPLE)).toBeCloseTo(0.84);
    expect(dataProgress('moon', DEFAULT_SAMPLE)).toBe(0);
  });
});

it('lights the moon on the right while it grows and on the left while it shrinks', () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((p) => moonShape(p, 10)?.side ?? null)).toEqual([
    null,
    'right',
    'right',
    'right',
    'full',
    'left',
    'left',
    'left',
  ]);
  expect(moonShape(1, 10)!.rx).toBeGreaterThan(0);
  expect(moonShape(3, 10)!.rx).toBeLessThan(0);
});

it('knows whether a face shows anything the sample values change', () => {
  expect(usesData(createDoc('A', [createLayer('text')]))).toBe(false);
  expect(usesData(createDoc('A', [createLayer('data')]))).toBe(true);
  expect(usesData(createDoc('A', [createLayer('complication')]))).toBe(true);
});

it('has a picture for every kind of weather but the unknown one, and uses every picture', () => {
  const pictures = WEATHER_NAMES.map((_, code) => [weatherIcon(code, morning), weatherIcon(code, evening)]);
  expect(pictures[0]).toEqual([null, null]);
  expect(pictures[1]).toEqual(['sun', 'moon']);
  expect(pictures[14]).toEqual(['sunCloud', 'moonCloud']);
  expect(pictures[9]).toEqual(['thunder', 'thunder']);
  expect(new Set(pictures.slice(1).flat())).toEqual(new Set(WEATHER_ICONS));
  expect(Object.keys(WEATHER_PICTURES)).toHaveLength(WEATHER_NAMES.length - 1);
});

it('asks for version 2 of the format only while something that needs it is showing', () => {
  const version = (...layers: Layer[]) => formatVersion(createDoc('V', layers));
  const weather = { ...createLayer('data'), source: 'weather', view: 'picture' } as Layer;
  const pulse = { ...createLayer('complication'), provider: 'heartRate' } as Layer;
  expect(version(createLayer('data'), createLayer('complication'), createLayer('analogHands'))).toBe(1);
  expect(version(createLayer('text'), weather)).toBe(2);
  expect(version(pulse)).toBe(2);
  expect(version({ ...weather, visible: false })).toBe(1);
  expect(TEMPLATES.map((t) => formatVersion(t.build()))).toEqual(TEMPLATES.map(() => 1));
});

it('refuses a view its source cannot have', () => {
  const doc = createDoc('A', [{ ...createLayer('data'), source: 'ampm', view: 'ring' } as Layer]);
  expect(() => parseDoc(doc)).toThrow(/cannot be shown/);
  expect(parseDoc(createDoc('A', [createLayer('data')])).layers).toHaveLength(1);
});
