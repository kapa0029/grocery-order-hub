import { useState } from 'react';
import { ClipboardList, Truck, PackageCheck, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDate } from '../utils/formatters';

export default function ManagerProcurement({
  orders,
  onMarkOrdered,
  onMarkArrived,
  onRevertSupplierOrder
}) {
  const [showArrived, setShowArrived] = useState(false);

  // Filter only orders requiring supplier distributor order
  const supplierOrders = orders.filter(
    (o) => o.requiresSupplierOrder && o.status !== 'completed' && o.status !== 'cancelled'
  );

  const pending = supplierOrders.filter((o) => o.supplierOrderStatus === 'pending');
  const ordered = supplierOrders.filter((o) => o.supplierOrderStatus === 'ordered');
  const arrived = supplierOrders.filter((o) => o.supplierOrderStatus === 'arrived');

  if (supplierOrders.length === 0) {
    return (
      <section className="bg-white border border-[#e2dfd9] rounded-3xl p-5 mb-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#1E3932] flex items-center justify-center text-white">
              <ClipboardList size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1E3932]">Supplier Queue & Distributor Orders</h3>
              <p className="text-xs text-[#5a6265]">All supplier-dependent orders are up to date.</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#d4e9e2] text-[#006241]">
            0 Pending
          </span>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#e2dfd9] rounded-3xl p-4 sm:p-5 mb-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-[#f0eee9] gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#1E3932] flex items-center justify-center text-white shrink-0">
            <ClipboardList size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#1E3932]">Supplier Queue (Distributor Ordering)</h3>
            <span className="text-[11px] text-[#5a6265] block">
              Manager view: Items to order from vendor & shipment arrival tracking
            </span>
          </div>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7] self-start sm:self-center shrink-0">
          {pending.length} to order
        </span>
      </div>

      {/* 1. Pending Section (Needs to be Ordered with Distributor) */}
      <div className="mb-5">
        <div className="text-xs font-bold text-[#b45309] mb-2.5 flex items-center justify-between">
          <span>Needs Distributor Placement ({pending.length})</span>
        </div>

        {pending.length === 0 ? (
          <div className="p-3 rounded-2xl bg-[#f9f9f9] text-xs text-[#5a6265] italic text-center border border-[#e2dfd9]/60">
            No items waiting to be ordered with distributor.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pending.map((order) => (
              <div
                key={order.id}
                className="p-3 sm:p-3.5 rounded-2xl bg-[#fffbeb] border border-[#fef3c7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#fef3c7] text-[#92400e] shrink-0">
                      #{order.shortCode}
                    </span>
                    <span className="font-bold text-xs text-[#1E3932] truncate">
                      {order.customerName}
                    </span>
                    <span className="text-[11px] text-[#6b7280]">
                      Pickup: {order.pickupDate ? formatDate(order.pickupDate) : 'TBD'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#78350f] break-words">
                    🛒 {order.items}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onMarkOrdered(order.id, order.shortCode)}
                  className="cursor-pointer w-full sm:w-auto px-4 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold tracking-wide shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] min-h-[44px] shrink-0"
                >
                  <Truck size={14} />
                  <span>Mark Ordered</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Ordered Section (Placed with Distributor, Waiting on Delivery) */}
      <div className="mb-4">
        <div className="text-xs font-bold text-[#006241] mb-2.5 flex items-center justify-between">
          <span>In Transit / Awaiting Delivery ({ordered.length})</span>
        </div>

        {ordered.length === 0 ? (
          <div className="p-3 rounded-2xl bg-[#f9f9f9] text-xs text-[#5a6265] italic text-center border border-[#e2dfd9]/60">
            No distributor orders currently in transit.
          </div>
        ) : (
          <div className="space-y-2.5">
            {ordered.map((order) => (
              <div
                key={order.id}
                className="p-3 sm:p-3.5 rounded-2xl bg-[#f0fdf4] border border-[#dcfce7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#166534] shrink-0">
                      #{order.shortCode}
                    </span>
                    <span className="font-bold text-xs text-[#1E3932] truncate">
                      {order.customerName}
                    </span>
                    <span className="text-[11px] text-[#166534] font-semibold">
                      (Ordered with Distributor)
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#166534] break-words">
                    📦 {order.items}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => onRevertSupplierOrder(order.id, 'pending', order.shortCode)}
                    className="cursor-pointer p-2.5 rounded-full text-[#6b7280] hover:text-[#111827] hover:bg-black/5 min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
                    title="Revert back to Needs Ordering"
                    aria-label="Revert order"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkArrived(order.id, order.shortCode)}
                    className="cursor-pointer flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-[#1E3932] hover:bg-[#162a25] text-white text-xs font-bold tracking-wide shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] min-h-[44px]"
                  >
                    <PackageCheck size={14} />
                    <span>Items Received</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Collapsible Arrived Section */}
      {arrived.length > 0 && (
        <div className="pt-2 border-t border-[#f0eee9]">
          <button
            type="button"
            onClick={() => setShowArrived(!showArrived)}
            className="cursor-pointer flex items-center justify-between w-full text-xs font-bold text-[#6b7280] hover:text-[#1E3932] py-2 min-h-[44px] active:scale-[0.99] transition-all"
          >
            <span>Arrived & In Store for Pickup ({arrived.length})</span>
            {showArrived ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showArrived && (
            <div className="space-y-2 mt-2">
              {arrived.map((order) => (
                <div
                  key={order.id}
                  className="p-3 rounded-2xl bg-[#f9f9f9] border border-[#e2dfd9] flex items-center justify-between text-xs text-[#5a6265] gap-2"
                >
                  <div className="truncate min-w-0">
                    <span className="font-mono font-bold mr-2 text-[#1E3932]">#{order.shortCode}</span>
                    <span className="font-semibold text-[#1E3932] mr-2">{order.customerName}:</span>
                    <span className="truncate">{order.items}</span>
                  </div>
                  <span className="font-semibold text-[#00754A] px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[10px] shrink-0">
                    Ready
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
