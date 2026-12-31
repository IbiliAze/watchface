import { globSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const sheets = globSync('src/**/*.css').map((file) => ({ file, css: readFileSync(file, 'utf8') }));
const corners = sheets.find((s) => s.file.endsWith('corners.css'))!.css;

it('grows the radii only where the browser draws the shape', () => {
  expect(corners).toMatch(/:root \{\s*--corner-scale: 1;\s*\}/);
  expect(corners).toMatch(/@supports \(corner-shape: superellipse\(1\.4\)\) \{\s*:root \{\s*--corner-scale: 1\.25;/);
  expect(corners).toMatch(/:where\(:root body \*\) \{\s*corner-shape: superellipse\(1\.4\);/);
});

it('sets the scale in one place', () => {
  expect(sheets.filter((s) => s.css.includes('--corner-scale:')).map((s) => s.file)).toEqual(['src/theme/corners.css']);
});

it('draws every corner from a radius token, or as a round one', () => {
  const rules = sheets.flatMap(({ file, css }) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*border-radius:[^{}]*)\}/g)].map((m) => ({ file, rule: m[1].trim(), body: m[2] })),
  );
  expect(rules.length).toBeGreaterThan(20);
  const loose = rules.filter((r) => !r.body.includes('border-radius: var(--wf-radius-') && !r.body.includes('corner-shape: round'));
  expect(loose.map((r) => `${r.file} ${r.rule}`)).toEqual([]);
});
