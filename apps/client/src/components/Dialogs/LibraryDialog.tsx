import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { deleteWithUndo, openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { listDocs, loadDoc, type DocMeta } from '../../store/persistence';
import { useToasts } from '../../store/toastStore';
import { useUI } from '../../store/uiStore';
import { IconButton } from '../common/controls';
import { Dialog } from '../common/Dialog';
import css from './Dialogs.module.css';
import { FaceCard } from './FaceCard';

export function LibraryDialog({ onClose }: { onClose: () => void }) {
  const [docs, setDocs] = useState<DocMeta[] | null>(null);
  const openId = useDesign((s) => s.doc.id);
  const deleting = useUI((s) => s.deleting);
  useEffect(() => void listDocs().then(setDocs), []);
  const shown = docs?.filter((d) => !deleting.includes(d.id));
  const open = async (d: DocMeta) => {
    const doc = await loadDoc(d.id);
    if (doc) openDoc(doc);
    else useToasts.getState().show({ text: `“${d.name}” could not be opened. Its saved copy is damaged.` });
  };
  return (
    <Dialog
      title="My faces"
      description="Faces save by themselves, in this browser only. To keep one safe or move it to another computer, save its design file from the Watchface menu."
      onClose={onClose}
    >
      {shown && !shown.length && <p className={css.empty}>Nothing saved yet. Your first change saves the face you are working on.</p>}
      <ul className={css.grid}>
        {shown?.map((d) => (
          <FaceCard
            key={d.id}
            name={d.name}
            about={
              d.id === openId
                ? 'Open now'
                : new Date(d.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
            }
            thumb={d.thumb}
            onChoose={() => void open(d)}
          >
            {d.id !== openId && (
              <IconButton label={`Delete ${d.name}`} onClick={() => deleteWithUndo(d)}>
                <Trash2 size={15} />
              </IconButton>
            )}
          </FaceCard>
        ))}
      </ul>
    </Dialog>
  );
}
