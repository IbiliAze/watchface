import type { Layer } from '@watchface/face';
import { Reorder } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  BringToFront,
  Ellipsis,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LockOpen,
  Pencil,
  SendToBack,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { KEYS } from '../../shortcuts/table';
import { arrange, arrangeIndex, startRename, type Arrange } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { cx, IconButton } from '../common/controls';
import controls from '../common/controls.module.css';
import { Menu, MenuItem, MenuSeparator } from '../common/Menu';
import { PanelBody, PanelHead } from '../common/Panel';
import { AddLayer, useImagePicker } from './AddLayer';
import { LAYER_ICONS } from './layerIcons';
import css from './Layers.module.css';

const ARRANGE: { to: Arrange; label: string; icon: LucideIcon }[] = [
  { to: 'front', label: 'Bring to front', icon: BringToFront },
  { to: 'forward', label: 'Bring forward', icon: ArrowUp },
  { to: 'backward', label: 'Send backward', icon: ArrowDown },
  { to: 'back', label: 'Send to back', icon: SendToBack },
];

function LayerMenu({ layer }: { layer: Layer }) {
  const layers = useDesign((s) => s.doc.layers);
  return (
    <Menu
      align="end"
      // The row of a selected layer keeps its buttons in view, so the menu stays where it opened.
      onOpenChange={(open) => open && useUI.getState().select(layer.id)}
      keepFocus={() => useUI.getState().renamingId !== null}
      trigger={
        <button
          type="button"
          className={cx(controls.iconButton, controls.small)}
          aria-label={`More for ${layer.name}`}
          title="Rename or move in the stack"
        >
          <Ellipsis size={14} />
        </button>
      }
    >
      <MenuItem icon={Pencil} hint={KEYS.rename} onSelect={() => startRename(layer.id)}>
        Rename
      </MenuItem>
      <MenuSeparator />
      {ARRANGE.map(({ to, label, icon }) => (
        <MenuItem
          key={to}
          icon={icon}
          hint={KEYS[to]}
          disabled={arrangeIndex(layers, layer.id, to) === null}
          onSelect={() => arrange(layer.id, to)}
        >
          {label}
        </MenuItem>
      ))}
    </Menu>
  );
}

function LayerRow({ layer }: { layer: Layer }) {
  const selected = useUI((s) => s.selectedId === layer.id);
  const renaming = useUI((s) => s.renamingId === layer.id);
  const { select, set } = useUI.getState();
  const stopRenaming = () => set({ renamingId: null });
  const change = (recipe: (l: Layer) => void) => useDesign.getState().updateLayer(layer.id, (l) => recipe(l as Layer));
  const Icon = LAYER_ICONS[layer.kind];
  return (
    <Reorder.Item
      as="li"
      value={layer}
      className={css.row}
      data-selected={selected}
      data-hidden={!layer.visible}
      layout="position"
      whileDrag={{ zIndex: 5 }}
      onClick={() => select(layer.id)}
      onPointerEnter={() => set({ hoverId: layer.id })}
      onPointerLeave={() => set({ hoverId: null })}
    >
      <Icon size={15} aria-hidden />
      {renaming ? (
        <input
          autoFocus
          className={css.rename}
          defaultValue={layer.name}
          aria-label="Layer name"
          onFocus={(e) => e.target.select()}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (v && v !== layer.name) change((l) => void (l.name = v));
            stopRenaming();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') stopRenaming();
          }}
        />
      ) : (
        <button type="button" className={css.name} aria-pressed={selected} onDoubleClick={() => startRename(layer.id)}>
          {layer.name}
        </button>
      )}
      <span className={css.actions}>
        <RowAction
          set={layer.locked}
          label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
          onClick={() => change((l) => void (l.locked = !l.locked))}
        >
          {layer.locked ? <Lock size={13} /> : <LockOpen size={13} />}
        </RowAction>
        <RowAction
          set={!layer.visible}
          label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
          onClick={() => change((l) => void (l.visible = !l.visible))}
        >
          {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
        </RowAction>
        <LayerMenu layer={layer} />
      </span>
    </Reorder.Item>
  );
}

/** Stays in view while `set`: the layer is locked or hidden. */
function RowAction({ set, ...rest }: { set: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return <IconButton small className={set ? css.kept : undefined} {...rest} />;
}

function ImagesPanel() {
  const layers = useDesign((s) => s.doc.layers);
  const selectedId = useUI((s) => s.selectedId);
  const { input, pick } = useImagePicker();
  const used = layers.flatMap((l) => {
    const src = l.kind === 'image' ? l.src : l.kind === 'background' && l.fill.type === 'image' ? l.fill.src : '';
    return src ? [{ id: l.id, name: l.name, src }] : [];
  });
  return (
    <div className={css.images}>
      <PanelHead title="Images">
        <IconButton label="Add an image" onClick={pick}>
          <ImagePlus size={16} />
        </IconButton>
      </PanelHead>
      {used.length ? (
        <div className={css.thumbs}>
          {used.map((i) => (
            <button
              key={i.id}
              type="button"
              aria-label={i.name}
              aria-pressed={i.id === selectedId}
              onClick={() => useUI.getState().select(i.id)}
            >
              <img src={i.src} alt="" />
            </button>
          ))}
        </div>
      ) : (
        <p className={css.empty}>Drop a picture on the watch to add it.</p>
      )}
      {input}
    </div>
  );
}

export function LayersPanel() {
  const layers = useDesign((s) => s.doc.layers);
  // The top of the list is the top of the stack.
  const ordered = [...layers].reverse();
  return (
    <>
      <PanelHead title="Layers">
        <AddLayer />
      </PanelHead>
      <PanelBody>
        {layers.length === 0 && <p className={css.empty}>This face is empty. Add the time to start.</p>}
        <Reorder.Group
          axis="y"
          as="ul"
          className={css.list}
          values={ordered}
          onReorder={(next: Layer[]) => {
            const ids = next.map((l) => l.id).reverse();
            useDesign.getState().update((d) => void d.layers.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)), 'reorder');
          }}
        >
          {ordered.map((l) => (
            <LayerRow key={l.id} layer={l} />
          ))}
        </Reorder.Group>
      </PanelBody>
      <ImagesPanel />
    </>
  );
}
