import { X } from 'lucide-react';
import { useToasts } from '../../store/toastStore';
import css from './Toasts.module.css';

export function Toasts() {
  const { toasts, act, close } = useToasts();
  return (
    <div className={css.region} role="status">
      {toasts.map((t) => (
        <div key={t.id} className={css.toast}>
          <span>{t.text}</span>
          {t.action && (
            <button type="button" onClick={() => act(t.id)}>
              {t.action.label}
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={() => close(t.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
