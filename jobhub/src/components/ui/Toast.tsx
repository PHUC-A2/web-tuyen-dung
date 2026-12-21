'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheckBig, CircleX, Info, TriangleExclamationPoint, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMounted } from '@/lib/hooks';
import { DURATION, EASE_OUT } from '@/lib/motion';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** Thời gian tự đóng (ms). Truyền 0 để không tự đóng (dành cho lỗi quan trọng). */
  duration?: number;
}

interface ToastItem extends Required<Pick<ToastOptions, 'title'>> {
  id: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

const variantConfig: Record<
  ToastVariant,
  { icon: typeof Info; accent: string; iconClass: string }
> = {
  success: { icon: CircleCheckBig, accent: 'border-l-success', iconClass: 'text-success' },
  error: { icon: CircleX, accent: 'border-l-error', iconClass: 'text-error' },
  warning: { icon: TriangleExclamationPoint, accent: 'border-l-warning', iconClass: 'text-warning' },
  info: { icon: Info, accent: 'border-l-info', iconClass: 'text-info' },
};

interface ToastContextValue {
  toast: (options: ToastOptions) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Bọc ứng dụng để cung cấp hệ thống toast dùng chung (thay cho alert mặc định của trình duyệt). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const mounted = useIsMounted();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const variant = options.variant ?? 'info';
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const duration = options.duration ?? (variant === 'error' ? 6000 : 4000);
    setToasts((prev) => [...prev, { id, title: options.title, description: options.description, variant, duration }]);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      dismiss,
      success: (title, description) => toast({ title, description, variant: 'success' }),
      error: (title, description) => toast({ title, description, variant: 'error' }),
      warning: (title, description) => toast({ title, description, variant: 'warning' }),
      info: (title, description) => toast({ title, description, variant: 'info' }),
    }),
    [toast, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-3 sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-4">
              <AnimatePresence initial={false}>
                {toasts.map((item) => (
                  <ToastCard key={item.id} item={item} onClose={() => dismiss(item.id)} />
                ))}
              </AnimatePresence>
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const config = variantConfig[item.variant];
  const Icon = config.icon;

  useEffect(() => {
    if (item.duration <= 0) return;
    const timer = window.setTimeout(onClose, item.duration);
    return () => window.clearTimeout(timer);
  }, [item.duration, onClose]);

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: DURATION.hover, ease: EASE_OUT }}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border border-border border-l-4 bg-surface p-3.5 shadow-lg',
        config.accent,
      )}
    >
      <Icon className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', config.iconClass)} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="text-body font-medium text-text-primary">{item.title}</p>
        {item.description ? <p className="text-body-sm text-text-secondary">{item.description}</p> : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thông báo"
        className="-mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-150 ease-out hover:bg-surface-secondary hover:text-text-secondary"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

/** Truy cập hệ thống toast; phải nằm trong `<ToastProvider>`. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast phải được dùng bên trong <ToastProvider>.');
  }
  return context;
}
