import React from 'react';
import { X, CheckCircle2, ShoppingBag } from 'lucide-react';

export default function HandoverModal({ isOpen, order, onClose, onConfirm }) {
  if (!isOpen || !order) return null;

  const isUnpaid = order.paymentStatus === 'unpaid';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#f2f0eb] border-t sm:border border-[#e2dfd9] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90dvh] sm:max-h-[85vh] animate-slide-up sm:animate-scale-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab Handle Pill */}
        <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-5 py-3.5 bg-[#1E3932] text-white border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Customer Handover
            </h2>
            <span className="text-xs text-[#d4e9e2]/80 block">
              Order #{order.shortCode} • {order.customerName}
            </span>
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

        <div className="p-5">
          {isUnpaid ? (
            <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fef3c7] text-[#92400e] text-xs sm:text-sm leading-relaxed">
              ⚠️ <strong className="text-[#b45309]">Unpaid Order:</strong> Confirm items handed over to customer and collect payment. The order will be marked <strong className="text-[#1E3932]">Completed & Paid</strong>.
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#f0fdf4] border border-[#dcfce7] text-[#166534] text-xs sm:text-sm leading-relaxed">
              ✅ <strong className="text-[#15803d]">Paid in Advance:</strong> Confirm customer handover. The order will be marked as Completed.
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 z-20 px-5 py-3.5 bg-white border-t border-[#e2dfd9] flex items-center justify-end gap-3 pb-safe shrink-0">
          <button
            type="button"
            className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cursor-pointer inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white font-bold text-xs sm:text-sm shadow-sm active:scale-[0.97] transition-all min-h-[44px]"
            onClick={() => onConfirm(order.id)}
          >
            <CheckCircle2 size={16} />
            <span>Confirm Handover</span>
          </button>
        </div>
      </div>
    </div>
  );
}
