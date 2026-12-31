/**
 * The editor's design values, once. The client writes them out as CSS variables (`cssVariables`) and the 3D stage reads
 * its backdrop from them.
 *
 * The watch is the only thing on screen with colour. The interface is grey, and `accent`, the blue of a heat-blued
 * steel hand, marks what is selected or focused and nothing else (ADR-0003). The mark has a violet of its own.
 */
export type SchemeName = 'dark' | 'light';

export interface Scheme {
  /** The studio behind the watch: its edge, and the pool of light in the middle. */
  stage: string;
  stageLight: string;
  /** Docked panels and bars. */
  panel: string;
  /** Fields, and rows under the pointer. */
  field: string;
  fieldHover: string;
  /** Menus, popovers, dialogs and toasts. */
  raised: string;
  line: string;
  text: string;
  dim: string;
  accent: string;
  /** Text and icons on `accent`. */
  onAccent: string;
  /** Behind a selected row. */
  selected: string;
  /** Something to notice, such as an Always-On face near its limit. */
  warn: string;
  danger: string;
  ok: string;
}

export const SCHEMES: Record<SchemeName, Scheme> = {
  dark: {
    stage: '#17181a',
    stageLight: '#3a3c40',
    panel: '#222326',
    field: '#2d2f33',
    fieldHover: '#383a3f',
    raised: '#2a2c2f',
    line: '#36383c',
    text: '#f1f2f3',
    dim: '#abaeb4',
    accent: '#86a8ff',
    onAccent: '#0d1530',
    selected: '#2f3a57',
    warn: '#f0b454',
    danger: '#ff8f87',
    ok: '#8fcfa4',
  },
  light: {
    stage: '#c9cbcf',
    stageLight: '#f4f5f6',
    panel: '#f8f8f9',
    field: '#e9eaec',
    fieldHover: '#dcdee1',
    raised: '#ffffff',
    line: '#d7d9dc',
    text: '#1a1b1d',
    dim: '#575b62',
    accent: '#2148bf',
    onAccent: '#ffffff',
    selected: '#d9e2fb',
    warn: '#8a5300',
    danger: '#b3261e',
    ok: '#1d6b3a',
  },
};

/** `inner` is for what sits inside a control, such as the chosen part of a segmented one. */
export const RADIUS = { inner: 4, control: 6, row: 6, menu: 10, dialog: 14 } as const;

export const LAYOUT = { topBar: 48, left: 240, right: 280, bottomBar: 64, phone: 820 } as const;

export const FONT = "'Eight Mile Sans', system-ui, sans-serif";

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** `--wf-…` declarations for one scheme. */
export const cssVariables = (name: SchemeName) =>
  Object.entries(SCHEMES[name])
    .map(([k, v]) => `--wf-${kebab(k)}:${v};`)
    .join('');

/**
 * The whole variable sheet: dark by default, light under `data-theme='light'`. Radii grow by `--corner-scale`, which the
 * client sets where the browser draws continuous corners.
 */
export const styleSheet = () => {
  const sizes = [
    ...Object.entries(RADIUS).map(([k, v]) => `--wf-radius-${k}:calc(${v}px * var(--corner-scale, 1));`),
    ...Object.entries(LAYOUT).map(([k, v]) => `--wf-${kebab(k)}:${v}px;`),
  ].join('');
  return (
    `:root{color-scheme:dark;--wf-font:${FONT};${sizes}${cssVariables('dark')}}` +
    `:root[data-theme='light']{color-scheme:light;${cssVariables('light')}}`
  );
};

/** WCAG 2 contrast between two `#rrggbb` colours, from 1 to 21. */
export function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
