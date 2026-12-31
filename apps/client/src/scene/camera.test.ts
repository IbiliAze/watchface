import { expect, it } from 'vitest';
import { fitDistance } from './camera';

it('stands at one distance on any wide stage, set by its height', () => {
  expect(fitDistance(1.2)).toBe(fitDistance(3));
});

it('steps back as a stage gets narrower, so the case never runs off the sides', () => {
  expect(fitDistance(0.5)).toBeGreaterThan(fitDistance(0.8));
  for (const aspect of [0.4, 0.6, 1, 2]) expect(fitDistance(aspect) * Math.tan(Math.PI / 12) * aspect).toBeGreaterThanOrEqual(1.62 - 1e-9);
});
