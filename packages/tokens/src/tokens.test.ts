import { describe, expect, it } from 'vitest';
import { contrast, SCHEMES, styleSheet, type SchemeName } from './tokens';

describe.each(Object.keys(SCHEMES) as SchemeName[])('%s scheme', (name) => {
  const s = SCHEMES[name];
  const grounds = ['panel', 'field', 'fieldHover', 'raised', 'selected'] as const;

  it.each(grounds)('text, dim text and the accent read on %s (WCAG AA, 4.5:1)', (ground) => {
    for (const ink of ['text', 'dim', 'accent'] as const)
      expect(contrast(s[ink], s[ground]), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['panel', 'raised'] as const)('signals read on %s', (ground) => {
    for (const ink of ['warn', 'danger', 'ok'] as const)
      expect(contrast(s[ink], s[ground]), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
  it('text on the accent, and the inverted main button, read', () => {
    expect(contrast(s.onAccent, s.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(s.panel, s.text)).toBeGreaterThanOrEqual(4.5);
  });
});

it('measures contrast as WCAG does', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
});

it('writes both schemes as variables', () => {
  expect(styleSheet()).toContain('--wf-stage-light:#3a3c40;');
  expect(styleSheet()).toContain(":root[data-theme='light']{color-scheme:light;--wf-stage:#c9cbcf;");
  expect(styleSheet()).toContain('--wf-radius-menu:calc(10px * var(--corner-scale, 1));');
});
