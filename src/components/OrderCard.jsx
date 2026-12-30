import { Phone, MessageCircle, Edit2, Info, RotateCcw, PackageCheck, CheckCircle2, Clock } from 'lucide-react';
import { formatDate, getWhatsAppUrl } from '../utils/formatters';

export default function OrderCard({
  order,
  todayStr,
  currentRole,
  stores = [],
  onOpenHandover,
  onOpenEdit,
  onOpenDetails,
  onMarkSupplierOrdered,
  onMarkSupplierArrived,
  onRevertSupplierOrder
}) {
  const isDueToday = order.pickupDate && order.pickupDate === todayStr;
  const isPastDue = order.pickupDate && order.pickupDate < todayStr && order.status !== 'completed' && order.status !== 'cancelled';
  const isPaid = order.paymentStatus === 'paid';
  const isCancelled = order.status === 'cancelled';
  const isCompleted = order.status === 'completed';
  const isManager = currentRole === 'manager';

  const orderStore = stores.find((s) => s.id === order.storeId);

  let cardBorder = 'border-[var(--hairline)] hover:border-[var(--ink-muted)]/40';
  let cardBg = 'bg-[var(--surface-1)]';
  if (isCompleted) {
    cardBg = 'bg-[var(--surface-1)]/70 opacity-80';
  } else if (isCancelled) {
    cardBg = 'bg-[var(--surface-1)]/70 opacity-75';
    cardBorder = 'border-[var(--semantic-danger)]/40';
  } else if (isDueToday) {
    cardBorder = 'border-[var(--semantic-success)]/50';
  } else if (isPastDue) {
    cardBorder = 'border-[var(--semantic-warning)]/60';
  }

  const pickupDisplay = order.pickupDate
    ? `${isDueToday ? 'Today' : formatDate(order.pickupDate)}${order.pickupTime ? ` • ${order.pickupTime}` : ''}`
    : `Date: TBD${order.pickupTime ? ` • ${order.pickupTime}` : ''}`;

  return (
    <article
      className={`${cardBg} rounded-[var(--r-xl)] p-3.5 sm:p-5 border ${cardBorder} mb-3 sm:mb-3.5 transition-all duration-150 relative min-w-0`}
      style={{ boxShadow: 'var(--edge-light)' }}
    >
      {/* Top Row: Customer Info & Status Tags */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="font-mono tabular-nums text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-3)] border border-[var(--hairline)] text-[var(--ink)] shrink-0">
              #{order.shortCode}
            </span>
            {orderStore && stores.length > 1 && (
              <span
                className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink-muted)] shrink-0"
                title={`Location: ${orderStore.name}`}
              >
                {orderStore.locationCode}
              </span>
            )}
            <span className="text-[15px] sm:text-base font-semibold text-[var(--ink)] tracking-tight break-words min-w-0">
              {order.customerName}
            </span>
            {isCancelled && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] shrink-0">
                Cancelled
              </span>
            )}
            {isCompleted && (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0">
                Completed
              </span>
            )}
          </div>

          {/* Phone & WhatsApp */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <a
              href={`tel:${order.customerPhone}`}
              className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-[var(--accent-blue)] hover:underline font-mono tabular-nums font-medium py-1 px-2 -ml-1 rounded-[var(--r-md)] hover:bg-[var(--surface-2)] transition-colors min-h-[44px]"
            >
              <Phone size={13} className="shrink-0" />
              <span>{order.customerPhone}</span>
            </a>

            <button
              type="button"
              className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--semantic-success)] bg-[var(--semantic-success-bg)] hover:bg-[#15803d]/20 px-3 py-1.5 rounded-full transition-all active:scale-[0.96] min-h-[44px]"
              onClick={() => {
                const url = getWhatsAppUrl(order.customerPhone, order.customerName, order.shortCode, order.items);
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              title="Send WhatsApp pickup reminder"
            >
              <MessageCircle size={13} className="shrink-0" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Right tags */}
        <div className="flex flex-col items-end gap-1.5 shrink-0 pl-1">
          {isPaid ? (
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]">
              Paid
            </span>
          ) : (
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30">
              Unpaid
            </span>
          )}
          <span className="text-[11px] font-medium font-mono tabular-nums text-[var(--ink-muted)] flex items-center gap-1 text-right">
            <Clock size={11} className="text-[var(--ink-muted)] shrink-0" />
            <span>{pickupDisplay}</span>
          </span>
        </div>
      </div>

      {/* Items Preview */}
      <div className="bg-[var(--surface-2)] rounded-[var(--r-md)] p-3 border border-[var(--hairline-soft)] mb-3">
        <p className="font-mono text-xs sm:text-sm text-[var(--ink)] whitespace-pre-line break-words leading-relaxed">
          {order.items}
        </p>
      </div>

      {/* Special Notes */}
      {order.notes && (
        <div className="text-xs text-[var(--semantic-warning)] bg-[var(--semantic-warning-bg)] border border-[var(--semantic-warning)]/25 rounded-[var(--r-md)] px-3 py-2 mb-3 flex items-start gap-2">
          <span className="shrink-0">💬</span>
          <span className="break-words text-[var(--ink)]/90">{order.notes}</span>
        </div>
      )}

      {/* Supplier Status Handling */}
      {isManager && order.requiresSupplierOrder && !isCancelled && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-[var(--r-lg)] border mb-3 text-xs ${
            order.supplierOrderStatus === 'arrived'
              ? 'bg-[var(--semantic-success-bg)] border-[var(--semantic-success)]/30 text-[var(--semantic-success)]'
              : order.supplierOrderStatus === 'ordered'
              ? 'bg-[var(--accent-blue-ring)] border-[var(--accent-blue)]/30 text-[var(--accent-blue)]'
              : 'bg-[var(--semantic-warning-bg)] border-[var(--semantic-warning)]/30 text-[var(--semantic-warning)]'
          }`}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            {order.supplierOrderStatus === 'pending' && (
              <span className="font-semibold flex items-center gap-1">
                ⏳ Needs Supplier Order (Manager)
              </span>
            )}
            {order.supplierOrderStatus === 'ordered' && (
              <span className="font-semibold flex items-center gap-1">
                🚚 Ordered with Distributor — In Transit
              </span>
            )}
            {order.supplierOrderStatus === 'arrived' && (
              <span className="font-semibold flex items-center gap-1">
                <PackageCheck size={14} className="inline shrink-0" />
                <span>Distributor Items In Store — Ready for Pickup</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            {order.supplierOrderStatus === 'pending' && (
              <button
                type="button"
                className="cursor-pointer px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold text-xs active:scale-[0.96] transition-all min-h-[44px] flex items-center justify-center"
                onClick={() => onMarkSupplierOrdered(order.id, order.shortCode)}
              >
                Mark Ordered
              </button>
            )}
            {order.supplierOrderStatus === 'ordered' && (
              <button
                type="button"
                className="cursor-pointer px-4 py-2 rounded-full bg-[var(--semantic-success)] hover:bg-[var(--semantic-success-hover)] text-white font-semibold text-xs active:scale-[0.96] transition-all min-h-[44px] flex items-center justify-center"
                onClick={() => onMarkSupplierArrived(order.id, order.shortCode)}
              >
                Mark Arrived
              </button>
            )}
            {order.supplierOrderStatus === 'arrived' && (
              <button
                type="button"
                className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--hairline)] hover:bg-[var(--surface-3)] text-xs font-medium active:scale-[0.96] transition-all min-h-[44px]"
                onClick={() => onRevertSupplierOrder(order.id, 'ordered', order.shortCode)}
                title="Undo arrived status"
              >
                <RotateCcw size={13} />
                <span>Undo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {!isManager && order.requiresSupplierOrder && !isCancelled && (
        <div className="flex items-center gap-2 mb-3 text-xs">
          {order.supplierOrderStatus === 'arrived' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] font-semibold text-[11px]">
              <CheckCircle2 size={12} />
              <span>Items Ready for Handover</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] font-semibold text-[11px]">
              <Clock size={12} />
              <span>Preparing Stock in Store</span>
            </span>
          )}
        </div>
      )}

      {/* Actions Row */}
      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--hairline-soft)]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="cursor-pointer p-2.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.96]"
            onClick={() => onOpenDetails(order)}
            title="View order history & details"
            aria-label="View order details"
          >
            <Info size={17} />
          </button>
          {!isCompleted && !isCancelled && (
            <button
              type="button"
              className="cursor-pointer p-2.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.96]"
              onClick={() => onOpenEdit(order)}
              title="Edit order"
              aria-label="Edit order"
            >
              <Edit2 size={16} />
            </button>
          )}
        </div>

        {!isCompleted && !isCancelled && (
          <button
            type="button"
            className="cursor-pointer px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold text-xs tracking-wide transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
            onClick={() => onOpenHandover(order)}
          >
            <span>Handover & Collect</span>
          </button>
        )}
      </div>
    </article>
  );
}
