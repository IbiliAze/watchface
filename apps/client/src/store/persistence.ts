import { del, get, keys, set } from 'idb-keyval';
import { newPackageId, parseDoc, uid, type WatchFaceDoc } from '@watchface/face';
import { useDesign } from './designStore';

const INDEX_KEY = 'watchface.index';
const LAST_KEY = 'watchface.last';
const docKey = (id: string) => `watchface.doc.${id}`;

export interface DocMeta {
  id: string;
  name: string;
  updatedAt: number;
  thumb?: string;
}

/**
 * The app was called Facet until 0.2.0 and kept its faces under that name. Copies them to the new keys the first time;
 * the old entries stay, so nothing is lost if the copy is cut short.
 */
export async function adoptOldStorage() {
  try {
    if (await get(INDEX_KEY)) return;
    const old = (await keys<string>()).filter((k) => typeof k === 'string' && k.startsWith('facet.'));
    // The index goes last: it is what says the copy is complete.
    old.sort((a, b) => Number(a === 'facet.index') - Number(b === 'facet.index'));
    for (const k of old) await set(k.replace('facet.', 'watchface.'), await get(k));
  } catch (err) {
    console.warn('Could not read faces saved by an older version', err);
  }
}

export async function listDocs(): Promise<DocMeta[]> {
  try {
    return ((await get<DocMeta[]>(INDEX_KEY)) ?? []).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function saveDoc(doc: WatchFaceDoc, thumb?: string) {
  try {
    await set(docKey(doc.id), doc);
    const index = (await get<DocMeta[]>(INDEX_KEY)) ?? [];
    const meta: DocMeta = {
      id: doc.id,
      name: doc.name,
      updatedAt: doc.updatedAt,
      thumb: thumb ?? index.find((m) => m.id === doc.id)?.thumb,
    };
    await set(INDEX_KEY, [meta, ...index.filter((m) => m.id !== doc.id)]);
    await set(LAST_KEY, doc.id);
  } catch (err) {
    console.warn('Autosave failed', err);
  }
}

export async function loadDoc(id: string): Promise<WatchFaceDoc | null> {
  try {
    const raw = await get(docKey(id));
    return raw ? parseDoc(raw) : null;
  } catch (err) {
    console.warn('Could not load design', id, err);
    return null;
  }
}

export async function loadLastDoc() {
  try {
    const id = await get<string>(LAST_KEY);
    return id ? loadDoc(id) : null;
  } catch {
    return null;
  }
}

export async function deleteDoc(id: string) {
  await del(docKey(id));
  const index = (await get<DocMeta[]>(INDEX_KEY)) ?? [];
  await set(
    INDEX_KEY,
    index.filter((m) => m.id !== id),
  );
}

/** Debounced autosave of the open design. Returns an unsubscribe function. */
export function startAutosave(makeThumb?: () => string | undefined) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return useDesign.subscribe((s, prev) => {
    if (s.doc === prev.doc) return;
    clearTimeout(timer);
    timer = setTimeout(() => saveDoc(s.doc, makeThumb?.()), 700);
  });
}

/* ------------------------------ file import/export ------------------------------ */

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'watchface';

export function exportDesignFile(doc: WatchFaceDoc) {
  downloadBlob(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), `${slug(doc.name)}.wfd.json`);
}

/**
 * Opens a design file as a face of its own here. It keeps its application id, so an export still updates the face on the
 * watch, unless a face saved here already has that id: two faces with one id would replace each other when installed.
 */
export async function importDesignFile(file: File): Promise<WatchFaceDoc> {
  const doc = parseDoc(JSON.parse(await file.text()));
  const saved = await Promise.all((await listDocs()).map((m) => loadDoc(m.id)));
  const taken = saved.some((d) => d?.packageId === doc.packageId);
  return { ...doc, id: uid(), packageId: taken ? newPackageId() : doc.packageId };
}

/** The same design as a new face, with an application id of its own. */
export const copyDoc = (doc: WatchFaceDoc): WatchFaceDoc => ({
  ...doc,
  id: uid(),
  packageId: newPackageId(),
  name: `${doc.name} copy`.slice(0, 40),
  updatedAt: Date.now(),
});
