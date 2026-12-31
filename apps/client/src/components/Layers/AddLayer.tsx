import { LAYER_LABELS, type LayerKind } from '@watchface/face';
import { Plus } from 'lucide-react';
import { useRef } from 'react';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { addImages, IMAGE_TYPES } from '../../utils/images';
import { Button } from '../common/controls';
import { Menu, MenuItem } from '../common/Menu';
import { LAYER_ICONS } from './layerIcons';

const ADDABLE: LayerKind[] = [
  'digitalTime',
  'analogHands',
  'indices',
  'date',
  'data',
  'complication',
  'text',
  'shape',
  'image',
  'background',
];

/** A file picker's hidden input, and what opens it. */
export function useImagePicker() {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept={IMAGE_TYPES.join(',')}
      aria-label="Image file"
      multiple
      hidden
      onChange={(e) => {
        const files = [...(e.target.files ?? [])];
        e.target.value = '';
        void addImages(files);
      }}
    />
  );
  return { input, pick: () => ref.current?.click() };
}

export function AddLayer() {
  const { input, pick } = useImagePicker();
  return (
    <>
      <Menu
        trigger={
          <Button kind="quiet" aria-label="Add a layer">
            <Plus size={15} aria-hidden /> Add
          </Button>
        }
      >
        {ADDABLE.map((k) => (
          <MenuItem
            key={k}
            icon={LAYER_ICONS[k]}
            onSelect={() => (k === 'image' ? pick() : useUI.getState().select(useDesign.getState().addLayer(k)))}
          >
            {LAYER_LABELS[k]}
          </MenuItem>
        ))}
      </Menu>
      {input}
    </>
  );
}
