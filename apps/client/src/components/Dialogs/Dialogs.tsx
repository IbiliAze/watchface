import { useUI, type Panel } from '../../store/uiStore';
import { ExportDialog } from './ExportDialog';
import { AboutDialog, ShortcutsDialog } from './HelpDialogs';
import { LibraryDialog } from './LibraryDialog';
import { TemplatesDialog } from './TemplatesDialog';

const DIALOGS: Record<Exclude<Panel, 'none'>, (p: { onClose: () => void }) => JSX.Element> = {
  templates: TemplatesDialog,
  library: LibraryDialog,
  export: ExportDialog,
  shortcuts: ShortcutsDialog,
  about: AboutDialog,
};

/** Whichever dialog is open. */
export function Dialogs() {
  const panel = useUI((s) => s.panel);
  if (panel === 'none') return null;
  const Open = DIALOGS[panel];
  return <Open onClose={() => useUI.getState().set({ panel: 'none' })} />;
}
