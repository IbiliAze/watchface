import { expect, it } from 'vitest';
import { litShare } from './lit';

const picture = (size: number, on: (x: number, y: number) => number) => {
  const d = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) d[(y * size + x) * 4 + 1] = on(x, y);
  return d;
};

it('counts the lit share of the round screen, not of its square', () => {
  expect(
    litShare(
      picture(40, () => 255),
      40,
    ),
  ).toBe(100);
  expect(
    litShare(
      picture(40, () => 0),
      40,
    ),
  ).toBe(0);
  expect(
    litShare(
      picture(40, (x) => (x < 20 ? 255 : 0)),
      40,
    ),
  ).toBe(50);
  // Corners are outside the glass.
  expect(
    litShare(
      picture(40, (x, y) => (x < 3 && y < 3 ? 255 : 0)),
      40,
    ),
  ).toBe(0);
});

it('takes near-black as off', () => {
  expect(
    litShare(
      picture(20, () => 20),
      20,
    ),
  ).toBe(0);
});
