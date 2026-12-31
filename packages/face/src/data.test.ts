import { describe, expect, it } from 'vitest';
import { dataProgress, dataText, DEFAULT_SAMPLE, moonShape, SOURCES, usesData } from './data';
import { createDoc, createLayer } from './defaults';
import { parseDoc } from './schema';
import type { DataSource, Layer } from './types';

const morning = new Date(2026, 0, 1, 9, 0);
const evening = new Date(2026, 0, 1, 21, 0);

describe('live values', () => {
  it('reads as the watch shows them', () => {
    const shown = (Object.keys(SOURCES) as DataSource[]).map((s) => dataText(s, DEFAULT_SAMPLE, morning));
    expect(shown).toEqual(['6240', '10000', '84%', '3', 'Waxing Gibbous', 'AM']);
    expect(dataText('ampm', DEFAULT_SAMPLE, evening)).toBe('PM');
    expect(dataText('moon', { ...DEFAULT_SAMPLE, moon: 99 }, morning)).toBe('New Moon');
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

it('refuses a view its source cannot have', () => {
  const doc = createDoc('A', [{ ...createLayer('data'), source: 'ampm', view: 'ring' } as Layer]);
  expect(() => parseDoc(doc)).toThrow(/cannot be shown/);
  expect(parseDoc(createDoc('A', [createLayer('data')])).layers).toHaveLength(1);
});
