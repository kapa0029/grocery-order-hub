import React, { useState, useRef, useEffect } from 'react';
import { X, Check, ShoppingBag, Store, Calendar, Clock, DollarSign, FileText } from 'lucide-react';

export default function NewOrderModal({
  isOpen,
  onClose,
  onSubmitOrder,
  stores = [],
  defaultStoreId = '',
  isManager = false
}) {
  const [storeId, setStoreId] = useState(() => defaultStoreId && defaultStoreId !== 'all' ? defaultStoreId : (stores[0]?.id || ''));
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [requiresSupplierOrder, setRequiresSupplierOrder] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setStoreId(defaultStoreId && defaultStoreId !== 'all' ? defaultStoreId : (stores[0]?.id || ''));
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [isOpen, defaultStoreId, stores]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !items.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmitOrder({
        storeId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: items.trim(),
        pickupDate: pickupDate.trim(),
        pickupTime: pickupTime.trim(),
        paymentStatus,
        requiresSupplierOrder,
        notes: notes.trim()
      });
      // Reset form
      setCustomerName('');
      setCustomerPhone('');
      setItems('');
      setPickupDate('');
      setPickupTime('');
      setPaymentStatus('unpaid');
      setRequiresSupplierOrder(false);
      setNotes('');
      onClose();
    } catch (err) {
      alert('Error saving order: ' + err.message);
    } finally {
      setIsSubmitting(false);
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

        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-20 px-5 py-3.5 bg-[#1E3932] text-white border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#00754A] flex items-center justify-center text-white">
              <ShoppingBag size={16} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight leading-none">
                New Customer Order
              </h2>
              <span className="text-xs text-[#d4e9e2]/80 block mt-0.5">
                Fast order intake for pre-order pickup
              </span>
            </div>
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

        {/* Form with scrollable body and sticky footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          {/* Scrollable Form Body */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4 touch-scroll overscroll-contain"
          >
            {/* Store Location Selection (Manager can switch; Staff shows assigned) */}
            {isManager && stores.length > 1 ? (
              <div className="bg-white rounded-2xl p-3 border border-[#e2dfd9]">
                <label className="block text-xs font-bold text-[#374151] mb-1 flex items-center gap-1.5">
                  <Store size={13} className="text-[#00754A]" />
                  <span>Store Location *</span>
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
            ) : null}

            {/* Customer Details */}
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] space-y-3">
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
                  placeholder="e.g. John Doe"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. (555) 123-4567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                />
              </div>
            </div>

            {/* Items Ordered */}
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9]">
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Items & Quantities *
              </label>
              <textarea
                required
                rows={3}
                placeholder="e.g. 2x Organic Whole Milk, 1x Fresh Sourdough Loaf"
                value={items}
                onChange={(e) => setItems(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[80px]"
              />
            </div>

            {/* Pickup & Payment */}
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                Pickup & Payment
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#374151] mb-1">
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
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
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Payment Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('unpaid')}
                    className={`cursor-pointer py-2.5 rounded-full text-xs font-bold transition-all min-h-[44px] ${
                      paymentStatus === 'unpaid'
                        ? 'bg-[#fdf4db] text-[#b45309] border border-[#fef3c7]'
                        : 'bg-[#f9f9f9] text-[#6b7280] border border-[#d1d5db]'
                    }`}
                  >
                    Unpaid (Pay at Pickup)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('paid')}
                    className={`cursor-pointer py-2.5 rounded-full text-xs font-bold transition-all min-h-[44px] ${
                      paymentStatus === 'paid'
                        ? 'bg-[#d4e9e2] text-[#006241] border border-[#bbf7d0]'
                        : 'bg-[#f9f9f9] text-[#6b7280] border border-[#d1d5db]'
                    }`}
                  >
                    Paid in Advance
                  </button>
                </div>
              </div>
            </div>

            {/* Supplier Order Requirement (Distributor) */}
            <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9]">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresSupplierOrder}
                  onChange={(e) => setRequiresSupplierOrder(e.target.checked)}
                  className="w-5 h-5 rounded text-[#00754A] focus:ring-[#00754A] cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-[#1E3932] block">
                    Requires Special Distributor / Supplier Order
                  </span>
                  <span className="text-[11px] text-[#5a6265]">
                    Items are not in store; manager will place order with supplier
                  </span>
                </div>
              </label>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-2xl p-3 border border-[#e2dfd9]">
              <label className="block text-xs font-bold text-[#374151] mb-1">
                Internal Order Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. VIP client, wrap in cooler bag"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
              />
            </div>
          </div>

          {/* Sticky Modal Action Footer */}
          <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-5 py-3 flex items-center justify-end gap-3 pb-safe shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-sm transition-all active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
            >
              <Check size={14} />
              <span>{isSubmitting ? 'Creating...' : 'Create Order'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
