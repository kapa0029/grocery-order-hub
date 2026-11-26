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
    <section className={`grid ${isManager ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-1.5 xs:gap-2.5 sm:gap-3.5 my-3 sm:my-3.5 w-full max-w-full`}>
      {/* 1. Due Today Card */}
      <button
        type="button"
        className={`cursor-pointer p-2 xs:p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] min-w-0 ${
          currentTab === 'today'
            ? 'bg-white border-[#00754A] ring-2 ring-[#00754A]/20'
            : 'bg-white border-[#e2dfd9] hover:border-[#00754A]/40'
        }`}
        onClick={() => onSelectFilter('today')}
      >
        <div className="flex items-baseline justify-between mb-1 gap-1 min-w-0">
          <span className="text-base xs:text-xl sm:text-2xl font-black text-[#006241] font-mono leading-none truncate">
            {dueTodayCount}
          </span>
          <span className="text-[8px] xs:text-[10px] uppercase font-bold tracking-wider px-1.5 xs:px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241] shrink-0">
            Today
          </span>
        </div>
        <span className="text-[10px] xs:text-xs font-bold text-[#1E3932] block truncate">
          Due Today
        </span>
      </button>

      {/* 2. Due Tomorrow Card */}
      <button
        type="button"
        className={`cursor-pointer p-2 xs:p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] min-w-0 ${
          currentTab === 'tomorrow'
            ? 'bg-white border-[#00754A] ring-2 ring-[#00754A]/20'
            : 'bg-white border-[#e2dfd9] hover:border-[#00754A]/40'
        }`}
        onClick={() => onSelectFilter('tomorrow')}
      >
        <div className="flex items-baseline justify-between mb-1 gap-1 min-w-0">
          <span className="text-base xs:text-xl sm:text-2xl font-black text-[#006241] font-mono leading-none truncate">
            {dueTomorrowCount}
          </span>
          <span className="text-[8px] xs:text-[10px] uppercase font-bold tracking-wider px-1.5 xs:px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241] shrink-0">
            Tomorrow
          </span>
        </div>
        <span className="text-[10px] xs:text-xs font-bold text-[#1E3932] block truncate">
          Due Tomorrow
        </span>
      </button>

      {/* 3. Supplier Queue Card (Manager Exclusive) */}
      {isManager && (
        <button
          type="button"
          className={`cursor-pointer p-2 xs:p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] min-w-0 ${
            currentTab === 'supplier'
              ? 'bg-white border-[#b45309] ring-2 ring-[#b45309]/20'
              : 'bg-white border-[#e2dfd9] hover:border-[#b45309]/40'
          }`}
          onClick={() => onSelectFilter('supplier')}
        >
          <div className="flex items-baseline justify-between mb-1 gap-1 min-w-0">
            <span className="text-base xs:text-xl sm:text-2xl font-black text-[#b45309] font-mono leading-none truncate">
              {supplierQueueCount}
            </span>
            <span className="text-[8px] xs:text-[10px] uppercase font-bold tracking-wider px-1.5 xs:px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e] shrink-0">
              Supply
            </span>
          </div>
          <span className="text-[10px] xs:text-xs font-bold text-[#1E3932] block truncate">
            Supplier Queue
          </span>
        </button>
      )}

      {/* 4. Unpaid Card */}
      <button
        type="button"
        className={`cursor-pointer p-2 xs:p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] min-w-0 ${
          currentTab === 'unpaid'
            ? 'bg-white border-[#cba258] ring-2 ring-[#cba258]/20'
            : 'bg-white border-[#e2dfd9] hover:border-[#cba258]/40'
        }`}
        onClick={() => onSelectFilter('unpaid')}
      >
        <div className="flex items-baseline justify-between mb-1 gap-1 min-w-0">
          <span className="text-lg xs:text-xl sm:text-2xl font-black text-[#b45309] font-mono leading-none">
            {unpaidCount}
          </span>
          <span className="text-[9px] xs:text-[10px] uppercase font-bold tracking-wider px-1.5 xs:px-2 py-0.5 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7] shrink-0">
            Payment
          </span>
        </div>
        <span className="text-[11px] xs:text-xs font-bold text-[#1E3932] block truncate">
          Unpaid Orders
        </span>
      </button>
    </section>
  );
}
