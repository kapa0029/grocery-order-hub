import React, { useState, useEffect, useRef } from 'react';
import { X, Trash2, Check, Store, Clock, Calendar, AlertCircle } from 'lucide-react';

export default function EditOrderModal({
  isOpen,
  order,
  onClose,
  onUpdateOrder,
  onCancelOrder,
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

  useEffect(() => {
    if (order) {
      setStoreId(order.storeId || stores[0]?.id || '');
      setCustomerName(order.customerName || '');
      setCustomerPhone(order.customerPhone || '');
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

  const handleCancelClick = async () => {
    if (!window.confirm(`Are you sure you want to cancel Order #${order.shortCode}?`)) {
      return;
    }
    try {
      await onCancelOrder(order.id);
      if (onToast) onToast(`Order #${order.shortCode} marked Cancelled`);
      onClose();
    } catch (err) {
      alert('Error cancelling order: ' + err.message);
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
              Edit Order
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

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4 touch-scroll overscroll-contain"
          >
            {/* Store Reassignment (Manager only) */}
            {isManager && stores.length > 1 && (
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
                    Unpaid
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
                    Paid
                  </button>
                </div>
              </div>
            </div>

            {/* Manager Supplier Options */}
            {isManager && (
              <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresSupplierOrder}
                    onChange={(e) => setRequiresSupplierOrder(e.target.checked)}
                    className="w-5 h-5 rounded text-[#00754A] focus:ring-[#00754A] cursor-pointer"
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
          <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-5 py-3 flex items-center justify-between pb-safe shrink-0">
            <button
              type="button"
              onClick={handleCancelClick}
              className="cursor-pointer px-4 py-2.5 rounded-full text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 transition-colors min-h-[44px]"
            >
              <Trash2 size={14} />
              <span>Cancel Order</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer px-5 py-2.5 rounded-full border border-[#d1d5db] text-xs font-bold text-[#4b5563] hover:bg-[#f2f0eb] min-h-[44px]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer px-6 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold shadow-sm transition-all active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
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
