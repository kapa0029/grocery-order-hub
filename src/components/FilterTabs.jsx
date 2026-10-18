import React from 'react';

export default function FilterTabs({ currentTab, onSelectTab, isManager }) {
  // Tabs for Manager vs Staff (Supplier Queue strictly hidden from Staff)
  const tabs = isManager
    ? [
        { id: 'today', label: 'Due Today' },
        { id: 'supplier', label: 'Supplier Queue' },
        { id: 'ready', label: 'Ready for Pickup' },
        { id: 'all', label: 'All Active' },
        { id: 'completed', label: 'Completed' }
      ]
    : [
        { id: 'today', label: 'Due Today' },
        { id: 'ready', label: 'Ready for Pickup' },
        { id: 'all', label: 'All Active' },
        { id: 'completed', label: 'Completed' }
      ];

  return (
    <nav
      className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1 mb-4 touch-scroll"
      aria-label="Order views"
    >
      {tabs.map((tab) => {
        const isActive = currentTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`cursor-pointer whitespace-nowrap px-4 py-2 rounded-full text-xs transition-all duration-150 shrink-0 min-h-[44px] active:scale-[0.97] border ${
              isActive
                ? 'bg-[#00754A] text-white border-[#00754A] font-bold shadow-sm'
                : 'bg-white text-[#5a6265] border-[#e2dfd9] hover:text-[#1E3932] hover:bg-[#edebe5] font-semibold'
            }`}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
