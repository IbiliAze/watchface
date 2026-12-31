import * as Tooltip from '@radix-ui/react-tooltip';
import { createDoc } from '@watchface/face';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clear } from 'idb-keyval';
import { beforeEach, expect, it, vi } from 'vitest';
import { useDesign } from '../../store/designStore';
import { listDocs, saveDoc } from '../../store/persistence';
import { useUI, type Panel } from '../../store/uiStore';
import { Dialogs } from './Dialogs';

vi.mock('../../export/exportZip', () => ({
  planExport: () => ({ jobs: [], fonts: ['inter'], warnings: ['“Steps” skipped'], complicationCount: 1 }),
  exportWatchFace: vi.fn().mockRejectedValueOnce(new Error('disk full')).mockResolvedValue({ filename: 'pulse-wff.zip' }),
}));

const show = (panel: Panel) => {
  useUI.setState({ panel, deleting: [] });
  render(
    <Tooltip.Provider>
      <Dialogs />
    </Tooltip.Provider>,
  );
};

beforeEach(() => clear());

it('starts a new face from a template and closes', async () => {
  show('templates');
  await userEvent.click(screen.getByRole('button', { name: /Pulse/ }));
  expect(useDesign.getState().doc.name).toBe('Pulse');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('opens a saved face, and deletes one with a way back', async () => {
  await saveDoc(createDoc('First'));
  await saveDoc(createDoc('Second'));
  show('library');
  await userEvent.click(await screen.findByRole('button', { name: 'Delete First' }));
  expect(screen.queryByRole('button', { name: 'Delete First' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(await screen.findByRole('button', { name: 'Delete First' })).toBeInTheDocument();
  expect(await listDocs()).toHaveLength(2);
  await userEvent.click(screen.getByRole('button', { name: /^Second/ }));
  await waitFor(() => expect(useDesign.getState().doc.name).toBe('Second'));
});

it('says what an export holds, what went wrong, and when it is done', async () => {
  useDesign.getState().load(createDoc('Pulse'));
  show('export');
  expect(screen.getByText('3 layers will show')).toBeInTheDocument();
  expect(screen.getByText('“Steps” skipped')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Download project' }));
  expect(await screen.findByText(/disk full/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Download project' }));
  expect(await screen.findByText(/Downloaded pulse-wff.zip/)).toBeInTheDocument();
});

it('will not export a face with nothing on it', () => {
  useDesign.getState().load(createDoc('Empty', []));
  show('export');
  expect(screen.getByRole('button', { name: 'Download project' })).toBeDisabled();
});

it.each([
  ['shortcuts', 'Shortcuts'],
  ['about', 'Watchface'],
] as const)('opens and closes %s with Escape', async (panel, title) => {
  show(panel);
  expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
});
