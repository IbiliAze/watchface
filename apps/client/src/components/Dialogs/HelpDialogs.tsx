import { SHORTCUTS } from '../../shortcuts/table';
import { issueUrl, SOURCE_URL, VERSION } from '../../utils/links';
import { Dialog } from '../common/Dialog';
import css from './Dialogs.module.css';

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Shortcuts" description="They work whenever you are not typing in a field." onClose={onClose}>
      <div className={css.columns}>
        {SHORTCUTS.map((group) => (
          <section key={group.title}>
            <h3 className={css.subhead}>{group.title}</h3>
            <dl>
              {group.rows.map(([keys, what]) => (
                <div key={keys}>
                  <dt>{what}</dt>
                  <dd>{keys}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}

const LINKS = [
  ['Source code', SOURCE_URL],
  ['Report a bug', issueUrl('bug_report')],
  ['Licence', `${SOURCE_URL}/blob/main/LICENSE`],
  ['Fonts and other credits', `${SOURCE_URL}/blob/main/NOTICE`],
];

export function AboutDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog width={520} title="Watchface" description={`Version ${VERSION}`} onClose={onClose}>
      <div className={css.prose}>
        <p>
          Watchface is free and open source under the MIT licence. It runs entirely in your browser: your faces are saved here and never
          uploaded.
        </p>
        <p>
          It is not affiliated with Google or Samsung. Wear OS is a trademark of Google LLC, and Galaxy Watch is a trademark of Samsung
          Electronics.
        </p>
      </div>
      <p className={css.links}>
        {LINKS.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ))}
      </p>
    </Dialog>
  );
}
