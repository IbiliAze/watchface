import { useDesign } from '../store/designStore';

/** Sets one field of a layer; edits to the same field in quick succession are one undo step. */
export function useSetter(id: string) {
  const updateLayer = useDesign((s) => s.updateLayer);
  return (key: string, value: unknown) =>
    updateLayer(id, (l) => void ((l as unknown as Record<string, unknown>)[key] = value), `${id}:${key}`);
}
