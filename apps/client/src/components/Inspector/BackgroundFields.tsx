import type { BackgroundLayer, Fill } from '@watchface/face';
import { Minus, Plus, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useDesign } from '../../store/designStore';
import { IMAGE_TYPES, readImage } from '../../utils/images';
import { ColorField } from '../common/ColorField';
import { Button, Field, IconButton, Segmented, Slider } from '../common/controls';
import { Section } from '../common/Panel';

export function BackgroundFields({ layer }: { layer: BackgroundLayer }) {
  const updateLayer = useDesign((s) => s.updateLayer);
  const file = useRef<HTMLInputElement>(null);
  const f = layer.fill;
  const setFill = (fill: Fill, key = 'fill') =>
    updateLayer(layer.id, (l) => void ((l as BackgroundLayer).fill = fill), `${layer.id}:${key}`);
  const stops = f.type === 'linear' || f.type === 'radial' ? f.stops : null;
  const switchType = (t: Fill['type']) => {
    const first = f.type === 'solid' ? f.color.replace('accent', '#1d2340') : (stops?.[0].color ?? '#1d2340');
    const s = stops ?? [
      { offset: 0, color: first.slice(0, 7) },
      { offset: 1, color: '#05060b' },
    ];
    if (t === 'solid') setFill({ type: 'solid', color: first });
    if (t === 'linear') setFill({ type: 'linear', angle: 135, stops: s });
    if (t === 'radial') setFill({ type: 'radial', stops: s });
    if (t === 'image') file.current?.click();
  };
  return (
    <Section title="Fill">
      <Segmented
        label="Fill type"
        value={f.type}
        onChange={switchType}
        options={[
          { id: 'solid', label: 'Solid' },
          { id: 'linear', label: 'Linear' },
          { id: 'radial', label: 'Radial' },
          { id: 'image', label: 'Image' },
        ]}
      />
      {f.type === 'solid' && (
        <Field label="Colour">
          <ColorField label="Fill" value={f.color} onChange={(v) => setFill({ type: 'solid', color: v })} allowAlpha={false} />
        </Field>
      )}
      {f.type === 'linear' && (
        <Field label="Angle">
          <Slider
            label="Angle"
            value={f.angle}
            min={0}
            max={360}
            onChange={(v) => setFill({ ...f, angle: v }, 'angle')}
            format={(v) => `${Math.round(v)}°`}
          />
        </Field>
      )}
      {stops &&
        stops.map((s, i) => (
          <Field key={i} label={`Colour ${i + 1}`}>
            <ColorField
              label={`Gradient ${i + 1}`}
              value={s.color}
              allowAccent={false}
              allowAlpha={false}
              onChange={(c) =>
                setFill(
                  { ...(f as Extract<Fill, { stops: unknown }>), stops: stops.map((x, j) => (j === i ? { ...x, color: c } : x)) },
                  `stop${i}`,
                )
              }
            />
            {stops.length > 2 && (
              <IconButton
                small
                label="Remove this colour"
                onClick={() => setFill({ ...(f as Extract<Fill, { stops: unknown }>), stops: stops.filter((_, j) => j !== i) })}
              >
                <Minus size={13} />
              </IconButton>
            )}
          </Field>
        ))}
      {stops && stops.length < 4 && (
        <Button
          kind="quiet"
          style={{ justifySelf: 'start' }}
          onClick={() => {
            const next = [...stops, { offset: 1, color: '#ffffff' }].map((s, i, a) => ({ ...s, offset: i / (a.length - 1) }));
            setFill({ ...(f as Extract<Fill, { stops: unknown }>), stops: next });
          }}
        >
          <Plus size={13} aria-hidden /> Add a colour
        </Button>
      )}
      {f.type === 'image' && (
        <Button onClick={() => file.current?.click()}>
          <Upload size={14} aria-hidden /> Replace image
        </Button>
      )}
      <input
        ref={file}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        aria-label="Background image"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const { src } = await readImage(file, 900);
          setFill({ type: 'image', src });
        }}
      />
    </Section>
  );
}
