import { produce, type Draft } from 'immer';
import { create } from 'zustand';
import { createDoc, createLayer, uid, type Layer, type LayerKind, type WatchFaceDoc } from '@watchface/face';

const HISTORY_LIMIT = 100;
const COALESCE_MS = 900;

interface DesignState {
  doc: WatchFaceDoc;
  past: WatchFaceDoc[];
  future: WatchFaceDoc[];
  _lastKey: string | null;
  _lastAt: number;

  /**
   * Mutate the document. Edits sharing a `key` within a short window coalesce
   * into a single undo step (slider drags, on-face dragging).
   */
  update: (recipe: (d: Draft<WatchFaceDoc>) => void, key?: string) => void;
  updateLayer: (id: string, recipe: (l: Draft<Layer>) => void, key?: string) => void;
  load: (doc: WatchFaceDoc) => void;
  undo: () => void;
  redo: () => void;

  addLayer: (kind: LayerKind, over?: Partial<Layer>) => string;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => string | null;
  moveLayer: (id: string, toIndex: number) => void;
}

export const useDesign = create<DesignState>((set, get) => ({
  doc: createDoc(),
  past: [],
  future: [],
  _lastKey: null,
  _lastAt: 0,

  update: (recipe, key) => {
    const { doc, past, _lastKey, _lastAt } = get();
    const next = produce(doc, (d) => {
      recipe(d);
      d.updatedAt = Date.now();
    });
    if (next === doc) return;
    const now = performance.now();
    const coalesce = key != null && key === _lastKey && now - _lastAt < COALESCE_MS;
    set({
      doc: next,
      past: coalesce ? past : [...past, doc].slice(-HISTORY_LIMIT),
      future: [],
      _lastKey: key ?? null,
      _lastAt: now,
    });
  },

  updateLayer: (id, recipe, key) =>
    get().update((d) => {
      const l = d.layers.find((x) => x.id === id);
      if (l) recipe(l);
    }, key),

  load: (doc) => set({ doc, past: [], future: [], _lastKey: null }),

  undo: () => {
    const { past, doc, future } = get();
    if (!past.length) return;
    set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future], _lastKey: null });
  },
  redo: () => {
    const { past, doc, future } = get();
    if (!future.length) return;
    set({ doc: future[0], past: [...past, doc], future: future.slice(1), _lastKey: null });
  },

  addLayer: (kind, over) => {
    const layer = { ...createLayer(kind), ...over } as Layer;
    get().update((d) => {
      // Backgrounds go to the bottom, everything else on top.
      if (kind === 'background') d.layers.unshift(layer);
      else d.layers.push(layer);
    });
    return layer.id;
  },
  removeLayer: (id) => get().update((d) => void (d.layers = d.layers.filter((l) => l.id !== id))),
  duplicateLayer: (id) => {
    const src = get().doc.layers.find((l) => l.id === id);
    if (!src) return null;
    const copy = { ...structuredClone(src), id: uid(), name: `${src.name} copy`, x: src.x + 12, y: src.y + 12 } as Layer;
    get().update((d) => {
      const i = d.layers.findIndex((l) => l.id === id);
      d.layers.splice(i + 1, 0, copy);
    });
    return copy.id;
  },
  moveLayer: (id, toIndex) =>
    get().update((d) => {
      const from = d.layers.findIndex((l) => l.id === id);
      if (from < 0) return;
      const [l] = d.layers.splice(from, 1);
      d.layers.splice(Math.max(0, Math.min(toIndex, d.layers.length)), 0, l);
    }),
}));

export const selectLayer = (id: string | null) => (s: DesignState) => (id ? (s.doc.layers.find((l) => l.id === id) ?? null) : null);
