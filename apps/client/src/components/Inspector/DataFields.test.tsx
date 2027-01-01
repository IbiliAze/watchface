import * as Tooltip from '@radix-ui/react-tooltip';
import { createDoc, createLayer, parseDoc, SOURCES, type DataSource, type Layer } from '@watchface/face';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { Inspector } from './Inspector';

const show = (layer: Layer) => {
  openDoc(createDoc('T', [layer]));
  useUI.getState().select(layer.id);
  render(
    <Tooltip.Provider>
      <Inspector />
    </Tooltip.Provider>,
  );
};
const layer = () => useDesign.getState().doc.layers[0];

it.each(Object.keys(SOURCES) as DataSource[])('shows %s in a way it can be shown', async (source) => {
  show(createLayer('data'));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Live value' }), source);
  expect(layer()).toMatchObject({ source, name: SOURCES[source].label, caption: SOURCES[source].caption });
  expect(() => parseDoc(useDesign.getState().doc)).not.toThrow();
});

it('keeps a name and caption the person chose', async () => {
  show({ ...createLayer('data'), name: 'My ring', caption: 'GO' } as Layer);
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Live value' }), 'battery');
  expect(layer()).toMatchObject({ name: 'My ring', caption: 'GO', view: 'ring' });
});

it('offers what each view needs', async () => {
  show(createLayer('data'));
  expect(screen.getByRole('textbox', { name: 'Caption' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('radio', { name: 'Bar' }));
  expect(screen.queryByRole('textbox', { name: 'Caption' })).toBeNull();
  expect(screen.getByRole('textbox', { name: 'Height' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('radio', { name: 'Number' }));
  expect(screen.getByRole('textbox', { name: 'Text size' })).toBeInTheDocument();
});

it('swaps a Steps complication for a live ring in one undo step', async () => {
  show({ ...createLayer('complication'), provider: 'steps', name: 'Steps', x: 140, size: 78 } as Layer);
  await userEvent.click(screen.getByRole('button', { name: 'Use a live ring' }));
  expect(layer()).toMatchObject({ kind: 'data', source: 'steps', view: 'ring', name: 'Steps', x: 140, width: 78 });
  useDesign.getState().undo();
  expect(layer().kind).toBe('complication');
});

it('aligns a layer to the face', async () => {
  show({ ...createLayer('complication'), x: 100, y: 100 } as Layer);
  await userEvent.click(screen.getByRole('button', { name: 'Centre across' }));
  expect(layer()).toMatchObject({ x: 225, y: 100 });
  await userEvent.click(screen.getByRole('button', { name: 'Align top' }));
  expect(layer()).toMatchObject({ x: 225, y: 52 });
});

it('says that weather and heart rate need a newer watch, and nothing of the kind for the rest', async () => {
  show(createLayer('data'));
  const needs = /Wear OS 5 or newer/;
  expect(screen.queryByText(needs)).toBeNull();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Live value' }), 'weather');
  expect(screen.getByText(needs)).toBeInTheDocument();
  expect(layer()).toMatchObject({ view: 'picture' });
});

it('offers heart rate as a complication, and says what it needs', async () => {
  show(createLayer('complication'));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Data source' }), 'Heart rate');
  expect(layer()).toMatchObject({ provider: 'heartRate' });
  expect(screen.getByText(/Wear OS 5 or newer/)).toBeInTheDocument();
});
