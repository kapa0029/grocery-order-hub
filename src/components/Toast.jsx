import { ShoppingBag } from 'lucide-react';

export default function Toast({ toasts }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm px-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs sm:text-sm font-medium animate-fade-in max-w-full"
          style={{ boxShadow: 'var(--shadow-mockup)' }}
        >
          <div className="w-5 h-5 rounded-full bg-[var(--accent)] text-[var(--on-primary)] flex items-center justify-center shrink-0">
            <ShoppingBag size={12} />
          </div>
          <span className="truncate">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
