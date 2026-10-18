import React from 'react';

export default function MetricsBar({ orders, currentTab, onSelectFilter, isManager }) {
  const todayStr = new Date().toISOString().split('T')[0];

  const dueTodayCount = orders.filter(
    (o) => o.pickupDate === todayStr && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const supplierQueueCount = orders.filter(
    (o) => o.requiresSupplierOrder && o.supplierOrderStatus !== 'arrived' && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  const readyPickupCount = orders.filter(
    (o) => o.status === 'ready_for_pickup'
  ).length;

  const unpaidCount = orders.filter(
    (o) => o.paymentStatus === 'unpaid' && o.status !== 'completed' && o.status !== 'cancelled'
  ).length;

  return (
    <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5 my-3.5">
      {/* 1. Due Today Card */}
      <button
        type="button"
        className={`cursor-pointer p-3 sm:p-4 rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] ${
          currentTab === 'today'
            ? 'bg-white border-[#00754A] ring-2 ring-[#00754A]/20'
            : 'bg-white border-[#e2dfd9] hover:border-[#00754A]/40'
        }`}
        onClick={() => onSelectFilter('today')}
      >
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-xl sm:text-2xl font-black text-[#006241] font-mono">
            {dueTodayCount}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241]">
            Today
          </span>
        </div>
        <span className="text-xs font-bold text-[#1E3932] block truncate">
          Due Today
        </span>
      </button>

      {/* 2. Middle Metric: Manager gets 'Supplier Queue', Staff gets 'Ready for Pickup' */}
      {isManager ? (
        <button
          type="button"
          className={`cursor-pointer p-3 sm:p-4 rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] ${
            currentTab === 'supplier'
              ? 'bg-white border-[#b45309] ring-2 ring-[#b45309]/20'
              : 'bg-white border-[#e2dfd9] hover:border-[#b45309]/40'
          }`}
          onClick={() => onSelectFilter('supplier')}
        >
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xl sm:text-2xl font-black text-[#b45309] font-mono">
              {supplierQueueCount}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e]">
              Supply
            </span>
          </div>
          <span className="text-xs font-bold text-[#1E3932] block truncate">
            Supplier Queue
          </span>
        </button>
      ) : (
        <button
          type="button"
          className={`cursor-pointer p-3 sm:p-4 rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] ${
            currentTab === 'ready'
              ? 'bg-white border-[#00754A] ring-2 ring-[#00754A]/20'
              : 'bg-white border-[#e2dfd9] hover:border-[#00754A]/40'
          }`}
          onClick={() => onSelectFilter('ready')}
        >
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xl sm:text-2xl font-black text-[#006241] font-mono">
              {readyPickupCount}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241]">
              Ready
            </span>
          </div>
          <span className="text-xs font-bold text-[#1E3932] block truncate">
            Ready for Pickup
          </span>
        </button>
      )}

      {/* 3. Unpaid Card */}
      <button
        type="button"
        className={`cursor-pointer p-3 sm:p-4 rounded-3xl border text-left transition-all duration-150 active:scale-[0.98] shadow-xs min-h-[44px] ${
          currentTab === 'unpaid'
            ? 'bg-white border-[#cba258] ring-2 ring-[#cba258]/20'
            : 'bg-white border-[#e2dfd9] hover:border-[#cba258]/40'
        }`}
        onClick={() => onSelectFilter('unpaid')}
      >
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-xl sm:text-2xl font-black text-[#b45309] font-mono">
            {unpaidCount}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7]">
            Payment
          </span>
        </div>
        <span className="text-xs font-bold text-[#1E3932] block truncate">
          Unpaid Orders
        </span>
      </button>
    </section>
  );
}
