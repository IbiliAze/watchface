import * as Tooltip from '@radix-ui/react-tooltip';
import { TEMPLATES } from '@watchface/face';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { LayersPanel } from './LayersPanel';

const layers = () => useDesign.getState().doc.layers;
const show = () =>
  render(
    <Tooltip.Provider>
      <LayersPanel />
    </Tooltip.Provider>,
  );

beforeEach(() => openDoc(TEMPLATES[0].build()));

it('lists the top layer first', () => {
  show();
  const names = screen.getAllByRole('listitem').map((li) => li.textContent);
  expect(names).toEqual(['Analog hands', 'Date', 'Indices', 'Background']);
});

it('selects, hides and locks a layer', async () => {
  show();
  await userEvent.click(screen.getByRole('button', { name: 'Date' }));
  const date = () => layers().find((l) => l.kind === 'date')!;
  expect(useUI.getState().selectedId).toBe(date().id);
  await userEvent.click(screen.getByRole('button', { name: 'Hide Date' }));
  await userEvent.click(screen.getByRole('button', { name: 'Lock Date' }));
  expect(date()).toMatchObject({ visible: false, locked: true });
  expect(screen.getByRole('button', { name: 'Show Date' })).toBeInTheDocument();
});

it('renames a layer on double-click, and Escape leaves the name alone', async () => {
  show();
  const names = () => layers().map((l) => l.name);
  // The old name is selected, so typing replaces it.
  await userEvent.dblClick(screen.getByRole('button', { name: 'Date' }));
  await userEvent.keyboard('Today{Enter}');
  expect(names()).toContain('Today');
  await userEvent.dblClick(screen.getByRole('button', { name: 'Today' }));
  await userEvent.keyboard('Nope{Escape}');
  expect(names()).toContain('Today');
  expect(names()).not.toContain('Nope');
});

const more = async (layer: string, item: string) => {
  await userEvent.click(screen.getByRole('button', { name: `More for ${layer}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: new RegExp(`^${item}`) }));
};

it('renames a layer from its menu', async () => {
  show();
  await more('Date', 'Rename');
  expect(await screen.findByRole('textbox', { name: 'Layer name' })).toHaveFocus();
  // The menu is gone by now, and must not have taken the focus back.
  await vi.waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  await userEvent.keyboard('Today{Enter}');
  expect(layers().map((l) => l.name)).toContain('Today');
});

it('moves a layer through the stack from its menu, one undo step each', async () => {
  show();
  const kinds = () => layers().map((l) => l.kind);
  expect(kinds()).toEqual(['background', 'indices', 'date', 'analogHands']);
  await more('Date', 'Bring to front');
  expect(kinds()).toEqual(['background', 'indices', 'analogHands', 'date']);
  await more('Date', 'Send backward');
  expect(kinds()).toEqual(['background', 'indices', 'date', 'analogHands']);
  await more('Date', 'Send to back');
  expect(kinds()).toEqual(['date', 'background', 'indices', 'analogHands']);
  await more('Date', 'Bring forward');
  expect(kinds()).toEqual(['background', 'date', 'indices', 'analogHands']);
  expect(useDesign.getState().past).toHaveLength(4);
});

it('does not offer a move that would change nothing', async () => {
  show();
  await userEvent.click(screen.getByRole('button', { name: 'More for Analog hands' }));
  expect(await screen.findByRole('menuitem', { name: /^Bring to front/ })).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('menuitem', { name: /^Bring forward/ })).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('menuitem', { name: /^Send backward/ })).not.toHaveAttribute('aria-disabled');
});

it('adds a layer from the menu and selects it', async () => {
  show();
  await userEvent.click(screen.getByRole('button', { name: 'Add a layer' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Text' }));
  expect(layers().at(-1)).toMatchObject({ kind: 'text', id: useUI.getState().selectedId });
});

it('shows the images a face uses', () => {
  useDesign.getState().addLayer('image', { src: 'data:image/png;base64,AAAA', name: 'Logo' });
  show();
  expect(screen.getAllByRole('button', { name: 'Logo' })).toHaveLength(2);
});
