import { ShoppingBag } from 'lucide-react';

export default function Toast({ toasts }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none w-full max-w-[calc(100vw-2rem)] sm:max-w-sm px-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-[#1E3932] border border-[#2b5148] text-white text-xs sm:text-sm font-semibold shadow-xl shadow-black/25 backdrop-blur-md animate-fade-in max-w-full"
        >
          <div className="w-5 h-5 rounded-full bg-[#00754A] flex items-center justify-center text-white shrink-0">
            <ShoppingBag size={12} />
          </div>
          <span className="truncate">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
