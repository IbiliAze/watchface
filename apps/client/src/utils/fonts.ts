import { FONTS } from '@watchface/face';

let loading: Promise<void> | null = null;

/** Registers the bundled fonts with the document so canvas text uses the exact export fonts. */
export function loadFonts(): Promise<void> {
  if (loading) return loading;
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return Promise.resolve();
  loading = Promise.all(
    FONTS.map(async (f) => {
      try {
        const face = new FontFace(f.family, `url(${f.file})`, { weight: '100 900' });
        await face.load();
        document.fonts.add(face);
      } catch (err) {
        console.warn('Font failed to load', f.id, err);
      }
    }),
  ).then(() => undefined);
  return loading;
}
