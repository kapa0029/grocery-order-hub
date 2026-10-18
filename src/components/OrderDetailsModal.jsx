import React from 'react';
import { X, Phone, MessageCircle, Edit2, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import { formatDate, formatTime, getWhatsAppUrl } from '../utils/formatters';

export default function OrderDetailsModal({
  isOpen,
  order,
  currentRole,
  onClose,
  onOpenEdit,
  onCancelOrder,
  onDeleteOrder
}) {
  if (!isOpen || !order) return null;

  const isPaid = order.paymentStatus === 'paid';
  const isManager = currentRole === 'manager';
  const historyList = Array.isArray(order.history)
    ? order.history
    : (() => {
        try {
          return JSON.parse(order.history || '[]');
        } catch {
          return [];
        }
      })();

  const handleCancel = () => {
    if (confirm(`Are you sure you want to cancel Order #${order.shortCode} for ${order.customerName}?`)) {
      onCancelOrder(order.id);
      onClose();
    }
  };

  const handleDelete = () => {
    if (!isManager) {
      alert('Only store managers can permanently delete orders.');
      return;
    }
    if (confirm(`Are you sure you want to permanently delete Order #${order.shortCode} for ${order.customerName}? This cannot be undone.`)) {
      onDeleteOrder(order.id);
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
        <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-5 py-3.5 bg-[#1E3932] text-white border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#00754A] text-white">
              #{order.shortCode}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Order Details
            </h2>
          </div>
          <button
            type="button"
            className="cursor-pointer w-9 h-9 rounded-full text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors min-h-[44px] min-w-[44px]"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 touch-scroll overscroll-contain">
          {/* Customer Card */}
          <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-base font-bold text-[#1E3932]">
                {order.customerName}
              </span>
              {isPaid ? (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241]">
                  Paid
                </span>
              ) : (
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#fdf4db] text-[#b45309] border border-[#fef3c7]">
                  Unpaid
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <a
                href={`tel:${order.customerPhone}`}
                className="cursor-pointer font-mono font-bold text-[#006241] hover:underline"
              >
                {order.customerPhone}
              </a>
              <span>•</span>
              <button
                type="button"
                className="cursor-pointer text-[#006241] font-bold hover:underline"
                onClick={() => {
                  const url = getWhatsAppUrl(order.customerPhone, order.customerName, order.shortCode, order.items);
                  window.open(url, '_blank');
                }}
              >
                WhatsApp
              </button>
            </div>
          </div>

          {/* Items */}
          <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#6b7280] mb-2">
              Items Ordered
            </div>
            <p className="font-mono text-xs sm:text-sm text-[#1E3932] whitespace-pre-line leading-relaxed font-medium">
              {order.items}
            </p>
          </div>

          {/* Pickup Details */}
          <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] grid grid-cols-2 gap-3 text-xs">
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
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] text-xs">
              <span className="text-[#6b7280] block font-semibold mb-1">Supplier Distributor Status:</span>
              <span className="font-bold text-[#1E3932] capitalize">
                {order.supplierOrderStatus.replace(/_/g, ' ')}
              </span>
            </div>
          )}

          {/* Activity History */}
          {historyList.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#6b7280] mb-3">
                Order Activity Log
              </div>
              <div className="space-y-2 text-xs">
                {historyList.map((entry, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 pb-2 border-b border-[#f0eee9] last:border-0 last:pb-0">
                    <div>
                      <span className="font-medium text-[#1E3932] block">{entry.note}</span>
                      <span className="text-[11px] text-[#6b7280]">By {entry.user}</span>
                    </div>
                    <span className="text-[10px] text-[#9ca3af] whitespace-nowrap">
                      {formatTime(entry.time)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-5 py-3 flex items-center justify-between pb-safe shrink-0">
          <div>
            {isManager && (
              <button
                type="button"
                onClick={handleDelete}
                className="cursor-pointer p-2.5 rounded-full text-rose-600 hover:bg-rose-50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="Delete Order (Manager)"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEdit(order);
              }}
              className="cursor-pointer px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-sm transition-all active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
            >
              <Edit2 size={14} />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
