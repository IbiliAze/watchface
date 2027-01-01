import * as Tooltip from '@radix-ui/react-tooltip';
import { createDoc, createLayer, LAYER_LABELS, type LayerKind } from '@watchface/face';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { Inspector } from './Inspector';

const KINDS = Object.keys(LAYER_LABELS) as LayerKind[];
const show = (kind?: LayerKind) => {
  openDoc(createDoc('T', kind ? [createLayer(kind)] : []));
  if (kind) useUI.getState().select(useDesign.getState().doc.layers[0].id);
  render(
    <Tooltip.Provider>
      <Inspector />
    </Tooltip.Provider>,
  );
};
const layer = () => useDesign.getState().doc.layers[0];

it.each(KINDS)('shows the settings of a %s layer', async (kind) => {
  show(kind);
  expect(screen.getByRole('heading', { level: 2, name: LAYER_LABELS[kind] })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('switch', { name: 'Keep lit in Always-On' }));
  expect(layer().ambientVisible).toBe(createLayer(kind).ambientVisible === false);
});

it('types a position, keeps it on the face, and undoes it in one step', async () => {
  show('text');
  const x = screen.getByRole('textbox', { name: 'X' });
  await userEvent.clear(x);
  await userEvent.type(x, '999{Enter}');
  expect(layer().x).toBe(450);
  expect(x).toHaveValue('450');
  act(() => useDesign.getState().undo());
  expect(x).toHaveValue('225');
});

it('steps a number with the arrow keys and shows each step', async () => {
  show('text');
  const y = screen.getByRole('textbox', { name: 'Y' });
  await userEvent.type(y, '{ArrowUp}{Shift>}{ArrowUp}{/Shift}');
  expect(y).toHaveValue('161');
  await userEvent.tab();
  expect((layer() as { y: number }).y).toBe(161);
});

it('leaves a number alone when what was typed is not one', async () => {
  show('text');
  const y = screen.getByRole('textbox', { name: 'Y' });
  await userEvent.clear(y);
  await userEvent.type(y, 'abc{Enter}');
  expect(y).toHaveValue('150');
  expect(useDesign.getState().past).toHaveLength(0);
});

it('shows the watch when nothing is selected, and changes its model', async () => {
  show();
  await userEvent.click(screen.getByRole('radio', { name: 'Classic' }));
  await userEvent.click(screen.getByRole('button', { name: 'Gold case' }));
  expect(useDesign.getState().doc).toMatchObject({ device: 'classic', finish: 'gold' });
});

it('adds and removes accent colours, and never removes the last', async () => {
  show();
  const count = () => useDesign.getState().doc.accents.length;
  await userEvent.click(screen.getByRole('button', { name: 'Add an accent colour' }));
  expect(count()).toBe(6);
  for (let i = 0; i < 5; i++) await userEvent.click(screen.getByRole('button', { name: 'Remove this accent colour' }));
  expect(count()).toBe(1);
  expect(screen.queryByRole('button', { name: 'Remove this accent colour' })).toBeNull();
});

it('hides the title of a complication', async () => {
  show('complication');
  await userEvent.click(screen.getByRole('switch', { name: 'Title' }));
  expect(layer()).toMatchObject({ showTitle: false });
});

it('turns a rectangle into an outline, and then offers the thickness of its line', async () => {
  show('shape');
  await userEvent.click(screen.getByRole('radio', { name: 'Rect' }));
  expect(screen.queryByRole('slider', { name: 'Stroke' })).toBeNull();
  await userEvent.click(screen.getByRole('switch', { name: 'Outline only' }));
  expect(layer()).toMatchObject({ shape: 'rect', outline: true });
  expect(screen.getByRole('slider', { name: 'Stroke' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('radio', { name: 'Arc' }));
  expect(screen.queryByRole('switch', { name: 'Outline only' })).toBeNull();
});

it('chooses the main hours from a list or one by one, and then sizes the others', async () => {
  show('indices');
  const sets = screen.getByRole('combobox', { name: 'Main hours' });
  expect(screen.queryByRole('slider', { name: 'Size of the other hours' })).toBeNull();
  await userEvent.selectOptions(sets, '12, 3, 6 and 9');
  expect(layer()).toMatchObject({ hours: [3, 6, 9, 12] });
  expect(screen.getByRole('slider', { name: 'Size of the other hours' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Hour 9' }));
  expect(sets).toHaveDisplayValue('12, 3 and 6');
  await userEvent.click(screen.getByRole('button', { name: 'Hour 1' }));
  expect(layer()).toMatchObject({ hours: [1, 3, 6, 12] });
  expect(sets).toHaveDisplayValue('Your own');
});

it('gives a hand’s tail a colour of its own, and takes it away again', async () => {
  show('analogHands');
  const own = screen.getByRole('switch', { name: 'A colour of its own for the tail' });
  await userEvent.click(own);
  expect(layer()).toMatchObject({ hour: { color: '#f4f4f6', tailColor: 'accent' } });
  await userEvent.click(own);
  expect((layer() as { hour: { tailColor?: string } }).hour.tailColor).toBeUndefined();
});

it('makes the second hand tick, tick finely or move smoothly, in one undo step', async () => {
  show('analogHands');
  const movement = screen.getByRole('combobox', { name: 'Movement of the second hand' });
  expect(movement).toHaveDisplayValue('Smooth');
  await userEvent.selectOptions(movement, 'Fine ticking');
  expect(layer()).toMatchObject({ sweep: true, sweepRate: 5 });
  await userEvent.selectOptions(movement, 'Ticking');
  expect(layer()).toMatchObject({ sweep: false });
  expect(useDesign.getState().past).toHaveLength(2);
});

it('offers corners only for hands that have them', async () => {
  show('analogHands');
  expect(screen.getByRole('slider', { name: 'Corner radius' })).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hand style' }), 'Leaf');
  expect(layer()).toMatchObject({ hour: { shape: 'leaf' } });
  expect(screen.queryByRole('slider', { name: 'Corner radius' })).toBeNull();
});
