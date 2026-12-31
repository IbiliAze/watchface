import * as Tooltip from '@radix-ui/react-tooltip';
import { TEMPLATES } from '@watchface/face';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { useShortcuts } from '../../shortcuts/useShortcuts';
import { openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { Workspace } from './Workspace';

vi.mock('../../scene/Scene', () => ({ Scene: () => null }));
vi.mock('../../scene/WatchModel', () => ({ DEVICES: { round44: { label: 'Round 44' } }, FINISHES: {} }));

function App() {
  useShortcuts();
  return (
    <Tooltip.Provider>
      <Workspace />
    </Tooltip.Provider>
  );
}
const doc = () => useDesign.getState().doc;

beforeEach(() => {
  openDoc(TEMPLATES[1].build());
  useUI.setState({ leftOpen: true, rightOpen: true, previewTime: null, timelapse: false });
  render(<App />);
});

it('hides and shows the side panels with [ and ]', async () => {
  await userEvent.keyboard('[[');
  expect(screen.queryByRole('complementary', { name: 'Layers' })).toBeNull();
  await userEvent.keyboard(']');
  expect(screen.queryByRole('complementary', { name: 'Design' })).toBeNull();
  await userEvent.keyboard('[[]');
  expect(screen.getAllByRole('complementary')).toHaveLength(2);
});

it('nudges, duplicates, deletes and undoes from the keyboard', async () => {
  const time = doc().layers.find((l) => l.kind === 'digitalTime')!;
  useUI.getState().select(time.id);
  await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowDown}{/Shift}');
  expect(doc().layers.find((l) => l.id === time.id)).toMatchObject({ x: 226, y: 238 });
  await userEvent.keyboard('{Control>}d{/Control}');
  expect(doc().layers).toHaveLength(7);
  await userEvent.keyboard('{Delete}');
  expect(doc().layers).toHaveLength(6);
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(doc().layers).toHaveLength(7);
});

it('moves a focused slider without also moving the selected layer', () => {
  const time = doc().layers.find((l) => l.kind === 'digitalTime')!;
  useUI.getState().select(time.id);
  act(() => useUI.setState({ previewTime: new Date(2026, 0, 1, 10, 0).getTime() }));
  const track = screen.getByRole('slider', { name: 'Time shown on the watch' });
  track.focus();
  fireEvent.keyDown(track, { key: 'ArrowRight' });
  expect(new Date(useUI.getState().previewTime!).getMinutes()).toBe(1);
  expect(doc().layers.find((l) => l.id === time.id)!.x).toBe(time.x);
});

it('leaves shortcuts alone while someone types a name', async () => {
  const name = screen.getByRole('textbox', { name: 'Face name' });
  await userEvent.clear(name);
  await userEvent.type(name, 'Ease');
  expect(doc().name).toBe('Ease');
  expect(useUI.getState()).toMatchObject({ ambient: false, exploded: false });
});

it('offers every kind of feedback as a link that opens on its own', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Feedback' }));
  for (const name of ['Report a bug', 'Request a feature', 'Ask a question', 'View the source code']) {
    const link = await screen.findByRole('menuitem', { name });
    expect(link).toHaveAttribute('href', expect.stringMatching(/^https:\/\/github\.com\/IbiliAze\/watchface/));
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

it('tries the face on another day, without changing the design', async () => {
  const before = doc();
  await userEvent.click(screen.getByRole('button', { name: 'Sample data' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Moon phase' }), 'Full Moon');
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Battery' }), { key: 'Home' });
  expect(useUI.getState().sample).toMatchObject({ moon: 4, battery: 0 });
  expect(doc()).toBe(before);
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(useUI.getState().sample.battery).toBe(84);
});

it('warns when Always-On lights too much', async () => {
  expect(await screen.findByRole('img', { name: /about 21% of the screen, most of it “Rings”/ })).toHaveAttribute('data-level', 'over');
});
