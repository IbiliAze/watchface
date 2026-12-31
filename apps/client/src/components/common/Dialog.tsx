import * as RDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { IconButton } from './controls';
import css from './Dialog.module.css';
import { Toasts } from './Toasts';

/** A dialog that holds the keyboard until it closes, and gives it back to where it was. */
export function Dialog({
  title,
  description,
  width,
  onClose,
  children,
}: {
  title: string;
  description: ReactNode;
  width?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <RDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <RDialog.Portal>
        <RDialog.Overlay className={css.overlay}>
          <RDialog.Content
            // The dialog itself takes the keyboard, so nothing in it looks chosen before the person has moved.
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            className={css.dialog}
            style={width ? ({ '--dialog-width': `${width}px` } as CSSProperties) : undefined}
          >
            <RDialog.Title className={css.title}>{title}</RDialog.Title>
            <RDialog.Description asChild>
              <div className={css.description}>{description}</div>
            </RDialog.Description>
            {children}
            <div className={css.close}>
              <IconButton label="Close" hint="Esc" side="bottom" onClick={onClose}>
                <X size={17} />
              </IconButton>
            </div>
            {/* Everything outside an open dialog is out of reach, so its messages show in here. */}
            <Toasts />
          </RDialog.Content>
        </RDialog.Overlay>
      </RDialog.Portal>
    </RDialog.Root>
  );
}
