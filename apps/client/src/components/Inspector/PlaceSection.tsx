import type { Layer } from '@watchface/face';
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  type LucideIcon,
} from 'lucide-react';
import { Blend, Diameter, RotateCw, Scaling, Type } from 'lucide-react';
import { useSetter } from '../../hooks/useSetter';
import { align, type Alignment } from '../../render/edit';
import { useDesign } from '../../store/designStore';
import { Field, IconButton, NumberField, Switch } from '../common/controls';
import { Note, Pair, Section, Tools } from '../common/Panel';

const ALIGN: { to: Alignment; label: string; icon: LucideIcon }[] = [
  { to: 'left', label: 'Align left', icon: AlignHorizontalJustifyStart },
  { to: 'centre', label: 'Centre across', icon: AlignHorizontalJustifyCenter },
  { to: 'right', label: 'Align right', icon: AlignHorizontalJustifyEnd },
  { to: 'top', label: 'Align top', icon: AlignVerticalJustifyStart },
  { to: 'middle', label: 'Centre down', icon: AlignVerticalJustifyCenter },
  { to: 'bottom', label: 'Align bottom', icon: AlignVerticalJustifyEnd },
];

function AlignButtons({ layer }: { layer: Layer }) {
  const updateLayer = useDesign((s) => s.updateLayer);
  // Hands and indices go round the whole face: only its middle makes sense for them.
  const whole = layer.kind === 'analogHands' || layer.kind === 'indices';
  return (
    <Tools label="Align on the face">
      {ALIGN.filter((a) => !whole || a.to === 'centre' || a.to === 'middle').map(({ to, label, icon: Icon }) => (
        <IconButton key={to} label={label} onClick={() => updateLayer(layer.id, (l) => void Object.assign(l, align(layer, to)))}>
          <Icon size={15} />
        </IconButton>
      ))}
    </Tools>
  );
}

/** Where a layer sits and how big it is, in numbers. A background always fills the face. */
export function PlaceSection({ layer }: { layer: Layer }) {
  const set = useSetter(layer.id);
  const opacity = (
    <NumberField
      label="Opacity"
      symbol={<Blend size={13} />}
      suffix="%"
      value={Math.round(layer.opacity * 100)}
      min={0}
      max={100}
      onChange={(v) => set('opacity', v / 100)}
    />
  );
  if (layer.kind === 'background')
    return (
      <Section title="Layer">
        <Pair>{opacity}</Pair>
      </Section>
    );
  return (
    <Section title="Position and size">
      <AlignButtons layer={layer} />
      <Pair>
        <NumberField label="X" value={layer.x} min={0} max={450} onChange={(v) => set('x', v)} />
        <NumberField label="Y" value={layer.y} min={0} max={450} onChange={(v) => set('y', v)} />
        {(layer.kind === 'shape' || layer.kind === 'image' || (layer.kind === 'data' && layer.view === 'bar')) && (
          <>
            <NumberField label="Width" symbol="W" value={layer.width} min={2} max={450} onChange={(v) => set('width', v)} />
            <NumberField label="Height" symbol="H" value={layer.height} min={2} max={450} onChange={(v) => set('height', v)} />
          </>
        )}
        {(layer.kind === 'text' ||
          layer.kind === 'date' ||
          layer.kind === 'digitalTime' ||
          (layer.kind === 'data' && layer.view === 'text')) && (
          <NumberField
            label="Text size"
            symbol={<Type size={13} />}
            value={layer.size}
            min={10}
            max={200}
            onChange={(v) => set('size', v)}
          />
        )}
        {layer.kind === 'complication' && (
          <NumberField
            label="Size"
            symbol={<Diameter size={13} />}
            value={layer.size}
            min={48}
            max={220}
            onChange={(v) => set('size', v)}
          />
        )}
        {layer.kind === 'data' && (layer.view === 'ring' || layer.view === 'picture') && (
          <NumberField
            label="Size"
            symbol={<Diameter size={13} />}
            value={layer.width}
            min={24}
            max={450}
            onChange={(v) => set('width', v)}
          />
        )}
        <NumberField
          label="Scale"
          symbol={<Scaling size={13} />}
          suffix="%"
          value={Math.round(layer.scale * 100)}
          min={10}
          max={400}
          onChange={(v) => set('scale', v / 100)}
        />
        <NumberField
          label="Rotation"
          symbol={<RotateCw size={13} />}
          suffix="°"
          value={layer.rotation}
          min={-360}
          max={360}
          onChange={(v) => set('rotation', v)}
        />
        {opacity}
      </Pair>
    </Section>
  );
}

export function AlwaysOnSection({ layer }: { layer: Layer }) {
  const set = useSetter(layer.id);
  return (
    <Section title="Always-On">
      <Field label="Keep lit">
        <Switch label="Keep lit in Always-On" checked={layer.ambientVisible} onChange={(v) => set('ambientVisible', v)} />
      </Field>
      <Note>{layer.ambientVisible ? 'Shown while the watch rests.' : 'Goes dark while the watch rests, which saves battery.'}</Note>
    </Section>
  );
}
