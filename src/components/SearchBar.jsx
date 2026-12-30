import { Search, Plus, X } from 'lucide-react';

export default function SearchBar({ searchQuery, onSearchChange, onOpenNewOrder }) {
  return (
    <section className="flex items-center gap-2 sm:gap-3 my-3 sm:my-3.5">
      {/* Search Input Box */}
      <div className="relative flex-1 min-w-0">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
        />
        <input
          type="search"
          inputMode="search"
          placeholder="Search customer, phone, item..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-11 py-2.5 bg-[var(--surface-1)] border border-[var(--hairline)] rounded-full text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] transition-all min-h-[44px]"
          autoComplete="off"
          spellCheck="false"
        />
        {searchQuery && (
          <button
            type="button"
            className="cursor-pointer absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] flex items-center justify-center transition-colors active:scale-[0.96]"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Desktop/Tablet Primary CTA (hidden on mobile where BottomDock provides + New) */}
      <button
        type="button"
        className="hidden sm:inline-flex cursor-pointer items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold text-sm active:scale-[0.97] transition-all min-h-[44px] shrink-0"
        onClick={onOpenNewOrder}
        aria-label="Add new order"
      >
        <Plus size={16} strokeWidth={2.5} />
        <span>New Order</span>
      </button>
    </section>
  );
}
