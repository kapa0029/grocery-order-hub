import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Shared mobile-first bottom sheet / desktop centered modal shell.
 * Rendered via React Portal into document.body to avoid parent stacking-context clipping (e.g. sticky backdrop-blur headers).
 */
export default function ModalShell({
  isOpen,
  onClose,
  title,
  subtitle = '',
  badge = '',
  icon = null,
  maxWidthClass = 'sm:max-w-lg',
  ariaLabelledBy,
  footer = null,
  children
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      className="fixed inset-0 z-50 bg-[#141a16]/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} bg-[var(--surface-1)] border-t sm:border border-[var(--hairline)] rounded-t-[var(--r-xl)] sm:rounded-[var(--r-xl)] shadow-[var(--shadow-float)] flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-slide-up sm:animate-scale-up overflow-hidden`}
        style={{ boxShadow: 'var(--shadow-float)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="pt-2 pb-1 sm:hidden flex justify-center bg-[var(--surface-1)] shrink-0">
          <div className="w-10 h-1 bg-[var(--hairline)] rounded-full" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3 sm:py-3.5 bg-[var(--surface-1)]/95 backdrop-blur-xl border-b border-[var(--hairline)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] shrink-0">
                {icon}
              </div>
            )}
            {badge && (
              <span className="font-mono tabular-nums text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] shrink-0">
                {badge}
              </span>
            )}
            <div className="min-w-0">
              <h2
                id={ariaLabelledBy}
                className="text-base sm:text-lg font-semibold text-[var(--ink)] tracking-tight leading-tight truncate"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-11 h-11 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center justify-center transition-all active:scale-[0.96] shrink-0"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain touch-scroll">
          {children}
        </div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="sticky bottom-0 z-20 px-4 sm:px-5 py-3 bg-[var(--surface-1)]/95 backdrop-blur-xl border-t border-[var(--hairline)] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
