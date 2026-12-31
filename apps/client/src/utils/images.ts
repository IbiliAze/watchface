import { useDesign } from '../store/designStore';
import { useToasts } from '../store/toastStore';
import { useUI } from '../store/uiStore';

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Reads an image file into a data URL, downscaled so designs stay light. */
export async function readImage(file: File, max = 900): Promise<{ src: string; w: number; h: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return { src: c.toDataURL('image/png'), w: c.width, h: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Adds each image as a layer and selects the last one. */
export async function addImages(files: Iterable<File>) {
  for (const f of files) {
    try {
      if (!IMAGE_TYPES.includes(f.type)) throw new Error('type');
      const { src, w, h } = await readImage(f);
      const s = Math.min(1, 220 / Math.max(w, h));
      const over = { src, width: Math.round(w * s), height: Math.round(h * s), name: f.name.replace(/\.[^.]+$/, '') };
      useUI.getState().select(useDesign.getState().addLayer('image', over));
    } catch {
      useToasts.getState().show({ text: `“${f.name}” could not be added. Use a PNG, JPEG or WebP image.` });
    }
  }
}
