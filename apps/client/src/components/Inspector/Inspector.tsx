import type { Layer } from '@watchface/face';
import { Copy, Trash2 } from 'lucide-react';
import { KEYS } from '../../shortcuts/table';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { IconButton } from '../common/controls';
import { PanelBody, PanelHead } from '../common/Panel';
import { LAYER_ICONS } from '../Layers/layerIcons';
import { FaceInspector } from './FaceInspector';
import { KindFields } from './KindFields';
import { AlwaysOnSection, PlaceSection } from './PlaceSection';

function LayerInspector({ layer }: { layer: Layer }) {
  const Icon = LAYER_ICONS[layer.kind];
  const { duplicateLayer, removeLayer } = useDesign.getState();
  const select = useUI((s) => s.select);
  return (
    <>
      <PanelHead title={layer.name} icon={<Icon size={15} aria-hidden />}>
        <IconButton label="Duplicate" hint={KEYS.duplicate} side="bottom" onClick={() => select(duplicateLayer(layer.id))}>
          <Copy size={15} />
        </IconButton>
        <IconButton
          label="Delete"
          hint={KEYS.remove}
          side="bottom"
          onClick={() => {
            removeLayer(layer.id);
            select(null);
          }}
        >
          <Trash2 size={15} />
        </IconButton>
      </PanelHead>
      <PanelBody>
        <PlaceSection layer={layer} />
        <KindFields layer={layer} />
        <AlwaysOnSection layer={layer} />
      </PanelBody>
    </>
  );
}

export function Inspector() {
  const selectedId = useUI((s) => s.selectedId);
  const layer = useDesign((s) => (selectedId ? s.doc.layers.find((l) => l.id === selectedId) : undefined));
  return layer ? <LayerInspector key={layer.id} layer={layer} /> : <FaceInspector />;
}
