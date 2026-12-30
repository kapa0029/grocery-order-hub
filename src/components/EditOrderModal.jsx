import { useState, useEffect, useRef } from 'react';
import { X, Trash2, Check, Store, Phone, AlertCircle } from 'lucide-react';
import { formatPhoneNumber, getCursorPositionAfterFormatting, isPhoneComplete, isPhoneInvalid, getLocalDateString } from '../utils/formatters';
import ModalShell from './ui/ModalShell';

export default function EditOrderModal({
  isOpen,
  order,
  onClose,
  onUpdateOrder,
  onDeleteOrder,
  onToast,
  stores = [],
  isManager = false
}) {
  const [storeId, setStoreId] = useState(stores[0]?.id || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [requiresSupplierOrder, setRequiresSupplierOrder] = useState(false);
  const [supplierOrderStatus, setSupplierOrderStatus] = useState('pending');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollContainerRef = useRef(null);
  const phoneInputRef = useRef(null);

  useEffect(() => {
    if (order) {
      setStoreId(order.storeId || stores[0]?.id || '');
      setCustomerName(order.customerName || '');
      setCustomerPhone(order.customerPhone ? formatPhoneNumber(order.customerPhone) : '');
      setItems(order.items || '');
      setPickupDate(order.pickupDate || '');
      setPickupTime(order.pickupTime || '');
      setPaymentStatus(order.paymentStatus || 'unpaid');
      setRequiresSupplierOrder(Boolean(order.requiresSupplierOrder));
      setSupplierOrderStatus(order.supplierOrderStatus || 'pending');
      setNotes(order.notes || '');
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [order, isOpen, stores]);

  if (!isOpen || !order) return null;

  const hasChanged =
    storeId !== (order.storeId || '') ||
    customerName.trim() !== (order.customerName || '').trim() ||
    customerPhone.trim() !== (order.customerPhone || '').trim() ||
    items.trim() !== (order.items || '').trim() ||
    pickupDate.trim() !== (order.pickupDate || '').trim() ||
    pickupTime.trim() !== (order.pickupTime || '').trim() ||
    paymentStatus !== (order.paymentStatus || 'unpaid') ||
    requiresSupplierOrder !== Boolean(order.requiresSupplierOrder) ||
    supplierOrderStatus !== (order.supplierOrderStatus || 'pending') ||
    notes.trim() !== (order.notes || '').trim();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasChanged) {
      if (onToast) onToast('No changes were made');
      onClose();
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !items.trim()) {
      alert('Please fill out Customer Name, Phone, and Items');
      return;
    }

    if (isPhoneInvalid(customerPhone) || !isPhoneComplete(customerPhone)) {
      alert(
        isPhoneInvalid(customerPhone)
          ? 'Phone number cannot contain extensions. Please provide a direct 10-digit phone number without extensions.'
          : 'Please enter a complete 10-digit phone number.'
      );
      if (phoneInputRef.current) {
        phoneInputRef.current.focus();
      }
      return;
    }

    const todayStr = getLocalDateString();
    if (pickupDate && pickupDate.trim() < todayStr) {
      alert('Pickup date cannot be in the past. Please select today or a future date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        storeId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: items.trim(),
        pickupDate: pickupDate.trim(),
        pickupTime: pickupTime.trim(),
        paymentStatus,
        notes: notes.trim(),
        isOrderEdit: true
      };
      if (isManager) {
        payload.requiresSupplierOrder = requiresSupplierOrder;
        payload.supplierOrderStatus = requiresSupplierOrder ? supplierOrderStatus : 'not_needed';
      }
      await onUpdateOrder(order.id, payload);
      if (onToast) onToast(`Order #${order.shortCode} updated successfully`);
      onClose();
    } catch (err) {
      alert('Error updating order: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputFocus = (e) => {
    setTimeout(() => {
      e.target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 200);
  };

  const handlePhoneChange = (e) => {
    const input = e.target;
    const rawValue = input.value;
    const cursorPosition = input.selectionStart || 0;
    const digitsBeforeCursor = rawValue.slice(0, cursorPosition).replace(/\D/g, '').length;
    const hasPlus = rawValue.trim().startsWith('+');

    const formatted = formatPhoneNumber(rawValue);
    setCustomerPhone(formatted);

    requestAnimationFrame(() => {
      if (phoneInputRef.current) {
        const newPos = getCursorPositionAfterFormatting(formatted, digitsBeforeCursor, hasPlus, cursorPosition, rawValue);
        phoneInputRef.current.setSelectionRange(newPos, newPos);
      }
    });
  };

  const handlePhoneKeyDown = (e) => {
    if (e.key === 'Backspace' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const { selectionStart, selectionEnd, value } = e.currentTarget;
      if (selectionStart === selectionEnd && selectionStart > 0) {
        const prevChar = value[selectionStart - 1];
        if (!/\d|\+/.test(prevChar)) {
          e.preventDefault();
          let targetIndex = selectionStart - 1;
          while (targetIndex >= 0 && !/\d|\+/.test(value[targetIndex])) {
            targetIndex--;
          }
          if (targetIndex >= 0) {
            const rawBefore = value.slice(0, targetIndex);
            const rawAfter = value.slice(selectionStart);
            const digitsBefore = rawBefore.replace(/\D/g, '').length;
            const newValue = rawBefore + rawAfter;
            const formatted = formatPhoneNumber(newValue);
            setCustomerPhone(formatted);
            requestAnimationFrame(() => {
              if (phoneInputRef.current) {
                const newPos = getCursorPositionAfterFormatting(formatted, digitsBefore, formatted.startsWith('+'));
                phoneInputRef.current.setSelectionRange(newPos, newPos);
              }
            });
          }
        }
      }
    } else if (e.key === 'Delete' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const { selectionStart, selectionEnd, value } = e.currentTarget;
      if (selectionStart === selectionEnd && selectionStart < value.length) {
        const nextChar = value[selectionStart];
        if (!/\d|\+/.test(nextChar)) {
          e.preventDefault();
          let targetIndex = selectionStart;
          while (targetIndex < value.length && !/\d|\+/.test(value[targetIndex])) {
            targetIndex++;
          }
          if (targetIndex < value.length) {
            const rawBefore = value.slice(0, selectionStart);
            const rawAfter = value.slice(targetIndex + 1);
            const digitsBefore = rawBefore.replace(/\D/g, '').length;
            const newValue = rawBefore + rawAfter;
            const formatted = formatPhoneNumber(newValue);
            setCustomerPhone(formatted);
            requestAnimationFrame(() => {
              if (phoneInputRef.current) {
                const newPos = getCursorPositionAfterFormatting(formatted, digitsBefore, formatted.startsWith('+'));
                phoneInputRef.current.setSelectionRange(newPos, newPos);
              }
            });
          }
        }
      }
    }
  };

  const handlePhonePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData ? e.clipboardData.getData('text') : '';
    const input = e.currentTarget;
    const { selectionStart = 0, selectionEnd = 0, value = '' } = input;
    const combined = value.slice(0, selectionStart) + pastedText + value.slice(selectionEnd);
    const formatted = formatPhoneNumber(combined);
    setCustomerPhone(formatted);
    requestAnimationFrame(() => {
      if (phoneInputRef.current) {
        phoneInputRef.current.setSelectionRange(formatted.length, formatted.length);
      }
    });
  };

  const handleClearPhone = () => {
    setCustomerPhone('');
    if (phoneInputRef.current) {
      phoneInputRef.current.focus();
    }
  };

  const handleDeleteClick = () => {
    if (!window.confirm(`Move Order #${order.shortCode} for ${order.customerName} to the Archived folder? It will be safely preserved for 30 days before permanent deletion.`)) {
      return;
    }
    if (onDeleteOrder) {
      onDeleteOrder(order.id);
    }
    onClose();
  };

  const todayStr = getLocalDateString();

  const footer = (
    <div className="flex flex-col-reverse xs:flex-row xs:items-center justify-between gap-2.5 sm:gap-3">
      <div className="flex items-center gap-1.5 w-full xs:w-auto">
        {onDeleteOrder && (
          <button
            type="button"
            onClick={handleDeleteClick}
            className="cursor-pointer flex-1 xs:flex-initial px-4 py-2.5 rounded-full bg-[var(--semantic-danger-bg)] hover:bg-[#dc2626]/20 text-[var(--semantic-danger-ink)] border border-[var(--semantic-danger)]/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors min-h-[44px] active:scale-[0.98]"
            title="Move Order to Archive (Safely Preserved for 30 Days)"
          >
            <Trash2 size={14} />
            <span>Delete Order</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 w-full xs:w-auto">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer flex-1 xs:flex-initial px-5 py-2.5 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--hairline)] text-xs font-semibold text-[var(--ink)] min-h-[44px] flex items-center justify-center transition-all active:scale-[0.98]"
        >
          Close
        </button>
        <button
          type="submit"
          form="edit-order-form"
          disabled={isSubmitting}
          className="cursor-pointer flex-1 xs:flex-initial px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-[var(--on-primary)] text-xs font-semibold transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
        >
          <Check size={14} />
          <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Order"
      badge={`#${order.shortCode}`}
      maxWidthClass="sm:max-w-lg"
      ariaLabelledBy="edit-order-title"
      footer={footer}
    >
      <form id="edit-order-form" onSubmit={handleSubmit}>
        <div
          ref={scrollContainerRef}
          className="px-4 sm:px-5 py-4 space-y-3.5 sm:space-y-4"
        >
          {/* Store Reassignment */}
          {stores.length > 1 && (
            <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 border border-[var(--hairline)]">
              <label className="block text-xs font-semibold text-[var(--ink-muted)] mb-1.5 flex items-center gap-1.5">
                <Store size={13} className="text-[var(--accent-blue)]" />
                <span>Assigned Store Location</span>
              </label>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm font-medium focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px] cursor-pointer"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.locationCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Customer Details */}
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)] space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Customer Information
            </h3>
            <div>
              <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                onFocus={handleInputFocus}
                className="w-full px-3.5 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="edit-customer-phone" className="text-xs font-medium text-[var(--ink)] flex items-center gap-1.5 cursor-pointer">
                  <Phone size={13} className="text-[var(--accent-blue)]" />
                  <span>Phone Number *</span>
                </label>
                {customerPhone && (
                  isPhoneComplete(customerPhone) ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--semantic-success)]">
                      <Check size={12} strokeWidth={2.5} />
                      <span>Ready</span>
                    </span>
                  ) : isPhoneInvalid(customerPhone) ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--semantic-danger-ink)]">
                      <AlertCircle size={12} strokeWidth={2.5} />
                      <span>Extensions not supported</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)] font-medium">
                      {customerPhone.replace(/\D/g, '').length}/10 digits
                    </span>
                  )
                )}
              </div>
              <div className="relative flex items-center">
                <input
                  id="edit-customer-phone"
                  ref={phoneInputRef}
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="(555) 123-4567"
                  value={customerPhone}
                  onChange={handlePhoneChange}
                  onKeyDown={handlePhoneKeyDown}
                  onPaste={handlePhonePaste}
                  onFocus={handleInputFocus}
                  maxLength={25}
                  className={`w-full px-3.5 py-2.5 pr-11 rounded-[var(--r-md)] bg-[var(--surface-1)] border text-[var(--ink)] text-base sm:text-sm font-mono tabular-nums tracking-tight focus:outline-none min-h-[44px] transition-colors ${
                    isPhoneInvalid(customerPhone)
                      ? 'border-[var(--semantic-danger)] focus:shadow-[var(--shadow-blue-ring)]'
                      : 'border-[var(--hairline)] focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)]'
                  }`}
                />
                {customerPhone && (
                  <button
                    type="button"
                    onClick={handleClearPhone}
                    aria-label="Clear phone number"
                    className="absolute right-0.5 w-11 h-11 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] active:scale-95 transition-all cursor-pointer rounded-full"
                  >
                    <span className="w-5 h-5 rounded-full bg-[var(--surface-3)] flex items-center justify-center text-[var(--ink)]">
                      <X size={12} strokeWidth={2.5} />
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Items Ordered */}
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)]">
            <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
              Items &amp; Quantities *
            </label>
            <textarea
              required
              rows={3}
              value={items}
              onChange={(e) => setItems(e.target.value)}
              onFocus={handleInputFocus}
              className="w-full px-3.5 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[88px]"
            />
          </div>

          {/* Pickup & Payment */}
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)] space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Pickup &amp; Payment
            </h3>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Pickup Date
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  onFocus={handleInputFocus}
                  className="w-full px-3 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Pickup Time
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  onFocus={handleInputFocus}
                  className="w-full px-3 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                Payment Status
              </label>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentStatus('unpaid')}
                  className={`cursor-pointer py-2.5 px-3 rounded-full text-xs font-semibold transition-all min-h-[44px] flex items-center justify-center border ${
                    paymentStatus === 'unpaid'
                      ? 'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border-[var(--semantic-warning)]/40'
                      : 'bg-[var(--surface-1)] text-[var(--ink-muted)] border-[var(--hairline)] hover:text-[var(--ink)]'
                  }`}
                >
                  Unpaid
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentStatus('paid')}
                  className={`cursor-pointer py-2.5 px-3 rounded-full text-xs font-semibold transition-all min-h-[44px] flex items-center justify-center border ${
                    paymentStatus === 'paid'
                      ? 'bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] border-[var(--semantic-success)]/40'
                      : 'bg-[var(--surface-1)] text-[var(--ink-muted)] border-[var(--hairline)] hover:text-[var(--ink)]'
                  }`}
                >
                  Paid
                </button>
              </div>
            </div>
          </div>

          {/* Manager Supplier Options */}
          {isManager && (
            <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 sm:p-4 border border-[var(--hairline)] space-y-3">
              <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={requiresSupplierOrder}
                  onChange={(e) => setRequiresSupplierOrder(e.target.checked)}
                  className="w-5 h-5 rounded accent-[var(--accent-blue)] cursor-pointer shrink-0"
                />
                <div>
                  <span className="text-xs font-semibold text-[var(--ink)] block">
                    Requires Supplier / Distributor Order
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    Managed in Supplier Queue
                  </span>
                </div>
              </label>

              {requiresSupplierOrder && (
                <div className="pt-2 border-t border-[var(--hairline-soft)]">
                  <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                    Distributor Status
                  </label>
                  <select
                    value={supplierOrderStatus}
                    onChange={(e) => setSupplierOrderStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px] cursor-pointer"
                  >
                    <option value="pending">⏳ Needs to be Ordered</option>
                    <option value="ordered">🚚 Ordered with Distributor (In Transit)</option>
                    <option value="arrived">✅ Items Arrived (Ready in Store)</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Notes */}
          <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-3.5 border border-[var(--hairline)]">
            <label className="block text-xs font-medium text-[var(--ink)] mb-1.5">
              Internal Order Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onFocus={handleInputFocus}
              className="w-full px-3.5 py-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:border-[var(--accent-blue)] focus:shadow-[var(--shadow-blue-ring)] min-h-[44px]"
            />
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
