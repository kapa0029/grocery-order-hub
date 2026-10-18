import React, { useState, useMemo, useCallback } from 'react';
import Header from './components/Header';
import MetricsBar from './components/MetricsBar';
import SearchBar from './components/SearchBar';
import FilterTabs from './components/FilterTabs';
import ManagerProcurement from './components/ManagerProcurement';
import OrderCard from './components/OrderCard';
import NewOrderModal from './components/NewOrderModal';
import EditOrderModal from './components/EditOrderModal';
import OrderDetailsModal from './components/OrderDetailsModal';
import HandoverModal from './components/HandoverModal';
import StoreManagementModal from './components/StoreManagementModal';
import { LoginScreen } from './components/LoginScreen';
import Toast from './components/Toast';
import { useAuthContext } from './context/AuthContext';
import { useOrders } from './hooks/useOrders';
import { Plus, PackageOpen, ShoppingBag, MapPin, Store } from 'lucide-react';

export default function App() {
  const {
    currentUser,
    isManager,
    role,
    currentStoreId,
    setCurrentStoreId,
    stores,
    isLoadingAuth
  } = useAuthContext();

  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((message) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const {
    orders,
    syncStatus,
    createOrder,
    updateOrder,
    deleteOrder,
    handoverOrder,
    markSupplierOrdered,
    markSupplierArrived,
    revertSupplierOrder,
    cancelOrder
  } = useOrders(showToast, currentStoreId, currentUser?.name);

  // Filter & Search states
  const [currentTab, setCurrentTab] = useState('today');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [detailsOrder, setDetailsOrder] = useState(null);
  const [handoverTargetOrder, setHandoverTargetOrder] = useState(null);
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const activeStore = stores.find((s) => s.id === currentStoreId) || stores[0];

  // Supplier action handlers (Manager exclusive)
  const handleMarkSupplierOrdered = async (orderId, shortCode) => {
    if (!isManager) return;
    try {
      await markSupplierOrdered(orderId);
      showToast(`Order #${shortCode || ''} marked Ordered with distributor!`);
    } catch (err) {
      alert('Error updating order: ' + err.message);
    }
  };

  const handleMarkSupplierArrived = async (orderId, shortCode) => {
    if (!isManager) return;
    try {
      await markSupplierArrived(orderId);
      showToast(`Order #${shortCode || ''} arrived! Ready for customer pickup.`);
    } catch (err) {
      alert('Error updating order: ' + err.message);
    }
  };

  const handleRevertSupplierOrder = async (orderId, targetStatus, shortCode) => {
    if (!isManager) return;
    try {
      await revertSupplierOrder(orderId, targetStatus);
      showToast(`Order #${shortCode || ''} status reverted to ${targetStatus}`);
    } catch (err) {
      alert('Error updating order: ' + err.message);
    }
  };

  const handleHandoverConfirm = async (orderId) => {
    try {
      await handoverOrder(orderId);
      showToast('Order completed & marked Paid!');
      setHandoverTargetOrder(null);
    } catch (err) {
      alert('Error completing handover: ' + err.message);
    }
  };

  // Filtered Orders Calculation
  const filteredOrders = useMemo(() => {
    let result = orders;

    // Filter by store if set and not 'all'
    if (currentStoreId && currentStoreId !== 'all') {
      result = result.filter((o) => o.storeId === currentStoreId);
    }

    // Filter by tab
    if (currentTab === 'today') {
      result = result.filter(
        (o) => o.pickupDate === todayStr && o.status !== 'completed' && o.status !== 'cancelled'
      );
    } else if (currentTab === 'ready') {
      result = result.filter(
        (o) => o.status === 'ready_for_pickup'
      );
    } else if (currentTab === 'supplier') {
      // Manager only
      result = result.filter(
        (o) => o.requiresSupplierOrder && o.status !== 'completed' && o.status !== 'cancelled'
      );
    } else if (currentTab === 'completed') {
      result = result.filter((o) => o.status === 'completed');
    } else if (currentTab === 'cancelled') {
      result = result.filter((o) => o.status === 'cancelled');
    } else if (currentTab === 'unpaid') {
      result = result.filter((o) => o.paymentStatus === 'unpaid' && o.status !== 'completed' && o.status !== 'cancelled');
    } else if (currentTab === 'all') {
      result = result.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          o.shortCode.includes(q) ||
          o.items.toLowerCase().includes(q)
      );
    }

    return result;
  }, [orders, currentStoreId, currentTab, todayStr, searchQuery]);

  // Loading state
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#f2f0eb] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#1E3932] flex items-center justify-center text-white animate-pulse">
            <ShoppingBag size={24} className="text-[#d4e9e2]" />
          </div>
          <span className="text-sm font-bold text-[#1E3932]">Loading OrderHub...</span>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show persistent Login Screen
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={() => showToast('Welcome back!')} />;
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#f2f0eb] text-[#212121] flex flex-col font-sans pb-24">
      {/* Toast Notifications */}
      <Toast toasts={toasts} />

      {/* Starbucks Themed Header */}
      <Header
        syncStatus={syncStatus}
        onOpenStoreModal={() => setIsStoreModalOpen(true)}
      />

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 w-full flex-1">
        {/* Onboarding Banner if no stores exist yet */}
        {isManager && stores.length === 0 && (
          <div className="mt-4 p-5 rounded-3xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-200 flex items-center justify-center shrink-0 text-amber-800">
                <Store size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-amber-950">Welcome to Your Workplace Hub!</h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  You haven't set up any store or fulfillment locations yet. Create your first location to start taking customer pre-orders and onboarding team members.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsStoreModalOpen(true)}
              className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold tracking-wide shadow-sm shrink-0 flex items-center justify-center gap-1.5 min-h-[44px] transition-all active:scale-[0.98]"
            >
              <Plus size={15} />
              <span>Create Location</span>
            </button>
          </div>
        )}

        {/* Active Store Location Banner */}
        <div className="mt-3.5 flex items-center justify-between text-xs font-medium text-[#5a6265] px-1">
          <div className="flex items-center gap-1.5">
            <MapPin size={13} className="text-[#00754A]" />
            <span className="font-bold text-[#1E3932]">{activeStore?.name || (stores.length === 0 ? 'No Locations' : 'All Stores')}</span>
            {activeStore?.address && (
              <span className="hidden sm:inline text-[#6b7280]">({activeStore.address})</span>
            )}
          </div>
          <div className="text-[11px] font-semibold text-[#6b7280]">
            {filteredOrders.length} {filteredOrders.length === 1 ? 'Order' : 'Orders'} displayed
          </div>
        </div>

        {/* Dashboard Metrics Bar */}
        <MetricsBar
          orders={orders.filter(o => !currentStoreId || currentStoreId === 'all' || (o.storeId || '') === currentStoreId)}
          currentTab={currentTab}
          onSelectFilter={(tab) => setCurrentTab(tab)}
          isManager={isManager}
        />

        {/* Search Bar & Order Intake Trigger */}
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNewOrder={() => setIsNewOrderOpen(true)}
        />

        {/* Filter Navigation Tabs */}
        <FilterTabs
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isManager={isManager}
        />

        {/* MANAGER EXCLUSIVE: Supplier Queue & Distributor Checklist */}
        {/* Strictly hidden if not a store manager */}
        {isManager && (currentTab === 'supplier' || currentTab === 'today' || currentTab === 'all') && (
          <ManagerProcurement
            orders={orders.filter(o => !currentStoreId || currentStoreId === 'all' || o.storeId === currentStoreId)}
            onMarkOrdered={handleMarkSupplierOrdered}
            onMarkArrived={handleMarkSupplierArrived}
            onRevertSupplierOrder={handleRevertSupplierOrder}
          />
        )}

        {/* Order Cards List */}
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-[#e2dfd9] shadow-xs my-4">
              <div className="w-14 h-14 rounded-full bg-[#f2f0eb] flex items-center justify-center text-[#00754A] mx-auto mb-3">
                <PackageOpen size={28} />
              </div>
              <h3 className="text-base font-bold text-[#1E3932] mb-1">
                No Orders in this View
              </h3>
              <p className="text-xs sm:text-sm text-[#5a6265] max-w-sm mx-auto mb-4">
                {searchQuery
                  ? `No matching customer orders found for "${searchQuery}".`
                  : currentTab === 'today'
                  ? 'No pickups scheduled for today at this location.'
                  : currentTab === 'supplier'
                  ? 'All distributor orders have arrived or none are required.'
                  : 'Orders placed for this location will appear here.'}
              </p>
              <button
                type="button"
                className="cursor-pointer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold transition-all active:scale-[0.97] min-h-[44px]"
                onClick={() => setIsNewOrderOpen(true)}
              >
                <Plus size={15} />
                <span>Create New Order</span>
              </button>
            </div>
          ) : (
            filteredOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                todayStr={todayStr}
                currentRole={role}
                onOpenHandover={(o) => setHandoverTargetOrder(o)}
                onOpenEdit={(o) => setEditingOrder(o)}
                onOpenDetails={(o) => setDetailsOrder(o)}
                onMarkSupplierOrdered={handleMarkSupplierOrdered}
                onMarkSupplierArrived={handleMarkSupplierArrived}
                onRevertSupplierOrder={handleRevertSupplierOrder}
              />
            ))
          )}
        </div>
      </main>

      {/* Starbucks Signature "Frap" Floating Circular Order CTA */}
      <button
        type="button"
        className="cursor-pointer fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[#00754A] hover:bg-[#006241] text-white shadow-xl shadow-[#00754A]/35 flex items-center justify-center z-40 transition-all duration-150 active:scale-95 min-h-[56px] min-w-[56px]"
        onClick={() => setIsNewOrderOpen(true)}
        aria-label="Create New Order"
        title="Quick Order Intake (+)"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {/* Modals */}
      {isNewOrderOpen && (
        <NewOrderModal
          isOpen={isNewOrderOpen}
          onClose={() => setIsNewOrderOpen(false)}
          onSubmitOrder={async (newOrder) => {
            const saved = await createOrder(newOrder);
            showToast(`Order #${saved.shortCode} created successfully!`);
          }}
          stores={stores}
          defaultStoreId={currentStoreId}
          isManager={isManager}
        />
      )}

      {editingOrder && (
        <EditOrderModal
          isOpen={Boolean(editingOrder)}
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
          onUpdateOrder={updateOrder}
          onCancelOrder={cancelOrder}
          onToast={showToast}
          stores={stores}
          isManager={isManager}
        />
      )}

      {detailsOrder && (
        <OrderDetailsModal
          isOpen={Boolean(detailsOrder)}
          order={detailsOrder}
          currentRole={role}
          onClose={() => setDetailsOrder(null)}
          onOpenEdit={(o) => {
            setDetailsOrder(null);
            setEditingOrder(o);
          }}
          onCancelOrder={cancelOrder}
          onDeleteOrder={deleteOrder}
        />
      )}

      {handoverTargetOrder && (
        <HandoverModal
          isOpen={Boolean(handoverTargetOrder)}
          order={handoverTargetOrder}
          onClose={() => setHandoverTargetOrder(null)}
          onConfirm={handleHandoverConfirm}
        />
      )}

      {isStoreModalOpen && (
        <StoreManagementModal
          isOpen={isStoreModalOpen}
          onClose={() => setIsStoreModalOpen(false)}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
