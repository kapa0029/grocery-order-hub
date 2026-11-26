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
      <div className="bg-[#edebe9] border border-[#d6cfc4] rounded-3xl p-4 sm:p-5 text-[#1E3932] shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1E3932] text-[#d4e9e2] flex items-center justify-center shrink-0 shadow-xs">
            <Archive size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-[#1E3932] tracking-tight">
                Archived Orders (30-Day Retention Folder)
              </h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1E3932] text-white">
                Strict 30-Day Retention
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#4b5563] mt-1 leading-relaxed">
              When an order is deleted, it is safely stored in this archive for exactly <strong>30 days</strong> before permanent removal from the database. Archived orders cannot be deleted prematurely—they remain preserved until the 30-day window completes. You can inspect complete order histories or restore any order back to active status at any time.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Archived Order List */}
      {archivedOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-[#e2dfd9] shadow-xs my-4">
          <div className="w-14 h-14 rounded-full bg-[#f2f0eb] flex items-center justify-center text-[#00754A] mx-auto mb-3">
            <PackageOpen size={28} />
          </div>
          <h3 className="text-base font-bold text-[#1E3932]">
            No archived orders found.
          </h3>
          <p className="text-xs sm:text-sm text-[#5a6265] max-w-sm mx-auto mt-1">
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
                className="bg-white rounded-3xl p-4 sm:p-5 border border-[#e2dfd9] hover:border-[#1E3932]/40 shadow-xs transition-all duration-150 relative"
              >
                {/* Retention Alert Ribbon */}
                <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#f0eee9] flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                        retention.isExpiringSoon
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-[#f4efe6] text-[#6b5832] border border-[#e6dece]'
                      }`}
                    >
                      {retention.isExpiringSoon ? (
                        <AlertTriangle size={12} className="text-rose-600 shrink-0" />
                      ) : (
                        <Clock size={12} className="text-[#00754A] shrink-0" />
                      )}
                      <span>{retention.text}</span>
                    </span>
                  </div>

                  <div className="text-[11px] text-[#6b7280] font-medium truncate">
                    Deleted by <span className="font-semibold text-[#1E3932]">{order.deletedBy || 'Staff'}</span>
                    {deletedTimeFormatted && ` • ${deletedTimeFormatted}`}
                  </div>
                </div>

                {/* Customer Info & ShortCode */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#4b5563] text-white shrink-0">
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
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 shrink-0">
                        Archived
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded-full bg-[#f2f0eb] text-[#5a6265] shrink-0">
                        Was: {order.status ? order.status.replace(/_/g, ' ') : 'active'}
                      </span>
                    </div>

                    {/* Phone & WhatsApp links */}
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
                        title="Send WhatsApp message"
                      >
                        <MessageCircle size={13} className="shrink-0" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Tags */}
                  <div className="flex flex-col items-end gap-1 shrink-0 pl-1">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        order.paymentStatus === 'paid'
                          ? 'bg-[#d4e9e2] text-[#006241]'
                          : 'bg-[#fdf4db] text-[#b45309] border border-[#fef3c7]'
                      }`}
                    >
                      {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                    </span>
                    {order.pickupDate && (
                      <span className="text-[10px] sm:text-[11px] text-[#5a6265] flex items-center gap-1 font-medium">
                        <Calendar size={11} className="text-[#00754A] shrink-0" />
                        <span>{formatDate(order.pickupDate)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Items Preview */}
                <div className="bg-[#f9f9f9] rounded-2xl p-3 border border-[#e2dfd9]/80 mb-3">
                  <p className="font-mono text-xs sm:text-sm text-[#1E3932] whitespace-pre-line leading-relaxed font-medium">
                    {order.items}
                  </p>
                </div>

                {/* Internal Notes if present */}
                {order.notes && (
                  <div className="text-xs text-[#92400e] bg-[#fef3c7]/60 border border-[#fde68a] rounded-xl px-3 py-1.5 mb-3 flex items-start gap-1.5">
                    <span className="shrink-0">💬</span>
                    <span className="break-words">{order.notes}</span>
                  </div>
                )}

                {/* Actions Footer */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0eee9] flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="cursor-pointer p-2.5 rounded-full text-[#5a6265] hover:text-[#1E3932] hover:bg-[#f2f0eb] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
                      onClick={() => onOpenDetails(order)}
                      title="View full order history and details"
                      aria-label="View order details"
                    >
                      <Info size={17} />
                    </button>
                  </div>

                  {/* Primary Restore Action Button */}
                  <button
                    type="button"
                    className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-xs tracking-wide shadow-xs transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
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
