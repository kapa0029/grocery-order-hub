import { Search, Plus, X } from 'lucide-react';

export default function SearchBar({ searchQuery, onSearchChange, onOpenNewOrder }) {
  return (
    <section className="flex items-center gap-2 xs:gap-2.5 sm:gap-3.5 my-3 sm:my-3.5">
      {/* Search Input Box */}
      <div className="relative flex-1 min-w-0">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280] pointer-events-none"
        />
        <input
          type="search"
          placeholder="Search customer, phone, item..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#e2dfd9] rounded-full text-base sm:text-sm text-[#1E3932] placeholder-[#9ca3af] focus:outline-none focus:ring-2 focus:ring-[#00754A] focus:border-transparent transition-all min-h-[44px] shadow-xs"
          autoComplete="off"
          spellCheck="false"
        />
        {searchQuery && (
          <button
            type="button"
            className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#f2f0eb] hover:bg-[#e2dfd9] text-[#6b7280] hover:text-[#1E3932] flex items-center justify-center transition-colors min-h-[36px] min-w-[36px] active:scale-[0.96]"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* New Order CTA Button (Full pill Starbucks styling) */}
      <button
        type="button"
        className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3.5 xs:px-4 sm:px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-xs sm:text-sm shadow-xs active:scale-[0.97] transition-all min-h-[44px] shrink-0"
        onClick={onOpenNewOrder}
        aria-label="Add new order"
      >
        <Plus size={16} strokeWidth={2.5} />
        <span className="hidden xs:inline">New Order</span>
        <span className="xs:hidden">New</span>
      </button>
    </section>
  );
}
