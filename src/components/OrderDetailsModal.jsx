import { X, Phone, MessageCircle, Edit2, Trash2, Archive, RotateCcw } from 'lucide-react';
import { formatDate, formatTime, formatDateTime, getArchiveRetentionInfo, getWhatsAppUrl } from '../utils/formatters';

export default function OrderDetailsModal({
  isOpen,
  order,
  currentRole,
  onClose,
  onOpenEdit,
  onDeleteOrder,
  onRestoreOrder
}) {
  if (!isOpen || !order) return null;

  const isPaid = order.paymentStatus === 'paid';
  const isManager = currentRole === 'manager';
  const isArchived = Boolean(order.deletedAt);
  const retentionInfo = isArchived ? getArchiveRetentionInfo(order.deletedAt) : null;
  const historyList = Array.isArray(order.history)
    ? order.history
    : (() => {
        try {
          return JSON.parse(order.history || '[]');
        } catch {
          return [];
        }
      })();

  const handleDelete = () => {
    if (confirm(`Move Order #${order.shortCode} for ${order.customerName} to the Archived folder? It will be safely preserved for 30 days before permanent deletion.`)) {
      onDeleteOrder(order.id);
      onClose();
    }
  };

  const handleRestore = () => {
    if (onRestoreOrder) {
      onRestoreOrder(order.id);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#f2f0eb] border-t sm:border border-[#e2dfd9] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-slide-up sm:animate-scale-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto my-2 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3 sm:py-3.5 bg-[#1E3932] text-white border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#00754A] text-white shrink-0">
              #{order.shortCode}
            </span>
            <h2 className="text-sm xs:text-base sm:text-lg font-bold text-white tracking-tight truncate">
              Order Details
            </h2>
          </div>
          <button
            type="button"
            className="cursor-pointer w-9 h-9 rounded-full text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors min-h-[44px] min-w-[44px] shrink-0"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 sm:space-y-4 touch-scroll overscroll-contain">
          {/* Archived Notice Banner */}
          {isArchived && (
            <div className="bg-[#edebe9] border border-[#d6cfc4] rounded-2xl p-3.5 text-[#1E3932] flex items-start gap-2.5 shadow-xs">
              <Archive size={18} className="text-[#00754A] shrink-0 mt-0.5" />
              <div className="text-xs min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-[#1E3932]">Archived Order</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    {retentionInfo?.text}
                  </span>
                </div>
                <p className="text-[#5a6265] mt-1 leading-relaxed">
                  Deleted by <span className="font-semibold text-[#1E3932]">{order.deletedBy || 'Staff'}</span>
                  {order.deletedAt && ` on ${formatDateTime(order.deletedAt)}`}. This order will be permanently purged after 30 days.
                </p>
              </div>
            </div>
          )}

          {/* Customer Card */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9]">
            <div className="flex items-center justify-between mb-2 gap-2">
              <span className="text-sm sm:text-base font-bold text-[#1E3932] truncate">
                {order.customerName}
              </span>
              {isPaid ? (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241] shrink-0">
                  Paid
                </span>
              ) : (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7] shrink-0">
                  Unpaid
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs flex-wrap">
              <a
                href={`tel:${order.customerPhone}`}
                className="cursor-pointer font-mono font-bold text-[#006241] hover:underline min-h-[36px] flex items-center"
              >
                <Phone size={13} className="inline mr-1" />
                {order.customerPhone}
              </a>
              <span>•</span>
              <button
                type="button"
                className="cursor-pointer text-[#006241] font-bold hover:underline inline-flex items-center gap-1 min-h-[36px]"
                onClick={() => {
                  const url = getWhatsAppUrl(order.customerPhone, order.customerName, order.shortCode, order.items);
                  window.open(url, '_blank');
                }}
              >
                <MessageCircle size={13} />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Items */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#6b7280] mb-2">
              Items Ordered
            </div>
            <p className="font-mono text-xs sm:text-sm text-[#1E3932] whitespace-pre-line leading-relaxed font-medium">
              {order.items}
            </p>
          </div>

          {/* Pickup Details */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9] grid grid-cols-1 xs:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[#6b7280] block font-semibold mb-1">Pickup Date:</span>
              <span className="font-bold text-[#1E3932]">
                {order.pickupDate ? formatDate(order.pickupDate) : 'Not specified'}
              </span>
            </div>
            <div>
              <span className="text-[#6b7280] block font-semibold mb-1">Pickup Time:</span>
              <span className="font-bold text-[#1E3932]">
                {order.pickupTime || 'Anytime'}
              </span>
            </div>
          </div>

          {/* Supplier Status (Manager only) */}
          {isManager && order.requiresSupplierOrder && (
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9] text-xs">
              <span className="text-[#6b7280] block font-semibold mb-1">Supplier Distributor Status:</span>
              <span className="font-bold text-[#1E3932] capitalize">
                {order.supplierOrderStatus.replace(/_/g, ' ')}
              </span>
            </div>
          )}

          {/* Activity History */}
          {historyList.length > 0 && (
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#6b7280] mb-3">
                Order Activity Log
              </div>
              <div className="space-y-2 text-xs">
                {historyList.map((entry, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 pb-2 border-b border-[#f0eee9] last:border-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-[#1E3932] block break-words">{entry.note}</span>
                      <span className="text-[11px] text-[#6b7280]">By {entry.user}</span>
                    </div>
                    <span className="text-[10px] text-[#9ca3af] whitespace-nowrap shrink-0">
                      {formatTime(entry.time)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-4 sm:px-5 py-3 flex items-center justify-between gap-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0">
          <div>
            {!isArchived && (
              <button
                type="button"
                onClick={handleDelete}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors min-h-[44px] active:scale-[0.98]"
                title="Move Order to Archive (Soft Delete)"
                aria-label="Delete order"
              >
                <Trash2 size={15} />
                <span className="hidden xs:inline">Delete Order</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px] flex items-center justify-center transition-all active:scale-[0.98]"
            >
              Done
            </button>
            {isArchived ? (
              <button
                type="button"
                onClick={handleRestore}
                className="cursor-pointer px-5 sm:px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-xs transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={14} />
                <span>Restore Order</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEdit(order);
                }}
                className="cursor-pointer px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-xs transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <Edit2 size={14} />
                <span>Edit</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
