import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration: number; // Milliseconds on screen
  action?: {
    label: string;
    href: string;
  };
}

interface ToastStore {
  toasts: Toast[];
  addToast: (message: string, type?: ToastType, action?: { label: string; href: string }) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (message, type = 'info', action) => {
    const id = Math.random().toString(36).substring(2, 9);
    const duration = action ? 6000 : 4500; // Give users a bit more time if there's an action
    set((state) => ({
      toasts: [
        // A repeat replaces the earlier one instead of stacking up
        ...state.toasts.filter((t) => t.message !== message || t.type !== type),
        { id, message, type, duration, action },
      ],
    }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, duration);
  },
  removeToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
