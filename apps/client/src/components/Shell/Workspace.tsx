import type { ReactNode } from 'react';
import { useIsPhone } from '../../hooks/useMediaQuery';
import { useUI, type Tab } from '../../store/uiStore';
import { AlwaysOnPanel } from '../Inspector/AlwaysOnPanel';
import { Inspector } from '../Inspector/Inspector';
import { LayersPanel } from '../Layers/LayersPanel';
import { cx } from '../common/controls';
import { BottomBar } from './BottomBar';
import { Stage } from './Stage';
import { TopBar } from './TopBar';
import css from './Workspace.module.css';

const TABS: { id: Tab; label: string; body: ReactNode }[] = [
  { id: 'layers', label: 'Layers', body: <LayersPanel /> },
  { id: 'design', label: 'Design', body: <Inspector /> },
  { id: 'ambient', label: 'Always-On', body: <AlwaysOnPanel /> },
];

export function Workspace() {
  const phone = useIsPhone();
  const { leftOpen, rightOpen, tab, set } = useUI();
  return (
    <div className={cx(css.workspace, phone && css.phone)}>
      <header className={css.top}>
        <TopBar phone={phone} />
      </header>
      {!phone && leftOpen && (
        <aside className={css.left} aria-label="Layers">
          <LayersPanel />
        </aside>
      )}
      <Stage />
      {!phone && rightOpen && (
        <aside className={css.right} aria-label="Design">
          <Inspector />
        </aside>
      )}
      <div className={css.bottom}>
        <BottomBar phone={phone} />
      </div>
      {phone && (
        <>
          <div className={css.sheet} role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
            {TABS.find((t) => t.id === tab)?.body}
          </div>
          <div className={css.tabs} role="tablist" aria-label="Panels">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === tab}
                onClick={() => set({ tab: t.id, ambient: t.id === 'ambient', exploded: false })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
