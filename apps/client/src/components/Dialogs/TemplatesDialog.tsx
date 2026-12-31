import { createDoc, TEMPLATES } from '@watchface/face';
import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { openDoc } from '../../store/actions';
import { thumbnail } from '../../utils/thumbnail';
import { Dialog } from '../common/Dialog';
import css from './Dialogs.module.css';
import { FaceCard } from './FaceCard';

export function TemplatesDialog({ onClose }: { onClose: () => void }) {
  const items = useMemo(() => TEMPLATES.map((t) => ({ ...t, thumb: thumbnail(t.build()) })), []);
  return (
    <Dialog
      title="Choose a face to start from"
      description="Design a face for a Galaxy Watch or another Wear OS watch, see it on a 3D watch as you work, then export it to install."
      onClose={onClose}
    >
      <ul className={css.grid}>
        {items.map((t) => (
          <FaceCard key={t.id} name={t.name} about={t.blurb} thumb={t.thumb} onChoose={() => openDoc(t.build())} />
        ))}
        <FaceCard
          name="Blank"
          about="Nothing on it yet"
          thumb={<Plus size={28} />}
          onChoose={() => openDoc(createDoc('Untitled face', []))}
        />
      </ul>
    </Dialog>
  );
}
