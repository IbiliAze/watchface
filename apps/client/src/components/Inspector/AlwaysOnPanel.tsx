import { describeLit, useLit } from '../../hooks/useLit';
import { useDesign } from '../../store/designStore';
import { Field, Switch } from '../common/controls';
import { Note, PanelBody, PanelHead, Section } from '../common/Panel';

/** A phone's third tab: which layers stay lit while the watch rests, beside the preview of it. */
export function AlwaysOnPanel() {
  const doc = useDesign((s) => s.doc);
  const { layers } = doc;
  const lit = useLit();
  const updateLayer = useDesign((s) => s.updateLayer);
  return (
    <>
      <PanelHead title="Always-On" />
      <PanelBody>
        <Section title="Keep lit">
          <Note>{lit ? describeLit(lit, doc).text : 'The fewer layers stay lit, the longer the battery lasts.'}</Note>
          {[...layers].reverse().map((l) => (
            <Field key={l.id} label={l.name}>
              <Switch
                label={`Keep ${l.name} lit`}
                checked={l.ambientVisible}
                onChange={(v) => updateLayer(l.id, (d) => void (d.ambientVisible = v))}
              />
            </Field>
          ))}
        </Section>
      </PanelBody>
    </>
  );
}
