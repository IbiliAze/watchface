import * as Popover from '@radix-ui/react-popover';
import { DEFAULT_SAMPLE, MOON_NAMES, WEATHER_NAMES, type Sample } from '@watchface/face';
import { SlidersHorizontal } from 'lucide-react';
import { useUI } from '../../store/uiStore';
import { Button, Field, Select, Slider } from '../common/controls';
import controls from '../common/controls.module.css';
import { Note } from '../common/Panel';
import css from './BottomBar.module.css';

const RANGES: { key: Exclude<keyof Sample, 'moon' | 'weather'>; label: string; min: number; max: number; step: number }[] = [
  { key: 'steps', label: 'Steps', min: 0, max: 20000, step: 10 },
  { key: 'stepGoal', label: 'Step goal', min: 1000, max: 20000, step: 500 },
  { key: 'battery', label: 'Battery', min: 0, max: 100, step: 1 },
  { key: 'notifications', label: 'Unread', min: 0, max: 30, step: 1 },
  { key: 'heartRate', label: 'Heart rate', min: 40, max: 200, step: 1 },
  { key: 'temperature', label: 'Temperature', min: -30, max: 110, step: 1 },
];
const options = (names: string[]) => names.map((label, i) => ({ id: String(i), label }));
const PHASES = options(MOON_NAMES);
const WEATHER = options(WEATHER_NAMES);

/** Tries a face on different days: few steps, a flat battery, a full moon. Opens away from the watch, which shows them. */
export function SampleData({ phone }: { phone: boolean }) {
  const sample = useUI((s) => s.sample);
  const change = (p: Partial<Sample>) => useUI.setState((s) => ({ sample: { ...s.sample, ...p } }));
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className={controls.iconButton} aria-label="Sample data" title="Sample data">
          <SlidersHorizontal size={16} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={phone ? 'bottom' : 'top'}
          align="end"
          sideOffset={10}
          collisionPadding={8}
          className={`${controls.popover} ${css.sample}`}
          aria-label="Sample data"
        >
          <Note>What the watch would report. Only for this preview.</Note>
          {RANGES.map(({ key, label, ...range }) => (
            <Field key={key} label={label}>
              <Slider label={label} value={sample[key]} {...range} onChange={(v) => change({ [key]: v })} />
            </Field>
          ))}
          <Field label="Moon">
            <Select label="Moon phase" value={String(sample.moon)} options={PHASES} onChange={(v) => change({ moon: Number(v) })} />
          </Field>
          <Field label="Weather">
            <Select label="Weather" value={String(sample.weather)} options={WEATHER} onChange={(v) => change({ weather: Number(v) })} />
          </Field>
          <Button onClick={() => useUI.setState({ sample: DEFAULT_SAMPLE })}>Reset</Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
