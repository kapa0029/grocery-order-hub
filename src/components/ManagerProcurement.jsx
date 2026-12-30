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

  const supplierOrders = orders.filter(
    (o) => o.requiresSupplierOrder && o.status !== 'completed' && o.status !== 'cancelled'
  );

  const pending = supplierOrders.filter((o) => o.supplierOrderStatus === 'pending');
  const ordered = supplierOrders.filter((o) => o.supplierOrderStatus === 'ordered');
  const arrived = supplierOrders.filter((o) => o.supplierOrderStatus === 'arrived');

  if (supplierOrders.length === 0) {
    return (
      <section
        className="bg-[var(--canvas)] border border-[var(--hairline)] rounded-[var(--r-xl)] p-4 sm:p-5 mb-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[var(--canvas-soft)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] shrink-0">
              <ClipboardList size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-[var(--ink)] truncate">Supplier Queue & Distributor Orders</h3>
              <p className="text-xs text-[var(--ink-muted)] truncate">All supplier-dependent orders are up to date.</p>
            </div>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0">
            0 Pending
          </span>
        </div>
      </section>
    );
  }

  return (
    <section
      className="bg-[var(--canvas)] border border-[var(--hairline)] rounded-[var(--r-xl)] p-4 sm:p-5 mb-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-[var(--hairline)] gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[var(--canvas-soft)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] shrink-0">
            <ClipboardList size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.02em] text-[var(--accent)] block">
              Procurement
            </span>
            <h3 className="text-sm font-medium text-[var(--ink)] truncate">Supplier Queue (Distributor Ordering)</h3>
            <span className="text-xs text-[var(--ink-muted)] block truncate">
              Manager view: Items to order from vendor & shipment arrival tracking
            </span>
          </div>
        </div>
        <span className="font-mono tabular-nums text-xs font-semibold px-3 py-1 rounded-full bg-[var(--accent)] text-[var(--on-primary)] self-start sm:self-center shrink-0">
          {pending.length} to order
        </span>
      </div>

      {/* 1. Pending Section */}
      <div className="mb-5">
        <div className="text-xs font-mono uppercase tracking-[0.02em] font-semibold text-[var(--accent)] mb-2.5">
          Needs Distributor Placement ({pending.length})
        </div>

        {pending.length === 0 ? (
          <div className="p-3 rounded-[var(--r-lg)] bg-[var(--canvas-soft)] text-xs text-[var(--ink-subtle)] italic text-center border border-[var(--hairline)]">
            No items waiting to be ordered with distributor.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pending.map((order) => (
              <div
                key={order.id}
                className="p-3 sm:p-3.5 rounded-[var(--r-lg)] bg-[var(--accent-wash)] border border-[var(--accent-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded-[var(--r-sm)] bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--accent-line)] shrink-0">
                      #{order.shortCode}
                    </span>
                    <span className="font-medium text-xs text-[var(--ink)] truncate">
                      {order.customerName}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                      Pickup: {order.pickupDate ? formatDate(order.pickupDate) : 'TBD'}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-[var(--ink)] break-words">
                    🛒 {order.items}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onMarkOrdered(order.id, order.shortCode)}
                  className="cursor-pointer w-full sm:w-auto px-4 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-medium flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] min-h-[44px] shrink-0"
                >
                  <Truck size={14} />
                  <span>Mark Ordered</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Ordered Section */}
      <div className="mb-4">
        <div className="text-xs font-mono uppercase tracking-[0.02em] font-semibold text-[var(--ink)] mb-2.5">
          In Transit / Awaiting Delivery ({ordered.length})
        </div>

        {ordered.length === 0 ? (
          <div className="p-3 rounded-[var(--r-lg)] bg-[var(--canvas-soft)] text-xs text-[var(--ink-subtle)] italic text-center border border-[var(--hairline)]">
            No distributor orders currently in transit.
          </div>
        ) : (
          <div className="space-y-2.5">
            {ordered.map((order) => (
              <div
                key={order.id}
                className="p-3 sm:p-3.5 rounded-[var(--r-lg)] bg-[var(--canvas-soft)] border border-[var(--hairline-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono tabular-nums text-xs font-semibold px-2 py-0.5 rounded-[var(--r-sm)] bg-[var(--surface-chip)] border border-[var(--hairline)] text-[var(--ink)] shrink-0">
                      #{order.shortCode}
                    </span>
                    <span className="font-medium text-xs text-[var(--ink)] truncate">
                      {order.customerName}
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)] font-medium">
                      (Ordered with Distributor)
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-[var(--ink)] break-words">
                    📦 {order.items}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => onRevertSupplierOrder(order.id, 'pending', order.shortCode)}
                    className="cursor-pointer p-2.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)] min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.96]"
                    title="Revert back to Needs Ordering"
                    aria-label="Revert order"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkArrived(order.id, order.shortCode)}
                    className="cursor-pointer flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-[var(--semantic-success)] hover:bg-[var(--semantic-success-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] min-h-[44px]"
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
        <div className="pt-2 border-t border-[var(--hairline)]">
          <button
            type="button"
            onClick={() => setShowArrived(!showArrived)}
            className="cursor-pointer flex items-center justify-between w-full text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] py-2 min-h-[44px] active:scale-[0.99] transition-all"
          >
            <span>Arrived & In Store for Pickup ({arrived.length})</span>
            {showArrived ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showArrived && (
            <div className="space-y-2 mt-2">
              {arrived.map((order) => (
                <div
                  key={order.id}
                  className="p-3 rounded-[var(--r-lg)] bg-[var(--surface-2)] border border-[var(--hairline)] flex items-center justify-between text-xs text-[var(--ink-muted)] gap-2"
                >
                  <div className="truncate min-w-0">
                    <span className="font-mono font-semibold mr-2 text-[var(--ink)]">#{order.shortCode}</span>
                    <span className="font-medium text-[var(--ink)] mr-2">{order.customerName}:</span>
                    <span className="truncate">{order.items}</span>
                  </div>
                  <span className="font-semibold text-[var(--semantic-success)] px-2.5 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[10px] shrink-0">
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
