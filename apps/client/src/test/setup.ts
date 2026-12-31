import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(cleanup);

// What jsdom leaves out and Radix or the panels ask for.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  // framer-motion still asks for the old names.
  addListener: vi.fn(),
  removeListener: vi.fn(),
})) as never;
// No canvas either: pictures of faces are checked in a real browser.
vi.mock('../utils/thumbnail', () => ({ thumbnail: () => 'data:image/png;base64,AAAA' }));
vi.mock('../render/lit', async (original) => ({
  ...(await original<object>()),
  litPixels: () => ({ percent: 21, most: { id: 'x', name: 'Rings' } }),
}));
