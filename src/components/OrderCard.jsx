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

  // Starbucks border & elevation styling
  let cardBorder = 'border-[#e2dfd9] hover:border-[#00754A]/50';
  let cardBg = 'bg-white';
  if (isCompleted) {
    cardBg = 'bg-[#f7f6f2] opacity-85';
  } else if (isCancelled) {
    cardBg = 'bg-[#faf8f5] opacity-75 border-rose-200';
  } else if (isDueToday) {
    cardBorder = 'border-[#00754A] shadow-md shadow-[#00754A]/5';
  } else if (isPastDue) {
    cardBorder = 'border-[#cba258] shadow-md shadow-[#cba258]/10';
  }

  const pickupDisplay = order.pickupDate
    ? `${isDueToday ? 'Today' : formatDate(order.pickupDate)} ${order.pickupTime ? `• ${order.pickupTime}` : ''}`
    : `Date: TBD ${order.pickupTime ? `• ${order.pickupTime}` : ''}`;

  return (
    <article
      className={`${cardBg} rounded-3xl p-3.5 sm:p-5 border ${cardBorder} shadow-xs mb-3 sm:mb-3.5 transition-all duration-150 relative`}
    >
      {/* Top Row: Customer Info & Status Tags */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#1E3932] text-white shrink-0">
              #{order.shortCode}
            </span>
            {orderStore && stores.length > 1 && (
              <span
                className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241] shrink-0"
                title={`Location: ${orderStore.name}`}
              >
                {orderStore.locationCode}
              </span>
            )}
            <span className="text-sm sm:text-base font-bold text-[#1E3932] tracking-tight break-words">
              {order.customerName}
            </span>
            {isCancelled && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 shrink-0">
                Cancelled
              </span>
            )}
            {isCompleted && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241] shrink-0">
                Completed
              </span>
            )}
          </div>

          {/* Phone & WhatsApp */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <a
              href={`tel:${order.customerPhone}`}
              className="cursor-pointer inline-flex items-center gap-1 text-xs text-[#006241] hover:text-[#00754A] font-semibold py-1 px-2 -ml-1 rounded-lg hover:bg-[#d4e9e2]/30 transition-colors min-h-[38px] sm:min-h-[44px]"
            >
              <Phone size={13} className="shrink-0" />
              <span>{order.customerPhone}</span>
            </a>

            <button
              type="button"
              className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold text-[#006241] bg-[#d4e9e2]/50 hover:bg-[#d4e9e2] px-2.5 py-1.5 rounded-full transition-all active:scale-[0.96] min-h-[38px] sm:min-h-[44px]"
              onClick={() => {
                const url = getWhatsAppUrl(order.customerPhone, order.customerName, order.shortCode, order.items);
                window.open(url, '_blank');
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
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241]">
              Paid
            </span>
          ) : (
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7]">
              Unpaid
            </span>
          )}
          <span className="text-[10px] xs:text-[11px] font-semibold text-[#5a6265] flex items-center gap-1 text-right">
            <Clock size={11} className="text-[#00754A] shrink-0" />
            <span>{pickupDisplay}</span>
          </span>
        </div>
      </div>

      {/* Items Preview */}
      <div className="bg-[#f9f9f9] rounded-2xl p-3 border border-[#e2dfd9]/80 mb-3">
        <p className="font-mono text-xs sm:text-sm text-[#1E3932] whitespace-pre-line leading-relaxed font-medium">
          {order.items}
        </p>
      </div>

      {/* Special Notes */}
      {order.notes && (
        <div className="text-xs text-[#92400e] bg-[#fef3c7]/60 border border-[#fde68a] rounded-xl px-3 py-1.5 mb-3 flex items-start gap-1.5">
          <span className="shrink-0">💬</span>
          <span className="break-words">{order.notes}</span>
        </div>
      )}

      {/* Supplier Status Handling */}
      {/* CASE 1: Manager Mode -> Full Supplier Details & Controls */}
      {isManager && order.requiresSupplierOrder && !isCancelled && (
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl border mb-3 text-xs ${
          order.supplierOrderStatus === 'arrived'
            ? 'bg-[#f0fdf4] border-[#dcfce7] text-[#166534]'
            : order.supplierOrderStatus === 'ordered'
            ? 'bg-[#eff6ff] border-[#dbeafe] text-[#1e40af]'
            : 'bg-[#fffbeb] border-[#fef3c7] text-[#b45309]'
        }`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            {order.supplierOrderStatus === 'pending' && (
              <span className="font-bold flex items-center gap-1">
                ⏳ Needs Supplier Order (Manager)
              </span>
            )}
            {order.supplierOrderStatus === 'ordered' && (
              <span className="font-bold flex items-center gap-1">
                🚚 Ordered with Distributor — In Transit
              </span>
            )}
            {order.supplierOrderStatus === 'arrived' && (
              <span className="font-bold flex items-center gap-1">
                <PackageCheck size={14} className="inline text-[#00754A] shrink-0" />
                <span>Distributor Items In Store — Ready for Pickup</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            {order.supplierOrderStatus === 'pending' && (
              <button
                type="button"
                className="cursor-pointer px-4 py-2 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-xs active:scale-[0.96] transition-all min-h-[44px] flex items-center justify-center shadow-xs"
                onClick={() => onMarkSupplierOrdered(order.id, order.shortCode)}
              >
                Mark Ordered
              </button>
            )}
            {order.supplierOrderStatus === 'ordered' && (
              <button
                type="button"
                className="cursor-pointer px-4 py-2 rounded-full bg-[#1E3932] hover:bg-[#162a25] text-white font-bold text-xs active:scale-[0.96] transition-all min-h-[44px] flex items-center justify-center shadow-xs"
                onClick={() => onMarkSupplierArrived(order.id, order.shortCode)}
              >
                Mark Arrived
              </button>
            )}
            {order.supplierOrderStatus === 'arrived' && (
              <button
                type="button"
                className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-[#4b5563] border border-[#d1d5db] text-xs font-semibold active:scale-[0.96] transition-all min-h-[44px]"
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

      {/* CASE 2: Staff Mode -> Discreet order preparation status (Distributor details are completely hidden) */}
      {!isManager && order.requiresSupplierOrder && !isCancelled && (
        <div className="flex items-center gap-2 mb-3 text-xs">
          {order.supplierOrderStatus === 'arrived' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#d4e9e2] text-[#006241] font-bold text-[11px]">
              <CheckCircle2 size={12} />
              <span>Items Ready for Handover</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fdf4db] text-[#92400e] font-bold text-[11px]">
              <Clock size={12} />
              <span>Preparing Stock in Store</span>
            </span>
          )}
        </div>
      )}

      {/* Actions Row */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0eee9]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="cursor-pointer p-2.5 rounded-full text-[#5a6265] hover:text-[#1E3932] hover:bg-[#f2f0eb] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
            onClick={() => onOpenDetails(order)}
            title="View order history & details"
            aria-label="View order details"
          >
            <Info size={17} />
          </button>
          {!isCompleted && !isCancelled && (
            <button
              type="button"
              className="cursor-pointer p-2.5 rounded-full text-[#5a6265] hover:text-[#1E3932] hover:bg-[#f2f0eb] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
              onClick={() => onOpenEdit(order)}
              title="Edit order"
              aria-label="Edit order"
            >
              <Edit2 size={16} />
            </button>
          )}
        </div>

        {/* Primary Handover / Pickup Action */}
        {!isCompleted && !isCancelled && (
          <button
            type="button"
            className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-xs tracking-wide shadow-xs transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
            onClick={() => onOpenHandover(order)}
          >
            <span>Handover & Collect</span>
          </button>
        )}
      </div>
    </article>
  );
}
