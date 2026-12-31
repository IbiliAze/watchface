import {
  Bug,
  ChevronDown,
  CircleHelp,
  Code,
  Copy,
  Download,
  FileDown,
  FileUp,
  FolderOpen,
  Info,
  Keyboard,
  Lightbulb,
  MessageSquare,
  Moon,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react';
import { useRef } from 'react';
import { KEYS } from '../../shortcuts/table';
import { copyOpenDoc, openDoc } from '../../store/actions';
import { useDesign } from '../../store/designStore';
import { exportDesignFile, importDesignFile } from '../../store/persistence';
import { useToasts } from '../../store/toastStore';
import { useUI } from '../../store/uiStore';
import { issueUrl, SOURCE_URL } from '../../utils/links';
import { Button, IconButton } from '../common/controls';
import { Menu, MenuItem, MenuLink, MenuNote, MenuSeparator } from '../common/Menu';
import { Mark } from './Mark';
import css from './TopBar.module.css';

const saveFile = () => exportDesignFile(useDesign.getState().doc);

function AppMenu({ phone }: { phone: boolean }) {
  const theme = useUI((s) => s.theme);
  const set = useUI((s) => s.set);
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <Menu
        trigger={
          <button type="button" className={css.brand} aria-label="Watchface menu">
            <Mark />
            {!phone && 'Watchface'}
            <ChevronDown size={13} aria-hidden />
          </button>
        }
      >
        <MenuItem icon={Plus} onSelect={() => set({ panel: 'templates' })}>
          New face
        </MenuItem>
        <MenuItem icon={FolderOpen} onSelect={() => set({ panel: 'library' })}>
          My faces
        </MenuItem>
        <MenuItem icon={Copy} onSelect={copyOpenDoc}>
          Make a copy
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={FileUp} onSelect={() => file.current?.click()}>
          Open a design file
        </MenuItem>
        <MenuItem icon={FileDown} onSelect={saveFile}>
          Save design file
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={theme === 'dark' ? Sun : Moon} onSelect={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </MenuItem>
        <MenuItem icon={Keyboard} hint={KEYS.help} onSelect={() => set({ panel: 'shortcuts' })}>
          Shortcuts
        </MenuItem>
        <MenuItem icon={Info} onSelect={() => set({ panel: 'about' })}>
          About Watchface
        </MenuItem>
      </Menu>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        aria-label="Design file"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            openDoc(await importDesignFile(f));
          } catch {
            useToasts.getState().show({ text: `“${f.name}” is not a Watchface design file.` });
          }
        }}
      />
    </>
  );
}

function FeedbackMenu({ phone }: { phone: boolean }) {
  return (
    <Menu
      align="end"
      trigger={
        <Button kind="quiet" aria-label="Feedback">
          <MessageSquare size={15} aria-hidden /> {!phone && 'Feedback'}
        </Button>
      }
    >
      <MenuLink icon={Bug} href={issueUrl('bug_report')}>
        Report a bug
      </MenuLink>
      <MenuLink icon={Lightbulb} href={issueUrl('feature_request')}>
        Request a feature
      </MenuLink>
      <MenuLink icon={CircleHelp} href={issueUrl('question')}>
        Ask a question
      </MenuLink>
      <MenuLink icon={Code} href={SOURCE_URL}>
        View the source code
      </MenuLink>
      <MenuSeparator />
      <MenuItem icon={FileDown} onSelect={saveFile}>
        Save this design to attach
      </MenuItem>
      <MenuNote>These open GitHub, where you need an account to post. Your design is only shared if you attach it.</MenuNote>
    </Menu>
  );
}

export function TopBar({ phone }: { phone: boolean }) {
  const name = useDesign((s) => s.doc.name);
  const canUndo = useDesign((s) => s.past.length > 0);
  const canRedo = useDesign((s) => s.future.length > 0);
  const { leftOpen, rightOpen, set } = useUI();
  return (
    <div className={css.bar}>
      <AppMenu phone={phone} />
      {!phone && (
        <IconButton
          label={leftOpen ? 'Hide layers' : 'Show layers'}
          hint={KEYS.left}
          side="bottom"
          onClick={() => set({ leftOpen: !leftOpen })}
        >
          <PanelLeft size={16} />
        </IconButton>
      )}
      <span className={css.divider} />
      <input
        className={css.name}
        value={name}
        aria-label="Face name"
        maxLength={40}
        size={Math.max(6, name.length + 1)}
        onChange={(e) => useDesign.getState().update((d) => void (d.name = e.target.value), 'name')}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <span className={css.spacer} />
      <IconButton label="Undo" hint={KEYS.undo} disabled={!canUndo} onClick={() => useDesign.getState().undo()} side="bottom">
        <Undo2 size={16} />
      </IconButton>
      <IconButton label="Redo" hint={KEYS.redo} disabled={!canRedo} onClick={() => useDesign.getState().redo()} side="bottom">
        <Redo2 size={16} />
      </IconButton>
      <span className={css.divider} />
      <FeedbackMenu phone={phone} />
      {!phone && (
        <IconButton
          label={rightOpen ? 'Hide design panel' : 'Show design panel'}
          hint={KEYS.right}
          side="bottom"
          onClick={() => set({ rightOpen: !rightOpen })}
        >
          <PanelRight size={16} />
        </IconButton>
      )}
      <Button kind="primary" aria-label="Export" onClick={() => set({ panel: 'export' })} style={{ marginLeft: 4 }}>
        <Download size={15} aria-hidden /> {!phone && 'Export'}
      </Button>
    </div>
  );
}
