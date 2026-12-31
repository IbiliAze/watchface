import * as RMenu from '@radix-ui/react-dropdown-menu';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import css from './Menu.module.css';

export function Menu({ trigger, align = 'start', children }: { trigger: ReactNode; align?: 'start' | 'end'; children: ReactNode }) {
  return (
    <RMenu.Root modal={false}>
      <RMenu.Trigger asChild>{trigger}</RMenu.Trigger>
      <RMenu.Portal>
        <RMenu.Content className={css.menu} align={align} sideOffset={6} collisionPadding={8}>
          {children}
        </RMenu.Content>
      </RMenu.Portal>
    </RMenu.Root>
  );
}

export function MenuItem({
  icon: Icon,
  hint,
  onSelect,
  children,
}: {
  icon?: LucideIcon;
  hint?: string;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <RMenu.Item className={css.item} onSelect={onSelect}>
      {Icon && <Icon size={15} aria-hidden />}
      {children}
      {hint && <span className={css.key}>{hint}</span>}
    </RMenu.Item>
  );
}

/** An item that opens another site, in a new tab that cannot reach back into this one. */
export function MenuLink({ icon: Icon, href, children }: { icon?: LucideIcon; href: string; children: ReactNode }) {
  return (
    <RMenu.Item asChild>
      <a className={css.item} href={href} target="_blank" rel="noopener noreferrer">
        {Icon && <Icon size={15} aria-hidden />}
        {children}
      </a>
    </RMenu.Item>
  );
}

export const MenuSeparator = () => <RMenu.Separator className={css.separator} />;
export const MenuNote = ({ children }: { children: ReactNode }) => <p className={css.note}>{children}</p>;
