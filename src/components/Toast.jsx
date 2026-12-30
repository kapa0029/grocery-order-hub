import { ShoppingBag } from 'lucide-react';

export default function Toast({ toasts }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm px-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-[var(--surface-2)]/95 border border-[var(--hairline)] text-[var(--ink)] text-xs sm:text-sm font-medium backdrop-blur-xl animate-fade-in max-w-full"
          style={{ boxShadow: 'var(--shadow-float), var(--edge-light)' }}
        >
          <div className="w-5 h-5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] flex items-center justify-center shrink-0">
            <ShoppingBag size={12} />
          </div>
          <span className="truncate">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
