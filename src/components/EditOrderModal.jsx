import { useState, useEffect, useRef } from 'react';
import { X, Trash2, Check, Store, Phone, AlertCircle } from 'lucide-react';
import { formatPhoneNumber, getCursorPositionAfterFormatting, isPhoneComplete, isPhoneInvalid, getLocalDateString } from '../utils/formatters';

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
      await onUpdateOrder(order.id, {
        storeId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: items.trim(),
        pickupDate: pickupDate.trim(),
        pickupTime: pickupTime.trim(),
        paymentStatus,
        requiresSupplierOrder,
        supplierOrderStatus: requiresSupplierOrder ? supplierOrderStatus : 'not_needed',
        notes: notes.trim(),
        isOrderEdit: true
      });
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in"
    >
      <div
        className="w-full max-w-lg bg-[#f2f0eb] border-t sm:border border-[#e2dfd9] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[88vh] animate-slide-up sm:animate-scale-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3 sm:py-3.5 bg-[#1E3932] text-white border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#00754A] text-white shrink-0">
              #{order.shortCode}
            </span>
            <h2 className="text-sm xs:text-base sm:text-lg font-bold text-white tracking-tight truncate">
              Edit Order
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

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 sm:space-y-4 touch-scroll overscroll-contain"
          >
            {/* Store Reassignment (Available if user has access to multiple stores) */}
            {stores.length > 1 && (
              <div className="bg-white rounded-2xl p-3 border border-[#e2dfd9]">
                <label className="block text-xs font-bold text-[#374151] mb-1 flex items-center gap-1.5">
                  <Store size={13} className="text-[#00754A]" />
                  <span>Assigned Store Location</span>
                </label>
                <select
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#1E3932] text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px] cursor-pointer"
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
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                Customer Information
              </h3>
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onFocus={handleInputFocus}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="edit-customer-phone" className="text-xs font-bold text-[#374151] flex items-center gap-1.5 cursor-pointer">
                    <Phone size={13} className="text-[#00754A]" />
                    <span>Phone Number *</span>
                  </label>
                  {customerPhone && (
                    isPhoneComplete(customerPhone) ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00754A]">
                        <Check size={12} strokeWidth={2.5} />
                        <span>Ready</span>
                      </span>
                    ) : isPhoneInvalid(customerPhone) ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                        <AlertCircle size={12} strokeWidth={2.5} />
                        <span>Extensions not supported</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#6b7280] font-medium">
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
                    className={`w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#f9f9f9] border text-[#111827] text-base sm:text-sm font-mono tracking-tight focus:outline-none focus:ring-2 min-h-[44px] transition-colors ${
                      isPhoneInvalid(customerPhone)
                        ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500'
                        : 'border-[#d1d5db] focus:ring-[#00754A]'
                    }`}
                  />
                  {customerPhone && (
                    <button
                      type="button"
                      onClick={handleClearPhone}
                      aria-label="Clear phone number"
                      className="absolute right-1 w-9 h-9 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#9ca3af] hover:text-[#374151] active:scale-95 transition-all cursor-pointer rounded-full"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#e5e7eb] hover:bg-[#d1d5db] flex items-center justify-center text-[#4b5563]">
                        <X size={12} strokeWidth={2.5} />
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Items Ordered */}
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9]">
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Items & Quantities *
              </label>
              <textarea
                required
                rows={3}
                value={items}
                onChange={(e) => setItems(e.target.value)}
                onFocus={handleInputFocus}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[80px]"
              />
            </div>

            {/* Pickup & Payment */}
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                Pickup & Payment
              </h3>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    onFocus={handleInputFocus}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Pickup Time
                  </label>
                  <input
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    onFocus={handleInputFocus}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Payment Status
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('unpaid')}
                    className={`cursor-pointer py-2.5 px-3 rounded-full text-xs font-bold transition-all min-h-[44px] flex items-center justify-center ${
                      paymentStatus === 'unpaid'
                        ? 'bg-[#fdf4db] text-[#b45309] border border-[#fef3c7] shadow-xs'
                        : 'bg-[#f9f9f9] text-[#6b7280] border border-[#d1d5db]'
                    }`}
                  >
                    Unpaid
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('paid')}
                    className={`cursor-pointer py-2.5 px-3 rounded-full text-xs font-bold transition-all min-h-[44px] flex items-center justify-center ${
                      paymentStatus === 'paid'
                        ? 'bg-[#d4e9e2] text-[#006241] border border-[#bbf7d0] shadow-xs'
                        : 'bg-[#f9f9f9] text-[#6b7280] border border-[#d1d5db]'
                    }`}
                  >
                    Paid
                  </button>
                </div>
              </div>
            </div>

            {/* Manager Supplier Options */}
            {isManager && (
              <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#e2dfd9] space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresSupplierOrder}
                    onChange={(e) => setRequiresSupplierOrder(e.target.checked)}
                    className="w-5 h-5 rounded text-[#00754A] focus:ring-[#00754A] cursor-pointer shrink-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#1E3932] block">
                      Requires Supplier / Distributor Order
                    </span>
                    <span className="text-[11px] text-[#5a6265]">
                      Managed in Supplier Queue
                    </span>
                  </div>
                </label>

                {requiresSupplierOrder && (
                  <div className="pt-2 border-t border-[#f0eee9]">
                    <label className="block text-xs font-bold text-[#374151] mb-1">
                      Distributor Status
                    </label>
                    <select
                      value={supplierOrderStatus}
                      onChange={(e) => setSupplierOrderStatus(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px] cursor-pointer"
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
            <div className="bg-white rounded-2xl p-3 border border-[#e2dfd9]">
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Internal Order Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-4 sm:px-5 py-3 flex flex-col-reverse xs:flex-row xs:items-center justify-between gap-2.5 sm:gap-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0">
            <div className="flex items-center gap-1.5 w-full xs:w-auto">
              {onDeleteOrder && (
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  className="cursor-pointer flex-1 xs:flex-initial px-4 py-2.5 rounded-full text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors min-h-[44px]"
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
                className="cursor-pointer flex-1 xs:flex-initial px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px] flex items-center justify-center"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer flex-1 xs:flex-initial px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-xs transition-all active:scale-[0.97] min-h-[44px] flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
