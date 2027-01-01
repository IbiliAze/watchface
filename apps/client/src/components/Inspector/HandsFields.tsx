import { ACCENT, handCorner, HAS_CORNERS, type AnalogHandsLayer, type HandShape } from '@watchface/face';
import { useState } from 'react';
import { useSetter } from '../../hooks/useSetter';
import { useDesign } from '../../store/designStore';
import { ColorField } from '../common/ColorField';
import { Field, Segmented, Select, Slider, Switch } from '../common/controls';
import { Note, Section } from '../common/Panel';

type Movement = 'tick' | 'fine' | 'smooth';
const MOVEMENTS: { id: Movement; label: string; to: Pick<AnalogHandsLayer, 'sweep' | 'sweepRate'>; note: string }[] = [
  { id: 'tick', label: 'Ticking', to: { sweep: false, sweepRate: 15 }, note: 'One step a second, like a quartz watch.' },
  { id: 'fine', label: 'Fine ticking', to: { sweep: true, sweepRate: 5 }, note: 'Five small steps a second, like a mechanical watch.' },
  { id: 'smooth', label: 'Smooth', to: { sweep: true, sweepRate: 15 }, note: 'Fifteen steps a second, the most a watch can do.' },
];

export function HandsFields({ layer }: { layer: AnalogHandsLayer }) {
  const [which, setWhich] = useState<'hour' | 'minute' | 'second'>('hour');
  const updateLayer = useDesign((s) => s.updateLayer);
  const set = useSetter(layer.id);
  const h = layer[which];
  const movement = MOVEMENTS.find((m) => m.to.sweep === layer.sweep && (!layer.sweep || m.to.sweepRate === layer.sweepRate))!;
  const roundest = Math.ceil(h.width / 2);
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
              { id: 'leaf', label: 'Leaf' },
              { id: 'pencil', label: 'Pencil' },
              { id: 'arrow', label: 'Arrow' },
              { id: 'pomme', label: 'Pomme' },
              { id: 'skeleton', label: 'Skeleton' },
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
        {h.tail > 0 && (
          <Field label="Two colours">
            <Switch
              label="A colour of its own for the tail"
              checked={h.tailColor !== undefined}
              onChange={(on) => setHand('tailColor', on ? (h.color === ACCENT ? '#ffffff' : ACCENT) : undefined)}
            />
          </Field>
        )}
        {h.tail > 0 && h.tailColor !== undefined && (
          <Field label="Tail colour">
            <ColorField label="Tail" value={h.tailColor} onChange={(v) => setHand('tailColor', v)} />
          </Field>
        )}
        {HAS_CORNERS.has(h.shape) && (
          <Field label="Corners">
            <Slider
              label="Corner radius"
              value={Math.min(handCorner(h), roundest)}
              min={0}
              max={roundest}
              step={0.5}
              onChange={(v) => setHand('corner', v)}
            />
          </Field>
        )}
      </Section>
      <Section title="Movement and centre">
        {layer.second.enabled && (
          <>
            <Field label="Second hand">
              <Select<Movement>
                label="Movement of the second hand"
                value={movement.id}
                options={MOVEMENTS}
                onChange={(id) => updateLayer(layer.id, (l) => void Object.assign(l, MOVEMENTS.find((m) => m.id === id)!.to))}
              />
            </Field>
            <Note>{movement.note}</Note>
          </>
        )}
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
