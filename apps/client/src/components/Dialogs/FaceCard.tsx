import type { ReactNode } from 'react';
import css from './Dialogs.module.css';

export function FaceCard({
  name,
  about,
  thumb,
  onChoose,
  children,
}: {
  name: string;
  about: string;
  thumb: ReactNode;
  onChoose: () => void;
  children?: ReactNode;
}) {
  return (
    <li className={css.card}>
      <button type="button" className={css.choose} onClick={onChoose}>
        <span className={css.dial}>{typeof thumb === 'string' ? <img src={thumb} alt="" /> : thumb}</span>
        <span className={css.name}>{name}</span>
        <span className={css.about}>{about}</span>
      </button>
      {children && <span className={css.remove}>{children}</span>}
    </li>
  );
}
