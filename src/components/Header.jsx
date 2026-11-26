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
    <header className="sticky top-0 z-40 w-full max-w-full bg-[#1E3932] text-white border-b border-[#2b5148] shadow-md transition-all pt-[env(safe-area-inset-top,0px)]">
      <div className="w-full max-w-5xl mx-auto px-2.5 xs:px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1 xs:gap-1.5 sm:gap-2.5">
        {/* Brand Section */}
        <div className="flex items-center gap-1.5 xs:gap-2 min-w-0 flex-1 mr-1">
          <div className="w-7 h-7 xs:w-8 xs:h-8 sm:w-9 sm:h-9 rounded-full bg-[#00754A] flex items-center justify-center text-white shadow-xs shrink-0">
            <ShoppingBag size={16} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 xs:gap-1.5">
              <h1 className="text-xs xs:text-sm sm:text-base md:text-lg font-bold text-white tracking-tight leading-none truncate max-w-[80px] xs:max-w-[120px] sm:max-w-xs md:max-w-none">
                {workplaceName}
              </h1>
              <span
                className={`text-[8px] xs:text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${
                  isManager
                    ? 'bg-[#cba258] text-[#1E3932]'
                    : 'bg-[#d4e9e2] text-[#006241]'
                }`}
              >
                {isManager ? 'Manager' : 'Staff'}
              </span>
            </div>
            <span className="text-[10px] xs:text-[11px] text-[#d4e9e2]/80 hidden md:block mt-0.5 font-medium truncate">
              Workplace Operations
            </span>
          </div>
        </div>

        {/* Center/Right Section: Store Switcher, Settings, Profile */}
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 shrink-0">
          {/* Store Switcher for Manager OR Staff with multiple stores / all-location access */}
          <div className="relative">
            {canSwitchStores ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
                  className="cursor-pointer inline-flex items-center gap-1 sm:gap-1.5 px-2 xs:px-2.5 sm:px-3 py-1.5 rounded-full bg-[#2b5148] hover:bg-[#346056] text-white text-xs font-semibold border border-white/10 transition-all active:scale-95 min-h-[38px] sm:min-h-[44px]"
                  aria-expanded={isStoreDropdownOpen}
                  aria-label="Toggle store location"
                >
                  <Store size={13} className="text-[#d4e9e2] shrink-0" />
                  <span className="max-w-[48px] xs:max-w-[70px] sm:max-w-[140px] truncate text-[11px] sm:text-xs">
                    {currentStoreId === 'all'
                      ? `All (${stores.length})`
                      : activeStore
                      ? (activeStore.locationCode || activeStore.name)
                      : (stores.length === 0 ? (isManager ? '+ Add' : 'None') : 'Store')}
                  </span>
                  <ChevronDown size={12} className="text-[#d4e9e2] shrink-0" />
                </button>

                {/* Dropdown Menu */}
                {isStoreDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsStoreDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] max-h-[70vh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-[#e2dfd9] py-2 z-50 text-[#212121] animate-scale-up touch-scroll">
                      <div className="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                        Switch Store Location
                      </div>

                      {/* All Locations option (available if manager or staff assigned to 'all') */}
                      {hasAllAccess && stores.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentStoreId('all');
                            setIsStoreDropdownOpen(false);
                          }}
                          className="cursor-pointer w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[#f2f0eb] flex items-center justify-between transition-colors min-h-[44px]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1E3932] text-white">
                              ALL
                            </span>
                            <span className="font-semibold text-[#1E3932]">
                              All Locations ({stores.length})
                            </span>
                          </div>
                          {currentStoreId === 'all' && (
                            <Check size={14} className="text-[#00754A] shrink-0" />
                          )}
                        </button>
                      )}

                      {stores.length === 0 ? (
                        <div className="px-3.5 py-2 text-xs text-[#6b7280]">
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
                            className="cursor-pointer w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[#f2f0eb] flex items-center justify-between transition-colors min-h-[44px]"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#d4e9e2] text-[#006241]">
                                {s.locationCode}
                              </span>
                              <span className="truncate">{s.name}</span>
                            </div>
                            {currentStoreId === s.id && (
                              <Check size={14} className="text-[#00754A] shrink-0" />
                            )}
                          </button>
                        ))
                      )}

                      {/* Quick Shortcut to Manage Stores & Team (Manager exclusive) */}
                      {isManager && (
                        <div className="pt-1.5 mt-1 border-t border-[#f0eee9] px-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsStoreDropdownOpen(false);
                              onOpenStoreModal();
                            }}
                            className="cursor-pointer w-full text-left px-2.5 py-2 text-xs font-bold text-[#00754A] hover:bg-[#f2f0eb] rounded-xl flex items-center gap-2 transition-colors min-h-[40px]"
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
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 xs:px-2.5 sm:px-3 py-1.5 rounded-full bg-[#2b5148]/80 text-[#d4e9e2] text-xs font-semibold border border-white/10 min-h-[38px] sm:min-h-[44px]">
                <Store size={13} className="shrink-0" />
                <span className="max-w-[48px] xs:max-w-[70px] sm:max-w-[140px] truncate text-[11px] sm:text-xs">
                  {activeStore ? (activeStore.locationCode || activeStore.name) : 'Store'}
                </span>
              </div>
            )}
          </div>

          {/* Manager Stores & Team Hub Button (STRICTLY HIDDEN from Staff) */}
          {isManager && (
            <button
              type="button"
              onClick={onOpenStoreModal}
              className="cursor-pointer inline-flex items-center justify-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-semibold transition-all active:scale-95 min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] shadow-xs shrink-0"
              title="Manage Stores and Staff"
              aria-label="Stores and Staff Management"
            >
              <Building2 size={15} />
              <span className="hidden sm:inline">Stores & Staff</span>
            </button>
          )}

          {/* User Profile & Sign Out Group */}
          <div className="flex items-center gap-1 xs:gap-1.5 pl-1 border-l border-white/15 shrink-0">
            {/* Clickable Profile Button (opens User Profile Modal) */}
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-2 xs:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#2b5148] hover:bg-[#346056] text-white text-xs font-semibold border border-white/10 transition-all active:scale-95 min-h-[38px] min-w-[38px] sm:min-h-[44px] shrink-0"
              title={`Logged in as ${currentUser?.email || 'User'} (Click to view Profile & Settings)`}
              aria-label="Open User Profile"
            >
              <div className="w-6 h-6 rounded-full bg-[#00754A] flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs">
                {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : <User size={13} />}
              </div>
              <span className="hidden sm:inline max-w-[80px] md:max-w-[110px] truncate text-xs">
                {currentUser?.name || 'Profile'}
              </span>
            </button>

            {/* Quick Sign Out Button */}
            <button
              type="button"
              onClick={signOut}
              className="cursor-pointer p-2 rounded-full text-[#d4e9e2] hover:text-white bg-[#2b5148]/60 hover:bg-rose-600/30 border border-white/10 transition-all min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center active:scale-95 shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* User Profile Modal with Account Management & Danger Zone */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </header>
  );
}
