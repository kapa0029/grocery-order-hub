import { Calendar, Layers, Truck, Archive, Plus } from 'lucide-react';

/**
 * Thumb-reachable mobile bottom navigation dock (< 640px).
 * Respects safe-area-inset-bottom and provides 44x44px+ touch targets.
 */
export default function BottomDock({
  currentTab,
  onSelectTab,
  onOpenNewOrder,
  isManager,
  counts = {}
}) {
  const items = [
    { id: 'today', label: 'Today', icon: Calendar, count: counts.today },
    { id: 'all', label: 'Active', icon: Layers, count: counts.all },
    ...(isManager
      ? [{ id: 'supplier', label: 'Supply', icon: Truck, count: counts.supplier }]
      : []),
    { id: 'archived', label: 'Archive', icon: Archive, count: counts.archived }
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-[var(--canvas)]/95 backdrop-blur-xl border-t border-[var(--hairline)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="flex items-center justify-between gap-1 px-2 py-1.5 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`cursor-pointer relative flex-1 min-w-0 min-h-[44px] py-1 px-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.96] ${
                isActive
                  ? 'text-[var(--ink)] bg-[var(--surface-nav-pill)] border border-[var(--hairline-strong)]'
                  : 'text-[var(--ink-subtle)] hover:text-[var(--ink)]'
              }`}
            >
              <div className="relative">
                <Icon size={17} strokeWidth={isActive ? 2.25 : 1.75} />
                {item.count > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--on-primary)] font-mono tabular-nums text-[10px] font-semibold flex items-center justify-center leading-none">
                    {item.count > 99 ? '99+' : item.count}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenNewOrder}
          aria-label="Create New Order"
          className="cursor-pointer ml-1 px-4 min-h-[44px] rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-medium text-xs flex items-center justify-center gap-1 transition-all active:scale-[0.96] shrink-0"
        >
          <Plus size={16} strokeWidth={2.25} />
          <span>New</span>
        </button>
      </div>
    </nav>
  );
}
