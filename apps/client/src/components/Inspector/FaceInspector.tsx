import type { CaseFinish, DeviceId } from '@watchface/face';
import { Minus, Plus } from 'lucide-react';
import { DEVICES, FINISHES } from '../../scene/WatchModel';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { ColorField } from '../common/ColorField';
import { Field, IconButton, Segmented, Tip } from '../common/controls';
import controls from '../common/controls.module.css';
import { Note, PanelBody, PanelHead, Section, Swatches } from '../common/Panel';

/** Nothing selected: the watch itself, and the colours its wearer can choose from. */
export function FaceInspector() {
  const doc = useDesign((s) => s.doc);
  const update = useDesign((s) => s.update);
  const accentIndex = useUI((s) => s.accentIndex);
  const preview = (i: number) => useUI.getState().set({ accentIndex: i });
  return (
    <>
      <PanelHead title="Watch" />
      <PanelBody>
        <Section title="Model">
          <Segmented<DeviceId>
            label="Watch model"
            wrap
            value={doc.device}
            onChange={(v) => update((d) => void (d.device = v))}
            options={(Object.keys(DEVICES) as DeviceId[]).map((id) => ({ id, label: DEVICES[id].label }))}
          />
          <Field label="Case">
            <Swatches>
              {(Object.keys(FINISHES) as CaseFinish[]).map((f) => (
                <Tip key={f} label={FINISHES[f].label}>
                  <button
                    type="button"
                    className={controls.swatch}
                    aria-label={`${FINISHES[f].label} case`}
                    aria-pressed={doc.finish === f}
                    style={{ background: `radial-gradient(circle at 30% 30%, #fff8, transparent 50%), ${FINISHES[f].color}` }}
                    onClick={() => update((d) => void (d.finish = f))}
                  />
                </Tip>
              ))}
            </Swatches>
          </Field>
        </Section>
        <Section title="Strap">
          <Segmented
            label="Strap"
            value={doc.strap}
            onChange={(v) => update((d) => void (d.strap = v))}
            options={[
              { id: 'sport', label: 'Sport' },
              { id: 'leather', label: 'Leather' },
            ]}
          />
          <Field label="Colour">
            <ColorField
              label="Strap"
              value={doc.strapColor}
              allowAccent={false}
              allowAlpha={false}
              onChange={(v) => update((d) => void (d.strapColor = v), 'strap')}
            />
          </Field>
          <Note>The case and strap are for this preview. They are not exported.</Note>
        </Section>
        <Section title="Accent colours">
          <Note>Whoever wears the face picks one of these on the watch. Every colour set to Accent follows it.</Note>
          <Swatches>
            {doc.accents.map((c, i) => (
              <button
                key={i}
                type="button"
                className={controls.swatch}
                aria-label={`Preview accent ${i + 1}`}
                aria-pressed={i === accentIndex}
                style={{ background: c }}
                onClick={() => preview(i)}
              />
            ))}
            {doc.accents.length < 10 && (
              <IconButton
                small
                label="Add an accent colour"
                onClick={() => {
                  update((d) => void d.accents.push('#ffffff'));
                  preview(doc.accents.length);
                }}
              >
                <Plus size={14} />
              </IconButton>
            )}
            {doc.accents.length > 1 && (
              <IconButton
                small
                label="Remove this accent colour"
                onClick={() => {
                  update((d) => void d.accents.splice(accentIndex, 1));
                  preview(0);
                }}
              >
                <Minus size={14} />
              </IconButton>
            )}
          </Swatches>
          <Field label={accentIndex === 0 ? 'Default' : `Accent ${accentIndex + 1}`}>
            <ColorField
              label="Accent"
              value={doc.accents[accentIndex] ?? doc.accents[0]}
              allowAccent={false}
              allowAlpha={false}
              onChange={(v) => update((d) => void (d.accents[accentIndex] = v), `accent${accentIndex}`)}
            />
          </Field>
        </Section>
      </PanelBody>
    </>
  );
}
