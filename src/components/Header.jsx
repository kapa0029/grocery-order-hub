import React, { useState } from 'react';
import { ShoppingBag, Building2, Store, LogOut, ChevronDown, Check, User, Sparkles } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';

export default function Header({
  syncStatus,
  onOpenStoreModal
}) {
  const { currentUser, isManager, role, currentStoreId, setCurrentStoreId, stores, signOut } = useAuthContext();
  const [isStoreDropdownOpen, setIsStoreDropdownOpen] = useState(false);

  const activeStore = stores.find((s) => s.id === currentStoreId) || stores[0];

  const workplaceName = localStorage.getItem('orderhub_workplace_name') || 'OrderHub';

  return (
    <header className="sticky top-0 z-40 w-full bg-[#1E3932] text-white border-b border-[#2b5148] shadow-md transition-all pt-[env(safe-area-inset-top,0px)]">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand Section */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-full bg-[#00754A] flex items-center justify-center text-white shadow-sm">
            <ShoppingBag size={18} strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-none">
                {workplaceName}
              </h1>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isManager
                    ? 'bg-[#cba258] text-[#1E3932]'
                    : 'bg-[#d4e9e2] text-[#006241]'
                }`}
              >
                {isManager ? 'Manager' : 'Staff'}
              </span>
            </div>
            <span className="text-[11px] text-[#d4e9e2]/80 block mt-0.5 font-medium">
              Workplace Operations
            </span>
          </div>
        </div>

        {/* Center/Right Section: Store Switcher, Settings, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Store Switcher for Manager (or fixed indicator for Staff) */}
          <div className="relative">
            {isManager ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2b5148] hover:bg-[#346056] text-white text-xs font-semibold border border-white/10 transition-all active:scale-[0.98] min-h-[44px]"
                >
                  <Store size={14} className="text-[#d4e9e2]" />
                  <span className="max-w-[110px] sm:max-w-[150px] truncate">
                    {activeStore ? activeStore.name : (stores.length === 0 ? '+ Add Store' : 'Select Store')}
                  </span>
                  <ChevronDown size={14} className="text-[#d4e9e2]" />
                </button>

                {/* Dropdown Menu */}
                {isStoreDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#e2dfd9] py-2 z-50 text-[#212121] animate-scale-up">
                    <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                      Switch Store Location
                    </div>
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
                  </div>
                )}
              </>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2b5148]/80 text-[#d4e9e2] text-xs font-semibold border border-white/10 min-h-[44px]">
                <Store size={14} />
                <span className="max-w-[110px] sm:max-w-[140px] truncate">
                  {activeStore ? activeStore.name : 'Store'}
                </span>
              </div>
            )}
          </div>

          {/* Manager Stores & Team Hub Button (STRICTLY HIDDEN from Staff) */}
          {isManager && (
            <button
              type="button"
              onClick={onOpenStoreModal}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-semibold transition-all active:scale-[0.98] min-h-[44px] shadow-sm"
              title="Manage Stores and Staff"
            >
              <Building2 size={14} />
              <span className="hidden sm:inline">Stores & Staff</span>
            </button>
          )}

          {/* User Profile & Sign Out */}
          <div className="flex items-center gap-1.5 pl-1 border-l border-white/15">
            <div
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#d4e9e2]"
              title={`Logged in as ${currentUser?.email}`}
            >
              <User size={13} />
              <span className="max-w-[90px] truncate">{currentUser?.name || 'User'}</span>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="cursor-pointer p-2 rounded-full text-[#d4e9e2] hover:text-white hover:bg-white/10 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
