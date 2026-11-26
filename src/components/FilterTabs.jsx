import { Archive } from 'lucide-react';

export default function FilterTabs({ currentTab, onSelectTab, isManager, counts = {}, archivedCount = 0 }) {
  const scopedArchived = counts.archived !== undefined ? counts.archived : archivedCount;

  // Tabs for Manager vs Staff (Supplier Queue strictly hidden from Staff)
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
                ? 'bg-[#00754A] text-white border-[#00754A] font-bold shadow-xs'
                : 'bg-white text-[#5a6265] border-[#e2dfd9] hover:text-[#1E3932] hover:bg-[#edebe5] font-semibold'
            }`}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.isArchive && (
              <Archive size={13} className={`shrink-0 mr-1.5 ${isActive ? 'text-white' : 'text-[#5a6265]'}`} />
            )}
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span
                className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-[#edebe5] text-[#1E3932]'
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
