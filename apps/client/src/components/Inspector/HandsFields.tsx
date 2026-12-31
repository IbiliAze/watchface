import type { AnalogHandsLayer, HandShape } from '@watchface/face';
import { useState } from 'react';
import { useSetter } from '../../hooks/useSetter';
import { useDesign } from '../../store/designStore';
import { ColorField } from '../common/ColorField';
import { Field, Segmented, Select, Slider, Switch } from '../common/controls';
import { Section } from '../common/Panel';

export function HandsFields({ layer }: { layer: AnalogHandsLayer }) {
  const [which, setWhich] = useState<'hour' | 'minute' | 'second'>('hour');
  const updateLayer = useDesign((s) => s.updateLayer);
  const set = useSetter(layer.id);
  const h = layer[which];
  const setHand = (k: string, v: unknown) =>
    updateLayer(
      layer.id,
      (l) => void (((l as AnalogHandsLayer)[which] as unknown as Record<string, unknown>)[k] = v),
      `${layer.id}:${which}.${k}`,
    );
  return (
    <>
      <Section title="Hands">
        <Segmented
          label="Hand"
          value={which}
          onChange={setWhich}
          options={[
            { id: 'hour', label: 'Hour' },
            { id: 'minute', label: 'Minute' },
            { id: 'second', label: 'Second' },
          ]}
        />
        {which === 'second' && (
          <Field label="Show">
            <Switch label="Second hand" checked={layer.second.enabled} onChange={(v) => setHand('enabled', v)} />
          </Field>
        )}
        <Field label="Style">
          <Select<HandShape>
            label="Hand style"
            value={h.shape}
            onChange={(v) => setHand('shape', v)}
            options={[
              { id: 'dauphine', label: 'Dauphine' },
              { id: 'baton', label: 'Baton' },
              { id: 'sword', label: 'Sword' },
              { id: 'needle', label: 'Needle' },
            ]}
          />
        </Field>
        <Field label="Colour">
          <ColorField label="Hand" value={h.color} onChange={(v) => setHand('color', v)} />
        </Field>
        <Field label="Length">
          <Slider label="Length" value={h.length} min={40} max={220} onChange={(v) => setHand('length', v)} />
        </Field>
        <Field label="Width">
          <Slider label="Width" value={h.width} min={1} max={30} onChange={(v) => setHand('width', v)} />
        </Field>
        <Field label="Tail">
          <Slider label="Tail" value={h.tail} min={0} max={60} onChange={(v) => setHand('tail', v)} />
        </Field>
      </Section>
      <Section title="Movement and centre">
        <Field label="Sweep">
          <Switch label="Smooth sweep" checked={layer.sweep} onChange={(v) => set('sweep', v)} />
        </Field>
        <Field label="Centre colour">
          <ColorField label="Centre" value={layer.capColor} onChange={(v) => set('capColor', v)} />
        </Field>
        <Field label="Centre size">
          <Slider label="Centre size" value={layer.capSize} min={0} max={30} onChange={(v) => set('capSize', v)} />
        </Field>
      </Section>
    </>
  );
}
