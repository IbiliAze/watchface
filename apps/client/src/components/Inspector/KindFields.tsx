import { DATE_FORMATS, isHollow, PROVIDERS, type Layer } from '@watchface/face';
import { useSetter } from '../../hooks/useSetter';
import { ColorField } from '../common/ColorField';
import { Button, Field, Segmented, Select, Slider, Switch, TextInput } from '../common/controls';
import { Note, Section } from '../common/Panel';
import { makeLiveRing } from '../../store/actions';
import { BackgroundFields } from './BackgroundFields';
import { DataFields } from './DataFields';
import { HandsFields } from './HandsFields';
import { FONT_OPTS, TypeFields } from './TypeFields';

/** What only this kind of layer has. */
export function KindFields({ layer }: { layer: Layer }) {
  const set = useSetter(layer.id);
  switch (layer.kind) {
    case 'background':
      return <BackgroundFields layer={layer} />;
    case 'analogHands':
      return <HandsFields layer={layer} />;
    case 'indices':
      return (
        <Section title="Indices">
          <Segmented
            label="Index style"
            value={layer.style}
            onChange={(v) => set('style', v)}
            options={[
              { id: 'ticks', label: 'Ticks' },
              { id: 'dots', label: 'Dots' },
              { id: 'numerals', label: '12' },
              { id: 'roman', label: 'XII' },
            ]}
          />
          <Field label="Radius">
            <Slider label="Radius" value={layer.radius} min={60} max={225} onChange={(v) => set('radius', v)} />
          </Field>
          <Field label={layer.style === 'numerals' || layer.style === 'roman' ? 'Size' : 'Length'}>
            <Slider label="Length" value={layer.length} min={4} max={80} onChange={(v) => set('length', v)} />
          </Field>
          {layer.style === 'ticks' && (
            <Field label="Width">
              <Slider label="Width" value={layer.width} min={1} max={16} onChange={(v) => set('width', v)} />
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
          {(layer.style === 'numerals' || layer.style === 'roman') && (
            <Field label="Font">
              <Select label="Font" value={layer.font} options={FONT_OPTS} onChange={(v) => set('font', v)} />
            </Field>
          )}
        </Section>
      );
    case 'digitalTime':
      return (
        <Section title="Time">
          <TypeFields layer={layer} />
          <Field label="24-hour">
            <Switch label="24-hour" checked={layer.hour24} onChange={(v) => set('hour24', v)} />
          </Field>
          <Field label="Seconds">
            <Switch label="Show seconds" checked={layer.showSeconds} onChange={(v) => set('showSeconds', v)} />
          </Field>
        </Section>
      );
    case 'date':
      return (
        <Section title="Date">
          <Field label="Format">
            <Select label="Date format" value={layer.format} options={DATE_FORMATS} onChange={(v) => set('format', v)} />
          </Field>
          <TypeFields layer={layer} />
        </Section>
      );
    case 'text':
      return (
        <Section title="Text">
          <Field label="Content">
            <TextInput label="Text content" value={layer.text} maxLength={40} onChange={(v) => set('text', v)} />
          </Field>
          <TypeFields layer={layer} />
        </Section>
      );
    case 'complication':
      return (
        <Section title="Complication">
          <Field label="Shows">
            <Select label="Data source" value={layer.provider} options={PROVIDERS} onChange={(v) => set('provider', v)} />
          </Field>
          <Segmented
            label="Complication style"
            value={layer.style}
            onChange={(v) => set('style', v)}
            options={[
              { id: 'ring', label: 'Ring' },
              { id: 'plain', label: 'Plain' },
            ]}
          />
          {layer.style === 'ring' && (
            <>
              <Field label="Ring">
                <ColorField label="Ring" value={layer.ringColor} onChange={(v) => set('ringColor', v)} />
              </Field>
              <Field label="Track">
                <ColorField label="Track" value={layer.trackColor} allowAccent={false} onChange={(v) => set('trackColor', v)} />
              </Field>
            </>
          )}
          <Field label="Title">
            <Switch label="Title" checked={layer.showTitle} onChange={(v) => set('showTitle', v)} />
          </Field>
          <Field label="Text">
            <ColorField label="Text" value={layer.textColor} onChange={(v) => set('textColor', v)} />
          </Field>
          <Field label="Font">
            <Select label="Font" value={layer.font} options={FONT_OPTS} onChange={(v) => set('font', v)} />
          </Field>
          <Note>Whoever wears the face can choose other data on the watch.</Note>
          {layer.provider === 'date' && (
            <Note>The watch decides how it writes the date here. For the number alone, add a Date layer with the format “7”.</Note>
          )}
          {layer.provider === 'steps' && layer.style === 'ring' && (
            <>
              <Note>Watches send steps here as text only, so this ring stays empty. A live ring fills up.</Note>
              <Button onClick={() => makeLiveRing(layer)}>Use a live ring</Button>
            </>
          )}
        </Section>
      );
    case 'shape':
      return (
        <Section title="Shape">
          <Segmented
            label="Shape"
            value={layer.shape}
            onChange={(v) => set('shape', v)}
            options={[
              { id: 'ring', label: 'Ring' },
              { id: 'arc', label: 'Arc' },
              { id: 'circle', label: 'Circle' },
              { id: 'rect', label: 'Rect' },
            ]}
          />
          {(layer.shape === 'circle' || layer.shape === 'rect') && (
            <Field label="Outline only">
              <Switch label="Outline only" checked={layer.outline} onChange={(v) => set('outline', v)} />
            </Field>
          )}
          {isHollow(layer) && (
            <Field label="Stroke">
              <Slider label="Stroke" value={layer.strokeWidth} min={1} max={40} onChange={(v) => set('strokeWidth', v)} />
            </Field>
          )}
          {layer.shape === 'arc' && (
            <>
              <Field label="Start">
                <Slider
                  label="Start angle"
                  value={layer.startAngle}
                  min={-180}
                  max={180}
                  onChange={(v) => set('startAngle', v)}
                  format={(v) => `${Math.round(v)}°`}
                />
              </Field>
              <Field label="Sweep">
                <Slider
                  label="Sweep angle"
                  value={layer.sweepAngle}
                  min={5}
                  max={360}
                  onChange={(v) => set('sweepAngle', v)}
                  format={(v) => `${Math.round(v)}°`}
                />
              </Field>
            </>
          )}
          {layer.shape === 'rect' && (
            <Field label="Corners">
              <Slider label="Corner radius" value={layer.cornerRadius} min={0} max={100} onChange={(v) => set('cornerRadius', v)} />
            </Field>
          )}
          <Field label="Colour">
            <ColorField label="Shape" value={layer.color} onChange={(v) => set('color', v)} />
          </Field>
        </Section>
      );
    case 'data':
      return <DataFields layer={layer} />;
    case 'image':
      return null;
  }
}
