import { Archive } from 'lucide-react';

export default function FilterTabs({ currentTab, onSelectTab, isManager, counts = {}, archivedCount = 0 }) {
  const scopedArchived = counts.archived !== undefined ? counts.archived : archivedCount;

  const tabs = [
    { id: 'today', label: 'Due Today', count: counts.today },
    { id: 'tomorrow', label: 'Due Tomorrow', count: counts.tomorrow },
    ...(isManager ? [{ id: 'supplier', label: 'Supplier Queue', count: counts.supplier }] : []),
    { id: 'unpaid', label: 'Unpaid', count: counts.unpaid },
    { id: 'all', label: 'All Active', count: counts.all },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'archived', label: 'Archived', count: scopedArchived, isArchive: true }
  ];

  return (
    <nav
      className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-0.5 mb-4 touch-scroll overscroll-contain w-full max-w-full"
      aria-label="Order views"
    >
      {tabs.map((tab) => {
        const isActive = currentTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`cursor-pointer whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all duration-150 shrink-0 min-h-[44px] inline-flex items-center justify-center active:scale-[0.97] border ${
              isActive
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)] font-medium'
                : 'bg-[var(--canvas-soft)] text-[var(--ink-muted)] border-[var(--hairline)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] font-medium'
            }`}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.isArchive && (
              <Archive size={13} className={`shrink-0 mr-1.5 ${isActive ? 'text-[var(--on-primary)]' : 'text-[var(--ink-subtle)]'}`} />
            )}
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span
                className={`ml-1.5 px-1.5 py-0.5 rounded-full font-mono tabular-nums text-[10px] font-semibold leading-none ${
                  isActive
                    ? 'bg-white/20 text-[var(--on-primary)]'
                    : 'bg-[var(--surface-chip)] text-[var(--ink)]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
