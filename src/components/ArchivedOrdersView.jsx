import {
  Archive,
  RotateCcw,
  Info,
  Clock,
  Phone,
  MessageCircle,
  AlertTriangle,
  PackageOpen,
  Calendar
} from 'lucide-react';
import { formatDate, formatDateTime, getArchiveRetentionInfo, getWhatsAppUrl } from '../utils/formatters';

export default function ArchivedOrdersView({
  archivedOrders = [],
  stores = [],
  searchQuery = '',
  onRestoreOrder,
  onOpenDetails
}) {
  return (
    <div className="space-y-3.5 animate-fade-in">
      {/* 1. Informational Archive Policy Banner */}
      <div
        className="bg-[var(--surface-1)] border border-[var(--hairline)] rounded-[var(--r-xl)] p-4 sm:p-5 text-[var(--ink)]"
        style={{ boxShadow: 'var(--edge-light)' }}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] flex items-center justify-center shrink-0">
            <Archive size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold text-[var(--ink)] tracking-tight">
                Archived Orders (30-Day Retention)
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--surface-3)] border border-[var(--hairline)] text-[var(--ink-muted)]">
                30-Day Retention
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              Deleted orders are safely preserved here for <strong className="text-[var(--ink)]">30 days</strong> before permanent removal. You can inspect order histories or restore any order back to active status at any time.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Archived Order List */}
      {archivedOrders.length === 0 ? (
        <div
          className="bg-[var(--surface-1)] rounded-[var(--r-xl)] p-8 sm:p-12 text-center border border-[var(--hairline)] my-4"
          style={{ boxShadow: 'var(--edge-light)' }}
        >
          <div className="w-14 h-14 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] mx-auto mb-3">
            <PackageOpen size={26} />
          </div>
          <h3 className="text-base font-semibold text-[var(--ink)]">
            No archived orders found.
          </h3>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] max-w-sm mx-auto mt-1">
            {searchQuery
              ? `No archived orders match "${searchQuery}".`
              : 'Deleted orders will automatically appear here and be preserved for 30 days.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {archivedOrders.map((order) => {
            const retention = getArchiveRetentionInfo(order.deletedAt);
            const orderStore = stores.find((s) => s.id === order.storeId);
            const deletedTimeFormatted = formatDateTime(order.deletedAt);

            return (
              <article
                key={order.id}
                className="bg-[var(--surface-1)] rounded-[var(--r-xl)] p-4 sm:p-5 border border-[var(--hairline)] hover:border-[var(--ink-muted)]/40 transition-all duration-150 relative min-w-0"
                style={{ boxShadow: 'var(--edge-light)' }}
              >
                {/* Retention Alert Ribbon */}
                <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[var(--hairline-soft)] flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                        retention.isExpiringSoon
                          ? 'bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] border border-[var(--semantic-danger)]/30'
                          : 'bg-[var(--surface-2)] text-[var(--ink-muted)] border border-[var(--hairline)]'
                      }`}
                    >
                      {retention.isExpiringSoon ? (
                        <AlertTriangle size={12} className="text-[var(--semantic-danger)] shrink-0" />
                      ) : (
                        <Clock size={12} className="text-[var(--ink-muted)] shrink-0" />
                      )}
                      <span>{retention.text}</span>
                    </span>
                  </div>

                  <div className="text-[11px] text-[var(--ink-muted)] font-normal truncate">
                    Deleted by <span className="font-medium text-[var(--ink)]">{order.deletedBy || 'Staff'}</span>
                    {deletedTimeFormatted && ` • ${deletedTimeFormatted}`}
                  </div>
                </div>

                {/* Customer Info & ShortCode */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className="font-mono tabular-nums text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-3)] text-[var(--ink-muted)] shrink-0">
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
                      <span className="text-[15px] sm:text-base font-semibold text-[var(--ink)] tracking-tight break-words">
                        {order.customerName}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink-muted)] shrink-0">
                        Archived
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--ink-muted)] shrink-0">
                        Was: {order.status ? order.status.replace(/_/g, ' ') : 'active'}
                      </span>
                    </div>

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
                        title="Send WhatsApp message"
                      >
                        <MessageCircle size={13} className="shrink-0" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0 pl-1">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        order.paymentStatus === 'paid'
                          ? 'bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]'
                          : 'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30'
                      }`}
                    >
                      {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                    </span>
                    {order.pickupDate && (
                      <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)] flex items-center gap-1 font-medium">
                        <Calendar size={11} className="shrink-0" />
                        <span>{formatDate(order.pickupDate)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Items Preview */}
                <div className="bg-[var(--surface-2)] rounded-[var(--r-md)] p-3 border border-[var(--hairline-soft)] mb-3">
                  <p className="font-mono text-xs sm:text-sm text-[var(--ink)] whitespace-pre-line break-words leading-relaxed">
                    {order.items}
                  </p>
                </div>

                {order.notes && (
                  <div className="text-xs text-[var(--semantic-warning)] bg-[var(--semantic-warning-bg)] border border-[var(--semantic-warning)]/25 rounded-[var(--r-md)] px-3 py-2 mb-3 flex items-start gap-2">
                    <span className="shrink-0">💬</span>
                    <span className="break-words text-[var(--ink)]/90">{order.notes}</span>
                  </div>
                )}

                {/* Actions Footer */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--hairline-soft)] flex-wrap">
                  <button
                    type="button"
                    className="cursor-pointer p-2.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.96]"
                    onClick={() => onOpenDetails(order)}
                    title="View full order history and details"
                    aria-label="View order details"
                  >
                    <Info size={17} />
                  </button>

                  <button
                    type="button"
                    className="cursor-pointer px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold text-xs tracking-wide transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
                    onClick={() => {
                      if (
                        confirm(
                          `Restore Order #${order.shortCode} for ${order.customerName} back to active orders?`
                        )
                      ) {
                        onRestoreOrder(order.id);
                      }
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>Restore Order</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
