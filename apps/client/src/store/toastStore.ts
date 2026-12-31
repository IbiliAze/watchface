import { create } from 'zustand';

export interface Toast {
  id: number;
  text: string;
  /** Offered beside the text; choosing it closes the toast without running `onClose`. */
  action?: { label: string; run: () => void };
  /** Runs when the toast goes by itself or is dismissed. */
  onClose?: () => void;
}

interface ToastState {
  toasts: Toast[];
  show: (t: Omit<Toast, 'id'>) => number;
  act: (id: number) => void;
  close: (id: number) => void;
}

const LIFE_MS = 8000;
let next = 1;

export const useToasts = create<ToastState>((set, get) => {
  const take = (id: number) => {
    const toast = get().toasts.find((t) => t.id === id);
    if (toast) set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    return toast;
  };
  return {
    toasts: [],
    show: (t) => {
      const id = next++;
      set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
      setTimeout(() => get().close(id), LIFE_MS);
      return id;
    },
    act: (id) => take(id)?.action?.run(),
    close: (id) => take(id)?.onClose?.(),
  };
});
