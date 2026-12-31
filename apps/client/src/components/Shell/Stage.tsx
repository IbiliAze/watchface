import { useEffect, useState } from 'react';
import { useIsPhone } from '../../hooks/useMediaQuery';
import { Scene } from '../../scene/Scene';
import { remember, useUI } from '../../store/uiStore';
import { addImages } from '../../utils/images';
import { cx } from '../common/controls';
import css from './Workspace.module.css';

function Status() {
  const { ambient, exploded, editing, hintSeen, set } = useUI();
  const phone = useIsPhone();
  // The first drag on the watch teaches what the hint says.
  useEffect(() => {
    if (!editing || hintSeen) return;
    set({ hintSeen: true });
    remember('watchface.hintSeen', '1');
  }, [editing, hintSeen, set]);
  const text = ambient
    ? 'Always-On preview'
    : exploded
      ? 'Choose a layer to select it'
      : !hintSeen && !editing
        ? phone
          ? 'Drag a layer to move it'
          : 'Drag a layer to move it, or drag outside the face to turn the watch'
        : null;
  return text && <p className={css.status}>{text}</p>;
}

/** The watch, and where image files can be dropped onto it. */
export function Stage() {
  const [over, setOver] = useState(false);
  return (
    <main
      className={cx(css.stage, over && css.dropping)}
      aria-label="Watch"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void addImages(e.dataTransfer.files);
      }}
    >
      <Scene />
      <Status />
    </main>
  );
}
