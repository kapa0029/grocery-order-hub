import { useState } from 'react';
import { ShoppingBag, Building2, Store, LogOut, ChevronDown, Check, User } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';
import { parseStoreIds } from '../utils/formatters';
import UserProfileModal from './UserProfileModal';

export default function Header({ onOpenStoreModal }) {
  const { currentUser, isManager, currentStoreId, setCurrentStoreId, stores, signOut } = useAuthContext();
  const [isStoreDropdownOpen, setIsStoreDropdownOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const activeStore = stores.find((s) => s.id === currentStoreId) || stores[0];

  const hasMultipleStores = stores.length > 1;
  const userStoreIds = parseStoreIds(currentUser?.storeId);
  const hasAllAccess = userStoreIds.includes('all');
  const canSwitchStores = hasMultipleStores || hasAllAccess;

  const workplaceName = currentUser?.workplaceName || localStorage.getItem('orderhub_workplace_name') || 'OrderHub';

  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-[var(--canvas)]/85 backdrop-blur-xl text-[var(--ink)] border-b border-[var(--hairline)] transition-all pt-[env(safe-area-inset-top,0px)]">
      <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2.5">
        {/* Brand Section */}
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-1">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[var(--grad-violet)] via-[var(--grad-magenta)] to-[var(--grad-orange)] flex items-center justify-center text-white shadow-sm shrink-0">
            <ShoppingBag size={16} strokeWidth={2.25} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm sm:text-base md:text-lg font-semibold text-[var(--ink)] tracking-tight leading-none truncate max-w-[96px] xs:max-w-[140px] sm:max-w-xs md:max-w-none">
                {workplaceName}
              </h1>
              <span
                className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 border ${
                  isManager
                    ? 'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border-[var(--semantic-warning)]/30'
                    : 'bg-[var(--surface-2)] text-[var(--ink-muted)] border-[var(--hairline)]'
                }`}
              >
                {isManager ? 'Manager' : 'Staff'}
              </span>
            </div>
            <span className="text-[11px] text-[var(--ink-muted)] hidden md:block mt-0.5 font-normal truncate">
              Workplace Operations
            </span>
          </div>
        </div>

        {/* Center/Right Section: Store Switcher, Settings, Profile */}
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 shrink-0">
          {/* Store Switcher */}
          <div className="relative">
            {canSwitchStores ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
                  className="cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--ink)] text-xs font-medium border border-[var(--hairline)] transition-all active:scale-95 min-h-[44px]"
                  aria-expanded={isStoreDropdownOpen}
                  aria-label="Toggle store location"
                >
                  <Store size={14} className="text-[var(--ink-muted)] shrink-0" />
                  <span className="max-w-[56px] xs:max-w-[80px] sm:max-w-[140px] truncate text-[11px] sm:text-xs">
                    {currentStoreId === 'all'
                      ? `All (${stores.length})`
                      : activeStore
                      ? (activeStore.locationCode || activeStore.name)
                      : (stores.length === 0 ? (isManager ? '+ Add' : 'None') : 'Store')}
                  </span>
                  <ChevronDown size={12} className="text-[var(--ink-muted)] shrink-0" />
                </button>

                {isStoreDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsStoreDropdownOpen(false)}
                    />
                    <div
                      className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] max-h-[70vh] overflow-y-auto bg-[var(--surface-1)] rounded-[var(--r-lg)] border border-[var(--hairline)] py-2 z-50 text-[var(--ink)] animate-scale-up touch-scroll"
                      style={{ boxShadow: 'var(--shadow-float), var(--edge-light)' }}
                    >
                      <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Switch Store Location
                      </div>

                      {hasAllAccess && stores.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentStoreId('all');
                            setIsStoreDropdownOpen(false);
                          }}
                          className="cursor-pointer w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-2)] flex items-center justify-between transition-colors min-h-[44px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--primary)] text-[var(--on-primary)]">
                              ALL
                            </span>
                            <span className="font-semibold text-[var(--ink)] truncate">
                              All Locations ({stores.length})
                            </span>
                          </div>
                          {currentStoreId === 'all' && (
                            <Check size={14} className="text-[var(--accent-blue)] shrink-0" />
                          )}
                        </button>
                      )}

                      {stores.length === 0 ? (
                        <div className="px-3.5 py-2 text-xs text-[var(--ink-muted)]">
                          No locations created yet.
                        </div>
                      ) : (
                        stores.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setCurrentStoreId(s.id);
                              setIsStoreDropdownOpen(false);
                            }}
                            className="cursor-pointer w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[var(--surface-2)] flex items-center justify-between transition-colors min-h-[44px]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-3)] border border-[var(--hairline)] text-[var(--ink)]">
                                {s.locationCode}
                              </span>
                              <span className="truncate">{s.name}</span>
                            </div>
                            {currentStoreId === s.id && (
                              <Check size={14} className="text-[var(--accent-blue)] shrink-0" />
                            )}
                          </button>
                        ))
                      )}

                      {isManager && (
                        <div className="pt-1.5 mt-1 border-t border-[var(--hairline)] px-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsStoreDropdownOpen(false);
                              onOpenStoreModal();
                            }}
                            className="cursor-pointer w-full text-left px-2.5 py-2 text-xs font-semibold text-[var(--accent-blue)] hover:bg-[var(--surface-2)] rounded-[var(--r-md)] flex items-center gap-2 transition-colors min-h-[44px]"
                          >
                            <Building2 size={14} />
                            <span>Manage Stores & Staff</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--surface-2)] text-[var(--ink-muted)] text-xs font-medium border border-[var(--hairline)] min-h-[44px]">
                <Store size={13} className="shrink-0" />
                <span className="max-w-[56px] xs:max-w-[80px] sm:max-w-[140px] truncate text-[11px] sm:text-xs">
                  {activeStore ? (activeStore.locationCode || activeStore.name) : 'Store'}
                </span>
              </div>
            )}
          </div>

          {/* Manager Stores & Team Hub Button */}
          {isManager && (
            <button
              type="button"
              onClick={onOpenStoreModal}
              className="cursor-pointer inline-flex items-center justify-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold transition-all active:scale-95 min-h-[44px] min-w-[44px] shrink-0"
              title="Manage Stores and Staff"
              aria-label="Stores and Staff Management"
            >
              <Building2 size={15} />
              <span className="hidden sm:inline">Stores & Staff</span>
            </button>
          )}

          {/* User Profile & Sign Out */}
          <div className="flex items-center gap-1 xs:gap-1.5 pl-1 border-l border-[var(--hairline)] shrink-0">
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--ink)] text-xs font-medium border border-[var(--hairline)] transition-all active:scale-95 min-h-[44px] min-w-[44px] justify-center shrink-0"
              title={`Logged in as ${currentUser?.email || 'User'}`}
              aria-label="Open User Profile"
            >
              <div className="w-6 h-6 rounded-full bg-[var(--surface-3)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] text-xs font-semibold shrink-0">
                {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : <User size={13} />}
              </div>
              <span className="hidden sm:inline max-w-[80px] md:max-w-[110px] truncate text-xs">
                {currentUser?.name || 'Profile'}
              </span>
            </button>

            <button
              type="button"
              onClick={signOut}
              className="cursor-pointer p-2 rounded-full text-[var(--ink-muted)] hover:text-[var(--semantic-danger-ink)] bg-[var(--surface-2)] hover:bg-[var(--semantic-danger-bg)] border border-[var(--hairline)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-95 shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </div>

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </header>
  );
}
