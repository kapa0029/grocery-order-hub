import { getLocalDateString, getLocalTomorrowString } from '../utils/formatters';

export default function MetricsBar({ orders, currentTab, onSelectFilter, isManager }) {
  const todayStr = getLocalDateString();
  const tomorrowStr = getLocalTomorrowString();

  const isSupplierQueueItem = (o) => Boolean(o.requiresSupplierOrder && o.supplierOrderStatus !== 'arrived');

  const dueTodayCount = orders.filter(
    (o) => o.pickupDate === todayStr && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const dueTomorrowCount = orders.filter(
    (o) => o.pickupDate === tomorrowStr && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const supplierQueueCount = orders.filter(
    (o) => isSupplierQueueItem(o) && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const unpaidCount = orders.filter(
    (o) => (o.paymentStatus || 'unpaid').toLowerCase() === 'unpaid' && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  return (
    <section className={`grid ${isManager ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2 sm:gap-3 my-3 sm:my-4 w-full max-w-full`}>
      {/* 1. Due Today Card */}
      <button
        type="button"
        className={`cursor-pointer p-3 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--surface-1)] ${
          currentTab === 'today'
            ? 'border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)]'
            : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]/40'
        }`}
        style={currentTab !== 'today' ? { boxShadow: 'var(--edge-light)' } : undefined}
        onClick={() => onSelectFilter('today')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className="text-xl sm:text-2xl font-bold text-[var(--semantic-success)] font-mono tabular-nums leading-none truncate">
            {dueTodayCount}
          </span>
          <span className="text-[9px] xs:text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0">
            Today
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink)] block truncate">
          Due Today
        </span>
      </button>

      {/* 2. Due Tomorrow Card */}
      <button
        type="button"
        className={`cursor-pointer p-3 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--surface-1)] ${
          currentTab === 'tomorrow'
            ? 'border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)]'
            : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]/40'
        }`}
        style={currentTab !== 'tomorrow' ? { boxShadow: 'var(--edge-light)' } : undefined}
        onClick={() => onSelectFilter('tomorrow')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className="text-xl sm:text-2xl font-bold text-[var(--ink)] font-mono tabular-nums leading-none truncate">
            {dueTomorrowCount}
          </span>
          <span className="text-[9px] xs:text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--ink-muted)] border border-[var(--hairline)] shrink-0">
            Next
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink)] block truncate">
          Due Tomorrow
        </span>
      </button>

      {/* 3. Supplier Queue Card (Manager Exclusive) */}
      {isManager && (
        <button
          type="button"
          className={`cursor-pointer p-3 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--surface-1)] ${
            currentTab === 'supplier'
              ? 'border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)]'
              : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]/40'
          }`}
          style={currentTab !== 'supplier' ? { boxShadow: 'var(--edge-light)' } : undefined}
          onClick={() => onSelectFilter('supplier')}
        >
          <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
            <span className="text-xl sm:text-2xl font-bold text-[var(--semantic-warning)] font-mono tabular-nums leading-none truncate">
              {supplierQueueCount}
            </span>
            <span className="text-[9px] xs:text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] shrink-0">
              Supply
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--ink)] block truncate">
            Supplier Queue
          </span>
        </button>
      )}

      {/* 4. Unpaid Card */}
      <button
        type="button"
        className={`cursor-pointer p-3 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--surface-1)] ${
          currentTab === 'unpaid'
            ? 'border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)]'
            : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]/40'
        }`}
        style={currentTab !== 'unpaid' ? { boxShadow: 'var(--edge-light)' } : undefined}
        onClick={() => onSelectFilter('unpaid')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className="text-xl sm:text-2xl font-bold text-[var(--semantic-warning)] font-mono tabular-nums leading-none truncate">
            {unpaidCount}
          </span>
          <span className="text-[9px] xs:text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] shrink-0">
            Unpaid
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink)] block truncate">
          Unpaid Orders
        </span>
      </button>
    </section>
  );
}
