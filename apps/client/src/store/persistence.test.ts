import { createDoc, packageIdFrom } from '@watchface/face';
import { clear, get, set } from 'idb-keyval';
import { beforeEach, describe, expect, it } from 'vitest';
import { adoptOldStorage, copyDoc, importDesignFile, listDocs, loadDoc, loadLastDoc, saveDoc } from './persistence';

const file = (doc: unknown) => ({ text: async () => JSON.stringify(doc) }) as File;

beforeEach(() => clear());

describe('faces saved when the app was called Facet', () => {
  it('are copied across once, and the originals stay', async () => {
    const { packageId: _, ...rest } = createDoc('Old');
    const old = { ...rest, version: 1 };
    await set(`facet.doc.${old.id}`, old);
    await set('facet.index', [{ id: old.id, name: 'Old', updatedAt: 1 }]);
    await set('facet.last', old.id);
    await adoptOldStorage();
    expect((await listDocs()).map((d) => d.name)).toEqual(['Old']);
    expect((await loadLastDoc())?.packageId).toBe(packageIdFrom(old.id));
    expect(await get('facet.index')).toBeTruthy();
  });

  it('never overwrite faces already saved under the new name', async () => {
    const now = createDoc('New');
    await saveDoc(now);
    await set('facet.index', [{ id: 'x', name: 'Old', updatedAt: 1 }]);
    await adoptOldStorage();
    expect((await listDocs()).map((d) => d.name)).toEqual(['New']);
  });
});

describe('design files', () => {
  it('keep their application id, so an export still updates the face on the watch', async () => {
    const doc = createDoc('Shared');
    const opened = await importDesignFile(file(doc));
    expect(opened.packageId).toBe(doc.packageId);
    expect(opened.id).not.toBe(doc.id);
  });

  it('get a new application id when a face here already has it', async () => {
    const doc = createDoc('Mine');
    await saveDoc(doc);
    expect((await importDesignFile(file(doc))).packageId).not.toBe(doc.packageId);
  });

  it('are refused when they are something else', async () => {
    await expect(importDesignFile(file({ hello: 1 }))).rejects.toThrow();
  });
});

it('a copy is a face of its own', async () => {
  const doc = createDoc('Pulse');
  const copy = copyDoc(doc);
  expect(copy.name).toBe('Pulse copy');
  expect(copy.id).not.toBe(doc.id);
  expect(copy.packageId).not.toBe(doc.packageId);
  await saveDoc(copy);
  expect(await loadDoc(copy.id)).toEqual(copy);
});
