import { CheckCircle2 } from 'lucide-react';
import ModalShell from './ui/ModalShell';

export default function HandoverModal({ isOpen, order, onClose, onConfirm }) {
  if (!isOpen || !order) return null;

  const isUnpaid = order.paymentStatus === 'unpaid';

  const footer = (
    <div className="flex items-center justify-end gap-2.5 sm:gap-3">
      <button
        type="button"
        className="cursor-pointer flex-1 sm:flex-initial px-5 py-2.5 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--hairline)] text-xs font-semibold text-[var(--ink)] min-h-[44px] flex items-center justify-center transition-all active:scale-[0.97]"
        onClick={onClose}
      >
        Cancel
      </button>
      <button
        type="button"
        className="cursor-pointer flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-[var(--semantic-success)] hover:bg-[var(--semantic-success-hover)] text-white font-semibold text-xs sm:text-sm active:scale-[0.97] transition-all min-h-[44px]"
        onClick={() => onConfirm(order.id)}
      >
        <CheckCircle2 size={16} />
        <span>Confirm Handover</span>
      </button>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Customer Handover"
      subtitle={`Order #${order.shortCode} • ${order.customerName}`}
      maxWidthClass="sm:max-w-sm"
      ariaLabelledBy="handover-modal-title"
      footer={footer}
    >
      <div className="p-4 sm:p-5">
        {isUnpaid ? (
          <div className="p-4 rounded-[var(--r-lg)] bg-[var(--semantic-warning-bg)] border border-[var(--semantic-warning)]/30 text-[var(--ink)] text-xs sm:text-sm leading-relaxed">
            ⚠️ <strong className="text-[var(--semantic-warning)]">Unpaid Order:</strong> Confirm items handed over to customer and collect payment. The order will be marked <strong>Completed &amp; Paid</strong>.
          </div>
        ) : (
          <div className="p-4 rounded-[var(--r-lg)] bg-[var(--semantic-success-bg)] border border-[var(--semantic-success)]/30 text-[var(--ink)] text-xs sm:text-sm leading-relaxed">
            ✅ <strong className="text-[var(--semantic-success)]">Paid in Advance:</strong> Confirm customer handover. The order will be marked as Completed.
          </div>
        )}
      </div>
    </ModalShell>
  );
}
