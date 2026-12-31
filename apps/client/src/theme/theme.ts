import { styleSheet } from '@watchface/tokens';
import './global.css';
import './corners.css';

const STYLE_ID = 'wf-tokens';

/** Writes the design's values into the page as CSS variables. Call before the first render. */
export function installTheme(doc: Document = document) {
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement('style');
  el.id = STYLE_ID;
  el.textContent = styleSheet();
  doc.head.prepend(el);
}
