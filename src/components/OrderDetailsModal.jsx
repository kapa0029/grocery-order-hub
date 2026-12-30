import { Phone, MessageCircle, Edit2, Trash2, Archive, RotateCcw } from 'lucide-react';
import { formatDate, formatTime, formatDateTime, getArchiveRetentionInfo, getWhatsAppUrl } from '../utils/formatters';
import ModalShell from './ui/ModalShell';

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

  const footer = (
    <div className="flex items-center justify-between gap-2.5">
      <div>
        {!isArchived && (
          <button
            type="button"
            onClick={handleDelete}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--semantic-danger-bg)] hover:bg-[#dc2626]/20 text-[var(--semantic-danger-ink)] border border-[var(--semantic-danger)]/30 text-xs font-semibold transition-colors min-h-[44px] active:scale-[0.98]"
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
          className="cursor-pointer px-5 py-2.5 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--hairline)] text-xs font-semibold text-[var(--ink)] min-h-[44px] flex items-center justify-center transition-all active:scale-[0.98]"
        >
          Done
        </button>
        {isArchived ? (
          <button
            type="button"
            onClick={handleRestore}
            className="cursor-pointer px-5 sm:px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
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
            className="cursor-pointer px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
          >
            <Edit2 size={14} />
            <span>Edit</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Order Details"
      badge={`#${order.shortCode}`}
      maxWidthClass="sm:max-w-lg"
      ariaLabelledBy="order-details-title"
      footer={footer}
    >
      <div className="px-4 sm:px-5 py-4 space-y-3.5 sm:space-y-4">
        {isArchived && (
          <div className="bg-[var(--surface-2)] border border-[var(--hairline)] rounded-[var(--r-lg)] p-3.5 text-[var(--ink)] flex items-start gap-2.5">
            <Archive size={18} className="text-[var(--ink-muted)] shrink-0 mt-0.5" />
            <div className="text-xs min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-[var(--ink)]">Archived Order</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)]">
                  {retentionInfo?.text}
                </span>
              </div>
              <p className="text-[var(--ink-muted)] mt-1 leading-relaxed">
                Deleted by <span className="font-medium text-[var(--ink)]">{order.deletedBy || 'Staff'}</span>
                {order.deletedAt && ` on ${formatDateTime(order.deletedAt)}`}. This order will be permanently purged after 30 days.
              </p>
            </div>
          </div>
        )}

        {/* Customer Card */}
        <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)]">
          <div className="flex items-center justify-between mb-2 gap-2">
            <span className="text-sm sm:text-base font-semibold text-[var(--ink)] truncate">
              {order.customerName}
            </span>
            {isPaid ? (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0">
                Paid
              </span>
            ) : (
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30 shrink-0">
                Unpaid
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs flex-wrap">
            <a
              href={`tel:${order.customerPhone}`}
              className="cursor-pointer font-mono tabular-nums font-semibold text-[var(--accent-blue)] hover:underline min-h-[44px] flex items-center"
            >
              <Phone size={13} className="inline mr-1.5" />
              {order.customerPhone}
            </a>
            <span className="text-[var(--ink-muted)]">•</span>
            <button
              type="button"
              className="cursor-pointer text-[var(--semantic-success)] font-semibold hover:underline inline-flex items-center gap-1 min-h-[44px]"
              onClick={() => {
                const url = getWhatsAppUrl(order.customerPhone, order.customerName, order.shortCode, order.items);
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
            >
              <MessageCircle size={13} />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
            Items Ordered
          </div>
          <p className="font-mono text-xs sm:text-sm text-[var(--ink)] whitespace-pre-line break-words leading-relaxed">
            {order.items}
          </p>
        </div>

        {/* Pickup Details */}
        <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)] grid grid-cols-1 xs:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[var(--ink-muted)] block font-medium mb-1">Pickup Date</span>
            <span className="font-semibold text-[var(--ink)] font-mono tabular-nums">
              {order.pickupDate ? formatDate(order.pickupDate) : 'Not specified'}
            </span>
          </div>
          <div>
            <span className="text-[var(--ink-muted)] block font-medium mb-1">Pickup Time</span>
            <span className="font-semibold text-[var(--ink)] font-mono tabular-nums">
              {order.pickupTime || 'Anytime'}
            </span>
          </div>
        </div>

        {/* Supplier Status (Manager only) */}
        {isManager && order.requiresSupplierOrder && (
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)] text-xs">
            <span className="text-[var(--ink-muted)] block font-medium mb-1">Supplier Distributor Status</span>
            <span className="font-semibold text-[var(--ink)] capitalize">
              {order.supplierOrderStatus.replace(/_/g, ' ')}
            </span>
          </div>
        )}

        {/* Activity History */}
        {historyList.length > 0 && (
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-3">
              Order Activity Log
            </div>
            <div className="space-y-2 text-xs">
              {historyList.map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--hairline-soft)] last:border-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-[var(--ink)] block break-words">{entry.note}</span>
                    <span className="text-[11px] text-[var(--ink-muted)]">By {entry.user}</span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-[var(--ink-muted)] whitespace-nowrap shrink-0">
                    {formatTime(entry.time)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
