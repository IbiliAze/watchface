import { HOURS, type IndicesLayer } from '@watchface/face';
import { useSetter } from '../../hooks/useSetter';
import { ColorField } from '../common/ColorField';
import { Field, Segmented, Select, Slider, Switch } from '../common/controls';
import css from '../common/controls.module.css';
import { Section } from '../common/Panel';
import { FONT_OPTS } from './TypeFields';

const SETS = [
  { id: 'all', label: 'All twelve', hours: HOURS },
  { id: 'quarters', label: '12, 3, 6 and 9', hours: [3, 6, 9, 12] },
  { id: 'no3', label: '12, 6 and 9', hours: [6, 9, 12] },
  { id: 'no9', label: '12, 3 and 6', hours: [3, 6, 12] },
  { id: 'top', label: 'Only 12', hours: [12] },
];
const CUSTOM = { id: 'custom', label: 'Your own', hours: null };

/** Which hours stand out: a set from the list, then any hour by itself. */
function HourFields({ hours, onChange }: { hours: number[]; onChange: (hours: number[]) => void }) {
  const set = SETS.find((s) => s.hours.length === hours.length && s.hours.every((h) => hours.includes(h))) ?? CUSTOM;
  const toggle = (h: number) => onChange(HOURS.filter((x) => (x === h ? !hours.includes(h) : hours.includes(x))));
  return (
    <>
      <Field label="Main hours">
        <Select
          label="Main hours"
          value={set.id}
          options={set === CUSTOM ? [...SETS, CUSTOM] : SETS}
          onChange={(id) => onChange([...(SETS.find((s) => s.id === id)?.hours ?? hours)])}
        />
      </Field>
      <div className={css.toggles} role="group" aria-label="Main hours, one by one">
        {[12, ...HOURS.slice(0, 11)].map((h) => (
          <button key={h} type="button" aria-label={`Hour ${h}`} aria-pressed={hours.includes(h)} onClick={() => toggle(h)}>
            {h}
          </button>
        ))}
      </div>
    </>
  );
}

export function IndicesFields({ layer }: { layer: IndicesLayer }) {
  const set = useSetter(layer.id);
  const { style } = layer;
  const words = style === 'numerals' || style === 'roman';
  const others = layer.hours.length < 12;
  const otherTicks = words && others && layer.otherLength > 0;
  return (
    <Section title="Indices">
      <Segmented
        label="Index style"
        value={style}
        onChange={(v) => set('style', v)}
        options={[
          { id: 'ticks', label: 'Ticks' },
          { id: 'dots', label: 'Dots' },
          { id: 'numerals', label: '12' },
          { id: 'roman', label: 'XII' },
        ]}
      />
      <HourFields hours={layer.hours} onChange={(v) => set('hours', v)} />
      <Field label="Radius">
        <Slider label="Radius" value={layer.radius} min={60} max={225} onChange={(v) => set('radius', v)} />
      </Field>
      <Field label={style === 'ticks' ? 'Length' : 'Size'}>
        <Slider label="Length" value={layer.length} min={4} max={80} onChange={(v) => set('length', v)} />
      </Field>
      {others && (
        <Field label="Other hours">
          <Slider
            label="Size of the other hours"
            value={layer.otherLength}
            min={0}
            max={80}
            onChange={(v) => set('otherLength', v)}
            format={(v) => (v ? String(v) : 'None')}
          />
        </Field>
      )}
      {(style === 'ticks' || otherTicks) && (
        <Field label="Width">
          <Slider label="Width" value={layer.width} min={1} max={16} onChange={(v) => set('width', v)} />
        </Field>
      )}
      {(style === 'ticks' || otherTicks || (words && layer.showMinor)) && (
        <Field label="Roundness">
          <Slider
            label="Roundness of the ticks"
            value={layer.roundness}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => set('roundness', v)}
            format={(v) => `${Math.round(v * 100)}%`}
          />
        </Field>
      )}
      <Field label="Colour">
        <ColorField label="Index" value={layer.color} onChange={(v) => set('color', v)} />
      </Field>
      <Field label="Minute marks">
        <Switch label="Minute marks" checked={layer.showMinor} onChange={(v) => set('showMinor', v)} />
      </Field>
      {layer.showMinor && (
        <Field label="Minor colour">
          <ColorField label="Minor" value={layer.minorColor} onChange={(v) => set('minorColor', v)} />
        </Field>
      )}
      {words && (
        <Field label="Font">
          <Select label="Font" value={layer.font} options={FONT_OPTS} onChange={(v) => set('font', v)} />
        </Field>
      )}
    </Section>
  );
}
