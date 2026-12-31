import { FONTS, type FontId, type Layer } from '@watchface/face';
import { useSetter } from '../../hooks/useSetter';
import { ColorField } from '../common/ColorField';
import { Field, Select } from '../common/controls';

export const FONT_OPTS = FONTS.map((f) => ({ id: f.id, label: f.label }));
const WEIGHTS = [
  { id: '300', label: 'Light' },
  { id: '400', label: 'Regular' },
  { id: '500', label: 'Medium' },
  { id: '600', label: 'Semibold' },
  { id: '700', label: 'Bold' },
  { id: '800', label: 'Extra bold' },
];

/** How a layer's words look. */
export function TypeFields({ layer }: { layer: Layer & { font: FontId; weight: number; color: string } }) {
  const set = useSetter(layer.id);
  return (
    <>
      <Field label="Font">
        <Select label="Font" value={layer.font} options={FONT_OPTS} onChange={(v) => set('font', v)} />
      </Field>
      <Field label="Weight">
        <Select label="Weight" value={String(layer.weight)} options={WEIGHTS} onChange={(v) => set('weight', Number(v))} />
      </Field>
      <Field label="Colour">
        <ColorField label="Text" value={layer.color} onChange={(v) => set('color', v)} />
      </Field>
    </>
  );
}
