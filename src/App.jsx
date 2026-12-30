import { useState, useMemo, useCallback, useRef } from 'react';
import Header from './components/Header';
import MetricsBar from './components/MetricsBar';
import SearchBar from './components/SearchBar';
import FilterTabs from './components/FilterTabs';
import ManagerProcurement from './components/ManagerProcurement';
import ArchivedOrdersView from './components/ArchivedOrdersView';
import OrderCard from './components/OrderCard';
import NewOrderModal from './components/NewOrderModal';
import EditOrderModal from './components/EditOrderModal';
import OrderDetailsModal from './components/OrderDetailsModal';
import HandoverModal from './components/HandoverModal';
import StoreManagementModal from './components/StoreManagementModal';
import BottomDock from './components/ui/BottomDock';
import { LoginScreen } from './components/LoginScreen';
import Toast from './components/Toast';
import { useAuthContext } from './context/AuthContext';
import { useOrders } from './hooks/useOrders';
import { getCleanPhone, getLocalDateString, getLocalTomorrowString } from './utils/formatters';
import { Plus, PackageOpen, ShoppingBag, MapPin, Store } from 'lucide-react';

export default function App() {
  const {
    currentUser,
    isManager,
    role,
    currentStoreId,
    stores,
    isLoadingAuth
  } = useAuthContext();

  const [toasts, setToasts] = useState([]);
  const lastToastRef = useRef({ message: '', time: 0 });
  const showToast = useCallback((message) => {
    const now = Date.now();
    // Prevent duplicate toast with identical message within 2 seconds
    if (lastToastRef.current.message === message && now - lastToastRef.current.time < 2000) {
      return;
    }
    lastToastRef.current = { message, time: now };

    const id = now + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleLoginSuccess = useCallback(() => {
    showToast('Welcome back!');
  }, [showToast]);

  const {
    orders,
    archivedOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    restoreOrder,
    handoverOrder,
    markSupplierOrdered,
    markSupplierArrived,
    revertSupplierOrder
  } = useOrders(showToast, currentStoreId, currentUser);

  // Filter & Search states
  const [currentTab, setCurrentTab] = useState('today');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [detailsOrder, setDetailsOrder] = useState(null);
  const [handoverTargetOrder, setHandoverTargetOrder] = useState(null);
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);

  const todayStr = useMemo(() => getLocalDateString(), []);
  const tomorrowStr = useMemo(() => getLocalTomorrowString(), []);
  const isViewingAll = currentStoreId === 'all';
  const activeStore = stores.find((s) => s.id === currentStoreId) || stores[0];
  const activeStoreLabel = isViewingAll
    ? `All Locations (${stores.length})`
    : activeStore?.name || (stores.length === 0 ? 'No Locations' : 'All Locations');

  const activeScopedOrders = useMemo(() => {
    if (currentStoreId && currentStoreId !== 'all') {
      return orders.filter((o) => (o.storeId || '') === currentStoreId);
    }
    return orders;
  }, [orders, currentStoreId]);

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

  const handleDeleteOrder = async (orderId) => {
    try {
      await deleteOrder(orderId);
      showToast('Order moved to Archived folder (auto-deletes in 30 days)');
      if (detailsOrder && detailsOrder.id === orderId) {
        setDetailsOrder(null);
      }
    } catch (err) {
      alert('Error moving order to archive: ' + err.message);
    }
  };

  const handleRestoreOrder = async (orderId) => {
    try {
      const restored = await restoreOrder(orderId);
      showToast(`Order #${restored.shortCode || ''} restored to active orders!`);
      if (detailsOrder && detailsOrder.id === orderId) {
        setDetailsOrder(null);
      }
    } catch (err) {
      alert('Error restoring order: ' + err.message);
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
    } else if (currentTab === 'tomorrow') {
      result = result.filter(
        (o) => o.pickupDate === tomorrowStr && o.status !== 'completed' && o.status !== 'cancelled'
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
      result = result.filter(
        (o) => (o.paymentStatus || 'unpaid').toLowerCase() === 'unpaid' && o.status !== 'completed' && o.status !== 'cancelled'
      );
    } else if (currentTab === 'all') {
      result = result.filter((o) => o.status !== 'completed' && o.status !== 'cancelled');
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const cleanQ = getCleanPhone(q);
      result = result.filter(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          (cleanQ && getCleanPhone(o.customerPhone).includes(cleanQ)) ||
          o.shortCode.includes(q) ||
          o.items.toLowerCase().includes(q)
      );
    }

    return result;
  }, [orders, currentStoreId, currentTab, todayStr, tomorrowStr, searchQuery]);

  const filteredArchivedOrders = useMemo(() => {
    let result = archivedOrders;

    if (currentStoreId && currentStoreId !== 'all') {
      result = result.filter((o) => o.storeId === currentStoreId);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const cleanQ = getCleanPhone(q);
      result = result.filter(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          (cleanQ && getCleanPhone(o.customerPhone).includes(cleanQ)) ||
          o.shortCode.includes(q) ||
          o.items.toLowerCase().includes(q)
      );
    }

    return result;
  }, [archivedOrders, currentStoreId, searchQuery]);

  const scopedArchivedCount = useMemo(() => {
    if (currentStoreId && currentStoreId !== 'all') {
      return archivedOrders.filter((o) => o.storeId === currentStoreId).length;
    }
    return archivedOrders.length;
  }, [archivedOrders, currentStoreId]);

  const tabCounts = useMemo(() => {
    return {
      today: activeScopedOrders.filter(
        (o) => o.pickupDate === todayStr && o.status !== 'completed' && o.status !== 'cancelled'
      ).length,
      tomorrow: activeScopedOrders.filter(
        (o) => o.pickupDate === tomorrowStr && o.status !== 'completed' && o.status !== 'cancelled'
      ).length,
      supplier: activeScopedOrders.filter(
        (o) => o.requiresSupplierOrder && o.status !== 'completed' && o.status !== 'cancelled'
      ).length,
      unpaid: activeScopedOrders.filter(
        (o) => (o.paymentStatus || 'unpaid').toLowerCase() === 'unpaid' && o.status !== 'completed' && o.status !== 'cancelled'
      ).length,
      all: activeScopedOrders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length,
      completed: activeScopedOrders.filter((o) => o.status === 'completed').length,
      archived: scopedArchivedCount
    };
  }, [activeScopedOrders, todayStr, tomorrowStr, scopedArchivedCount]);

  // Loading state
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen min-h-[100dvh] bg-[var(--canvas)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[var(--grad-violet)] via-[var(--grad-magenta)] to-[var(--grad-orange)] flex items-center justify-center text-white animate-pulse shadow-lg">
            <ShoppingBag size={22} />
          </div>
          <span className="text-sm font-medium text-[var(--ink-muted)]">Loading OrderHub...</span>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show persistent Login Screen
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-[var(--canvas)] text-[var(--ink)] flex flex-col font-sans pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:pb-24">
      {/* Toast Notifications */}
      <Toast toasts={toasts} />

      {/* Frosted Dark Header */}
      <Header
        onOpenStoreModal={() => setIsStoreModalOpen(true)}
      />

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-3 xs:px-4 sm:px-6 w-full flex-1">
        {/* Onboarding Banner if no stores exist yet */}
        {isManager && stores.length === 0 && (
          <div
            className="mt-3.5 sm:mt-4 p-4 sm:p-5 rounded-[var(--r-xl)] bg-[var(--surface-1)] border border-[var(--semantic-warning)]/40 text-[var(--ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 animate-fade-in"
            style={{ boxShadow: 'var(--edge-light)' }}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--semantic-warning-bg)] border border-[var(--semantic-warning)]/30 flex items-center justify-center shrink-0 text-[var(--semantic-warning)]">
                <Store size={20} />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-sm text-[var(--ink)]">Welcome to Your Workplace Hub!</h3>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                  You haven&apos;t set up any store or fulfillment locations yet. Create your first location to start taking customer pre-orders and onboarding team members.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsStoreModalOpen(true)}
              className="cursor-pointer w-full sm:w-auto px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold tracking-wide shrink-0 flex items-center justify-center gap-1.5 min-h-[44px] transition-all active:scale-[0.98]"
            >
              <Plus size={15} />
              <span>Create Location</span>
            </button>
          </div>
        )}

        {/* Active Store Location Banner */}
        <div className="mt-3 sm:mt-3.5 flex items-center justify-between text-xs font-medium text-[var(--ink-muted)] px-1 gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin size={13} className="text-[var(--accent-blue)] shrink-0" />
            <span className="font-semibold text-[var(--ink)] truncate max-w-[180px] xs:max-w-xs sm:max-w-md">{activeStoreLabel}</span>
            {!isViewingAll && activeStore?.address && (
              <span className="hidden sm:inline text-[var(--ink-muted)] truncate">({activeStore.address})</span>
            )}
          </div>
          <div className="font-mono tabular-nums text-[11px] font-medium text-[var(--ink-muted)] shrink-0">
            {currentTab === 'archived'
              ? `${filteredArchivedOrders.length} ${filteredArchivedOrders.length === 1 ? 'Archived Order' : 'Archived Orders'}`
              : `${filteredOrders.length} ${filteredOrders.length === 1 ? 'Order' : 'Orders'}`}
          </div>
        </div>

        {/* Dashboard Metrics Bar */}
        <MetricsBar
          orders={activeScopedOrders}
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
          counts={tabCounts}
          archivedCount={scopedArchivedCount}
        />

        {/* MANAGER EXCLUSIVE: Supplier Queue & Distributor Checklist */}
        {/* Strictly shown ONLY on the dedicated Supplier Queue tab */}
        {isManager && currentTab === 'supplier' && (
          <ManagerProcurement
            orders={orders.filter(o => !currentStoreId || currentStoreId === 'all' || o.storeId === currentStoreId)}
            onMarkOrdered={handleMarkSupplierOrdered}
            onMarkArrived={handleMarkSupplierArrived}
            onRevertSupplierOrder={handleRevertSupplierOrder}
          />
        )}

        {/* Main Orders Display: Active List or Archived Folder View */}
        {currentTab === 'archived' ? (
          <ArchivedOrdersView
            archivedOrders={filteredArchivedOrders}
            stores={stores}
            searchQuery={searchQuery}
            onRestoreOrder={handleRestoreOrder}
            onOpenDetails={(o) => setDetailsOrder(o)}
          />
        ) : (
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div
                className="bg-[var(--surface-1)] rounded-[var(--r-xl)] p-8 sm:p-12 text-center border border-[var(--hairline)] my-4"
                style={{ boxShadow: 'var(--edge-light)' }}
              >
                <div className="w-14 h-14 rounded-full bg-[var(--surface-2)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] mx-auto mb-3">
                  <PackageOpen size={26} />
                </div>
                <h3 className="text-base font-semibold text-[var(--ink)]">
                  No orders in this category.
                </h3>
                {searchQuery && (
                  <p className="text-xs sm:text-sm text-[var(--ink-muted)] max-w-sm mx-auto mt-1">
                    No matching customer orders found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
              </div>
            ) : (
              filteredOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  todayStr={todayStr}
                  currentRole={role}
                  stores={stores}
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
        )}
      </main>

      {/* Desktop/Tablet Floating Primary CTA */}
      <button
        type="button"
        className="hidden sm:flex cursor-pointer fixed bottom-6 right-6 w-14 h-14 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] shadow-[var(--shadow-float)] items-center justify-center z-40 transition-all duration-150 active:scale-95 min-h-[56px] min-w-[56px]"
        onClick={() => setIsNewOrderOpen(true)}
        aria-label="Create New Order"
        title="Quick Order Intake (+)"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {/* Mobile Thumb-Reachable Bottom Dock */}
      <BottomDock
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenNewOrder={() => setIsNewOrderOpen(true)}
        isManager={isManager}
        counts={tabCounts}
      />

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
          onDeleteOrder={handleDeleteOrder}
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
          onDeleteOrder={handleDeleteOrder}
          onRestoreOrder={handleRestoreOrder}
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
