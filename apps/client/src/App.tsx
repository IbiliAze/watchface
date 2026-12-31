import * as Tooltip from '@radix-ui/react-tooltip';
import { SCHEMES } from '@watchface/tokens';
import { useEffect, useState } from 'react';
import { Dialogs } from './components/Dialogs/Dialogs';
import { Toasts } from './components/common/Toasts';
import { Workspace } from './components/Shell/Workspace';
import { useShortcuts } from './shortcuts/useShortcuts';
import { useDesign } from './store/designStore';
import { adoptOldStorage, loadLastDoc, startAutosave } from './store/persistence';
import { remember, useUI } from './store/uiStore';
import { loadFonts } from './utils/fonts';
import { thumbnail } from './utils/thumbnail';

export function App() {
  const theme = useUI((s) => s.theme);
  const dialogOpen = useUI((s) => s.panel !== 'none');
  const [ready, setReady] = useState(false);
  useShortcuts();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', SCHEMES[theme].panel);
    remember('watchface.theme', theme);
  }, [theme]);

  // Fonts first (canvas text must use the export's fonts), then the last design or the template picker.
  useEffect(() => {
    let stop: (() => void) | undefined;
    (async () => {
      await Promise.all([loadFonts(), adoptOldStorage()]);
      const last = await loadLastDoc();
      if (last) useDesign.getState().load(last);
      else useUI.getState().set({ panel: 'templates' });
      // Bump updatedAt-keyed caches so text re-renders with the loaded fonts.
      useDesign.setState((s) => ({ doc: { ...s.doc, updatedAt: Date.now() } }));
      stop = startAutosave(() => thumbnail(useDesign.getState().doc, 160));
      setReady(true);
    })();
    return () => stop?.();
  }, []);

  return (
    <Tooltip.Provider>
      <Workspace />
      {ready && <Dialogs />}
      {!dialogOpen && <Toasts />}
    </Tooltip.Provider>
  );
}
