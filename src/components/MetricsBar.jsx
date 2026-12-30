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
    <section className={`grid ${isManager ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2.5 sm:gap-3 my-3 sm:my-4 w-full max-w-full`}>
      {/* 1. Due Today Card */}
      <button
        type="button"
        className={`cursor-pointer p-3.5 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--canvas)] ${
          currentTab === 'today'
            ? 'border-[var(--accent)]'
            : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
        }`}
        style={currentTab === 'today' ? { backgroundImage: 'var(--featured-wash)' } : undefined}
        onClick={() => onSelectFilter('today')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className={`text-xl sm:text-2xl font-medium font-mono tabular-nums leading-none truncate ${currentTab === 'today' ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
            {dueTodayCount}
          </span>
          <span className="text-[10px] font-mono uppercase font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0">
            Today
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)] block truncate">
          Due Today
        </span>
      </button>

      {/* 2. Due Tomorrow Card */}
      <button
        type="button"
        className={`cursor-pointer p-3.5 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--canvas)] ${
          currentTab === 'tomorrow'
            ? 'border-[var(--accent)]'
            : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
        }`}
        style={currentTab === 'tomorrow' ? { backgroundImage: 'var(--featured-wash)' } : undefined}
        onClick={() => onSelectFilter('tomorrow')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className={`text-xl sm:text-2xl font-medium font-mono tabular-nums leading-none truncate ${currentTab === 'tomorrow' ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
            {dueTomorrowCount}
          </span>
          <span className="text-[10px] font-mono uppercase font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full bg-[var(--surface-chip)] text-[var(--ink-subtle)] border border-[var(--hairline)] shrink-0">
            Next
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)] block truncate">
          Due Tomorrow
        </span>
      </button>

      {/* 3. Supplier Queue Card (Manager Exclusive) */}
      {isManager && (
        <button
          type="button"
          className={`cursor-pointer p-3.5 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--canvas)] ${
            currentTab === 'supplier'
              ? 'border-[var(--accent)]'
              : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
          }`}
          style={currentTab === 'supplier' ? { backgroundImage: 'var(--featured-wash)' } : undefined}
          onClick={() => onSelectFilter('supplier')}
        >
          <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
            <span className={`text-xl sm:text-2xl font-medium font-mono tabular-nums leading-none truncate ${currentTab === 'supplier' ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
              {supplierQueueCount}
            </span>
            <span className="text-[10px] font-mono uppercase font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full bg-[var(--accent-wash)] text-[var(--accent)] border border-[var(--accent-line)] shrink-0">
              Supply
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--ink-muted)] block truncate">
            Supplier Queue
          </span>
        </button>
      )}

      {/* 4. Unpaid Card */}
      <button
        type="button"
        className={`cursor-pointer p-3.5 sm:p-4 rounded-[var(--r-xl)] border text-left transition-all duration-150 active:scale-[0.98] min-h-[44px] min-w-0 bg-[var(--canvas)] ${
          currentTab === 'unpaid'
            ? 'border-[var(--accent)]'
            : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
        }`}
        style={currentTab === 'unpaid' ? { backgroundImage: 'var(--featured-wash)' } : undefined}
        onClick={() => onSelectFilter('unpaid')}
      >
        <div className="flex items-baseline justify-between mb-1.5 gap-1 min-w-0">
          <span className={`text-xl sm:text-2xl font-medium font-mono tabular-nums leading-none truncate ${currentTab === 'unpaid' ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
            {unpaidCount}
          </span>
          <span className="text-[10px] font-mono uppercase font-semibold tracking-[0.02em] px-2 py-0.5 rounded-full bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--accent-line)] shrink-0">
            Unpaid
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)] block truncate">
          Unpaid Orders
        </span>
      </button>
    </section>
  );
}
