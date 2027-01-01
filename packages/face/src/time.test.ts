import { describe, expect, it } from 'vitest';
import { DEFAULT_SAMPLE } from './data';
import { cssFont, FONTS, fontById } from './fonts';
import { complicationText, handColors, handCorner, handExtent, isHollow, linearEndpoints, ringText, strokeBox } from './geometry';
import { complicationPreview, DATE_FORMATS, formatDate, formatTime, handAngles, PROVIDERS, secondRate } from './time';

/** Monday 9 November 2026, 22:08:30.500. */
const night = new Date(2026, 10, 9, 22, 8, 30, 500);
const midnight = new Date(2026, 10, 9, 0, 5, 7);

describe('the time', () => {
  it('reads in 24 and 12 hours', () => {
    expect(formatTime(night, true, false)).toBe('22:08');
    expect(formatTime(night, false, true)).toBe('10:08:30');
    expect(formatTime(midnight, true, false)).toBe('00:05');
    expect(formatTime(midnight, false, false)).toBe('12:05');
  });
  it('turns the hands, and only a sweeping one between seconds', () => {
    expect(handAngles(night, secondRate({ sweep: false, sweepRate: 15 })).second).toBe(180);
    // Half way through the second: two of five steps, or seven of fifteen.
    expect(handAngles(night, secondRate({ sweep: true, sweepRate: 5 })).second).toBeCloseTo(182.4);
    expect(handAngles(night, secondRate({ sweep: true, sweepRate: 15 })).second).toBeCloseTo(182.8);
    expect(handAngles(midnight, 1).hour).toBeCloseTo(2.56, 1);
  });
  it('writes the date in every format offered', () => {
    expect(DATE_FORMATS.map((f) => formatDate(night, f.id))).toEqual(['9', 'Mon 9', 'Monday', '9 Nov', 'Nov 9', 'Mon 9 Nov']);
  });
});

describe('complication previews', () => {
  it('has something to show for every provider', () => {
    expect(PROVIDERS.map((p) => complicationPreview(p.id, night).text)).toEqual(['84%', '6,240', '16:42', '9', '14:30', '72']);
  });
  it('follows the sample battery and steps', () => {
    const sample = { ...DEFAULT_SAMPLE, battery: 5, steps: 12345 };
    expect(complicationPreview('battery', night, sample)).toMatchObject({ text: '5%', progress: 0.05 });
    expect(complicationPreview('steps', night, sample).text).toBe('12,345');
  });
});

describe('geometry', () => {
  it('runs a gradient from edge to edge at any angle', () => {
    const up = linearEndpoints(0);
    expect([up.x0, up.y0, up.x1, up.y1].map(Math.round)).toEqual([-0, 225, 0, -225]);
    const right = linearEndpoints(90);
    expect(right.x0).toBeCloseTo(-225);
    expect(right.x1).toBeCloseTo(225);
    // Corner to corner on the diagonal.
    expect(linearEndpoints(135).x1).toBeCloseTo(225);
    expect(linearEndpoints(135).y1).toBeCloseTo(225);
  });
  it('centres a ring’s value when it has no caption', () => {
    expect(ringText({ width: 100, caption: '' })).toEqual({ value: { size: 24, dy: 0 }, caption: null });
    const both = ringText({ width: 100, caption: 'STEPS' });
    expect(both.caption!.dy).toBeLessThan(both.value.dy);
  });
  const hand = { shape: 'baton', color: '#ffffff', length: 100, width: 20, tail: 20 } as const;
  it('gives each hand its own corners until the person sets them, and no more than fit', () => {
    expect(handCorner(hand)).toBe(6);
    expect(handCorner({ ...hand, shape: 'sword' })).toBe(0);
    expect(handCorner({ ...hand, corner: 2 })).toBe(2);
    expect(handCorner({ ...hand, corner: 15, width: 4 })).toBe(2);
  });
  it('knows how far each hand reaches past its width', () => {
    expect(handExtent(hand)).toEqual({ half: 10, below: 20 });
    expect(handExtent({ ...hand, shape: 'needle', width: 4 })).toEqual({ half: 7.2, below: 22.2 });
    expect(handExtent({ ...hand, shape: 'needle', width: 4, tail: 5 })).toEqual({ half: 2, below: 5 });
    expect(handExtent({ ...hand, shape: 'arrow' }).half).toBe(18);
    expect(handExtent({ ...hand, shape: 'pomme' }).half).toBe(18);
  });
  it('has one colour for a hand, unless it has a tail with its own', () => {
    expect(handColors(hand)).toEqual(['#ffffff', '#ffffff']);
    expect(handColors({ ...hand, tailColor: 'accent' })).toEqual(['#ffffff', 'accent']);
    expect(handColors({ ...hand, tailColor: 'accent', tail: 0 })).toEqual(['#ffffff', '#ffffff']);
  });
  it('keeps a hollow shape’s line inside its box', () => {
    const box = { width: 100, height: 60, strokeWidth: 10, cornerRadius: 12 };
    expect(strokeBox(box)).toEqual({ thickness: 10, inset: 5, width: 90, height: 50, radius: 7 });
    expect(strokeBox({ ...box, cornerRadius: 2 }).radius).toBe(0);
    expect(isHollow({ shape: 'arc', outline: false })).toBe(true);
    expect(isHollow({ shape: 'rect', outline: false })).toBe(false);
  });
  it('thins a line that is too thick for its shape', () => {
    const tiny = strokeBox({ width: 30, height: 2, strokeWidth: 40, cornerRadius: 0 });
    expect(tiny.thickness).toBe(1);
    expect(Math.min(tiny.width, tiny.height)).toBeGreaterThan(0);
  });
  it('centres a complication’s value when its title is hidden', () => {
    expect(complicationText({ size: 100, showTitle: false })).toEqual({ value: { size: 24, dy: 0 }, caption: null });
    expect(complicationText({ size: 100, showTitle: true }).caption).toEqual({ size: 13, dy: -16 });
  });
});

it('names a font for the canvas, and falls back to the first for one it does not know', () => {
  expect(cssFont('orbitron', 40, 700)).toBe('700 40px "WF Orbitron", sans-serif');
  expect(cssFont('inter', 12)).toMatch(/^400 12px/);
  expect(fontById('gone' as never)).toBe(FONTS[0]);
});
