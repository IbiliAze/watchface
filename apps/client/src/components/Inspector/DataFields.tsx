import { FONTS, NO_DATA, SOURCES, type DataLayer, type DataSource, type DataView } from '@watchface/face';
import { useSetter } from '../../hooks/useSetter';
import { useDesign } from '../../store/designStore';
import { ColorField } from '../common/ColorField';
import { Field, Segmented, Select, Slider, Switch, TextInput } from '../common/controls';
import { Note, Section } from '../common/Panel';
import { TypeFields } from './TypeFields';
import { VersionNote } from './VersionNote';

const SOURCE_OPTS = (Object.keys(SOURCES) as DataSource[]).map((id) => ({ id, label: SOURCES[id].label }));
const viewLabel = (view: DataView, source: DataSource) =>
  view === 'text'
    ? source === 'moon' || source === 'weather'
      ? 'Name'
      : SOURCES[source].views.length > 1
        ? 'Number'
        : 'Text'
    : { ring: 'Ring', bar: 'Bar', picture: 'Picture' }[view];

/** Moves a layer to another live value, with the view, caption and name that go with it unless the person chose their own. */
export function changeSource(layer: DataLayer, source: DataSource): Partial<DataLayer> {
  const from = SOURCES[layer.source];
  const to = SOURCES[source];
  return {
    source,
    view: to.views.includes(layer.view) ? layer.view : to.views[0],
    caption: layer.caption === from.caption ? to.caption : layer.caption,
    name: layer.name === from.label || layer.name === 'Live data' ? to.label : layer.name,
  };
}

export function DataFields({ layer }: { layer: DataLayer }) {
  const set = useSetter(layer.id);
  const { source, view } = layer;
  const views = SOURCES[source].views;
  return (
    <Section title="Live data">
      <Field label="Shows">
        <Select
          label="Live value"
          value={source}
          options={SOURCE_OPTS}
          onChange={(v) => useDesign.getState().updateLayer(layer.id, (l) => void Object.assign(l, changeSource(layer, v)))}
        />
      </Field>
      {views.length > 1 && (
        <Segmented
          label="Shown as"
          value={view}
          onChange={(v) => set('view', v)}
          options={views.map((id) => ({ id, label: viewLabel(id, source) }))}
        />
      )}
      {view === 'text' ? (
        <TypeFields layer={layer} />
      ) : (
        <>
          <Field label={source === 'weather' ? 'Colour' : view === 'picture' ? 'Lit side' : 'Filled'}>
            <ColorField label="Filled" value={layer.color} onChange={(v) => set('color', v)} />
          </Field>
          {source !== 'weather' && (
            <Field label={view === 'picture' ? 'Dark side' : 'Track'}>
              <ColorField label="Track" value={layer.trackColor} allowAccent={false} onChange={(v) => set('trackColor', v)} />
            </Field>
          )}
        </>
      )}
      {view === 'ring' && (
        <>
          <Field label="Stroke">
            <Slider label="Stroke" value={layer.thickness} min={2} max={40} onChange={(v) => set('thickness', v)} />
          </Field>
          <Field label="Value inside">
            <Switch label="Value inside" checked={layer.showValue} onChange={(v) => set('showValue', v)} />
          </Field>
          {layer.showValue && (
            <>
              <Field label="Caption">
                <TextInput label="Caption" value={layer.caption} maxLength={12} onChange={(v) => set('caption', v)} />
              </Field>
              <Field label="Text">
                <ColorField label="Text" value={layer.textColor} onChange={(v) => set('textColor', v)} />
              </Field>
              <Field label="Font">
                <Select
                  label="Font"
                  value={layer.font}
                  options={FONTS.map((f) => ({ id: f.id, label: f.label }))}
                  onChange={(v) => set('font', v)}
                />
              </Field>
            </>
          )}
        </>
      )}
      <Note>
        {source === 'moon'
          ? 'South of the equator the moon is lit from the other side. Turn the layer 180° for that.'
          : source === 'temperature' || source === 'weather'
            ? `The watch keeps this up to date, and uses the wearer’s own language and unit. It shows ${NO_DATA} while it has no weather.`
            : 'The watch keeps this up to date by itself.'}
      </Note>
      <VersionNote layer={layer} />
    </Section>
  );
}
