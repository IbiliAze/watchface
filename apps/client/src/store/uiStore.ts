import { DEFAULT_SAMPLE, type Sample } from '@watchface/face';
import { create } from 'zustand';
import { NO_GUIDES, type Guides } from '../render/edit';

export type Theme = 'dark' | 'light';
export type Panel = 'none' | 'templates' | 'library' | 'export' | 'shortcuts' | 'about';
export type Tab = 'layers' | 'design' | 'ambient';

interface UIState {
  selectedId: string | null;
  hoverId: string | null;
  /** The layer whose name is being typed in the list. */
  renamingId: string | null;
  ambient: boolean;
  exploded: boolean;
  /** Fixed preview time (ms since epoch) while scrubbing; null = live clock. */
  previewTime: number | null;
  timelapse: boolean;
  /** Stands in for the watch's live values. Never saved with a design. */
  sample: Sample;
  /** Which accent option is being previewed. */
  accentIndex: number;
  theme: Theme;
  /** Incremented to ask the camera to return to its home view. */
  cameraReset: number;
  /** Camera snaps face-on while the user drags on the face. */
  editing: boolean;
  /** Lines the layer being dragged has caught. */
  guides: Guides;
  /** The dialog that is open. */
  panel: Panel;
  leftOpen: boolean;
  rightOpen: boolean;
  /** The one panel a phone has room for. */
  tab: Tab;
  /** The person has moved a layer on the watch once, so the hint has done its job. */
  hintSeen: boolean;
  /** Saved faces waiting out their Undo before they are deleted. */
  deleting: string[];

  set: (p: Partial<Omit<UIState, 'set'>>) => void;
  select: (id: string | null) => void;
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage unavailable
  }
};

/** Keeps a small preference; without storage it lasts for this visit only. */
export const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

/** The person's own choice, else what their device asks for. */
const initialTheme = (): Theme => {
  const t = read('watchface.theme') ?? read('facet.theme');
  if (t === 'light' || t === 'dark') return t;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};

export const useUI = create<UIState>((set) => ({
  selectedId: null,
  hoverId: null,
  renamingId: null,
  ambient: false,
  exploded: false,
  previewTime: null,
  timelapse: false,
  sample: DEFAULT_SAMPLE,
  accentIndex: 0,
  theme: initialTheme(),
  cameraReset: 0,
  editing: false,
  guides: NO_GUIDES,
  panel: 'none',
  leftOpen: true,
  rightOpen: true,
  tab: 'layers',
  hintSeen: read('watchface.hintSeen') === '1',
  deleting: [],
  set: (p) => set(p),
  select: (id) => set({ selectedId: id }),
}));

export const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
