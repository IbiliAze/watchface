import { useEffect } from 'react';
import { arrange, startRename } from '../store/actions';
import { useDesign } from '../store/designStore';
import { useUI } from '../store/uiStore';

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** An open menu has keys of its own: letters find an item in it. */
const inMenu = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('[role="menu"]');

export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A control that used the key (a slider's arrows, a menu's Escape) has already dealt with it.
      if (e.defaultPrevented || isTyping(e.target) || inMenu(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const ui = useUI.getState();
      if (ui.panel !== 'none') return;
      const design = useDesign.getState();
      const sel = ui.selectedId;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) design.redo();
        else design.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        design.redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd' && sel) {
        e.preventDefault();
        const id = design.duplicateLayer(sel);
        if (id) ui.select(id);
        return;
      }
      // By place on the keyboard as well: with Shift the key reads as a brace.
      const bracket = e.code === 'BracketRight' || e.key === ']' ? 1 : e.code === 'BracketLeft' || e.key === '[' ? -1 : 0;
      if (mod && bracket && sel) {
        e.preventDefault();
        if (bracket > 0) arrange(sel, e.shiftKey ? 'front' : 'forward');
        else arrange(sel, e.shiftKey ? 'back' : 'backward');
        return;
      }
      if (mod) return;

      if (e.key === 'F2' && sel) {
        e.preventDefault();
        startRename(sel);
        return;
      }

      if ((e.key === 'Backspace' || e.key === 'Delete') && sel) {
        e.preventDefault();
        design.removeLayer(sel);
        ui.select(null);
        return;
      }
      if (e.key === 'Escape') {
        ui.set({ selectedId: null, exploded: false });
        return;
      }
      if (e.key.startsWith('Arrow') && sel) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        design.updateLayer(
          sel,
          (l) => {
            l.x = Math.max(0, Math.min(450, l.x + dx));
            l.y = Math.max(0, Math.min(450, l.y + dy));
          },
          `nudge:${sel}`,
        );
        return;
      }
      if (e.key === '[') ui.set({ leftOpen: !ui.leftOpen });
      if (e.key === ']') ui.set({ rightOpen: !ui.rightOpen });
      if (e.key === '?') ui.set({ panel: 'shortcuts' });
      if (e.key === 'e' || e.key === 'E') ui.set({ exploded: !ui.exploded, ambient: false });
      if (e.key === 'a' || e.key === 'A') ui.set({ ambient: !ui.ambient, exploded: false });
      if (e.key === '0') useUI.setState((s) => ({ cameraReset: s.cameraReset + 1 }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
