import { createDoc } from '@watchface/face';
import { clear } from 'idb-keyval';
import { beforeEach, expect, it, vi } from 'vitest';
import { deleteWithUndo, openDoc } from './actions';
import { useDesign } from './designStore';
import { listDocs, saveDoc } from './persistence';
import { useToasts } from './toastStore';
import { useUI } from './uiStore';

const names = async () => (await listDocs()).map((d) => d.name);
const toast = () => useToasts.getState().toasts[0];

beforeEach(async () => {
  await clear();
  useToasts.setState({ toasts: [] });
  useUI.setState({ deleting: [] });
  await saveDoc(createDoc('Pulse'));
});

it('hides a deleted face at once but keeps it until the toast closes', async () => {
  const [meta] = await listDocs();
  deleteWithUndo(meta);
  expect(useUI.getState().deleting).toEqual([meta.id]);
  expect(await names()).toEqual(['Pulse']);
  useToasts.getState().close(toast().id);
  await vi.waitFor(async () => expect(await names()).toEqual([]));
  await vi.waitFor(() => expect(useUI.getState().deleting).toEqual([]));
});

it('brings a deleted face back with Undo', async () => {
  const [meta] = await listDocs();
  deleteWithUndo(meta);
  useToasts.getState().act(toast().id);
  expect(useUI.getState().deleting).toEqual([]);
  expect(useToasts.getState().toasts).toEqual([]);
  expect(await names()).toEqual(['Pulse']);
});

it('opens a face with nothing selected and no old undo steps', () => {
  useDesign.getState().addLayer('text');
  useUI.setState({ selectedId: 'x', panel: 'library', accentIndex: 3 });
  const doc = createDoc('Next');
  openDoc(doc);
  expect(useDesign.getState()).toMatchObject({ doc, past: [], future: [] });
  expect(useUI.getState()).toMatchObject({ selectedId: null, panel: 'none', accentIndex: 0 });
});
