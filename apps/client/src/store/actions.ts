import { COMPLICATION_RING_RATIO, createLayer, type ComplicationLayer, type DataLayer, type WatchFaceDoc } from '@watchface/face';
import { useDesign } from './designStore';
import { copyDoc, deleteDoc, type DocMeta } from './persistence';
import { useToasts } from './toastStore';
import { useUI } from './uiStore';

/** Opens a face in the editor, from any dialog. Autosave stores it. */
export function openDoc(doc: WatchFaceDoc) {
  useDesign.getState().load(doc);
  useUI.getState().set({ selectedId: null, hoverId: null, accentIndex: 0, ambient: false, exploded: false, panel: 'none' });
}

export function copyOpenDoc() {
  const copy = copyDoc(useDesign.getState().doc);
  openDoc(copy);
  useToasts.getState().show({ text: `Now editing “${copy.name}”` });
}

/**
 * Takes a saved face off the list at once and deletes it when its toast closes. Until then Undo brings it back, and so
 * does closing the page.
 */
export function deleteWithUndo(meta: Pick<DocMeta, 'id' | 'name'>) {
  const { set, deleting } = useUI.getState();
  const keep = () => set({ deleting: useUI.getState().deleting.filter((id) => id !== meta.id) });
  set({ deleting: [...deleting, meta.id] });
  useToasts.getState().show({
    text: `Deleted “${meta.name}”`,
    action: { label: 'Undo', run: keep },
    onClose: () => void deleteDoc(meta.id).then(keep),
  });
}

/** Swaps a Steps complication for a ring the face fills by itself, in the same place and colours. One undo step. */
export function makeLiveRing({ id, size, ringColor, trackColor, textColor, font, ...from }: ComplicationLayer) {
  const { x, y, rotation, scale, opacity, name, visible, locked, ambientVisible } = from;
  const ring: DataLayer = {
    ...(createLayer('data') as DataLayer),
    ...{ id, x, y, rotation, scale, opacity, name, visible, locked, ambientVisible },
    width: size,
    thickness: Math.max(3, Math.round(size * COMPLICATION_RING_RATIO)),
    color: ringColor,
    ...{ trackColor, textColor, font },
  };
  useDesign.getState().update((d) => {
    const i = d.layers.findIndex((l) => l.id === id);
    if (i >= 0) d.layers[i] = ring;
  });
}
