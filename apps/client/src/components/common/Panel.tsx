import type { ReactNode } from 'react';
import css from './Panel.module.css';

export function PanelHead({ title, icon, children }: { title: string; icon?: ReactNode; children?: ReactNode }) {
  return (
    <div className={css.head}>
      <h2 className={css.title}>
        {icon}
        <span>{title}</span>
      </h2>
      <div className={css.actions}>{children}</div>
    </div>
  );
}

export const PanelBody = ({ children }: { children: ReactNode }) => <div className={css.body}>{children}</div>;

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={css.section}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** Two controls side by side. */
export const Pair = ({ children }: { children: ReactNode }) => <div className={css.pair}>{children}</div>;
export const Note = ({ children }: { children: ReactNode }) => <p className={css.note}>{children}</p>;
export const Swatches = ({ children }: { children: ReactNode }) => <div className={css.swatches}>{children}</div>;
/** A row of small tools that belong together. */
export const Tools = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={css.tools} role="group" aria-label={label}>
    {children}
  </div>
);
