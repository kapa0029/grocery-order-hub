import React, { useState } from 'react';
import { Store, Users, Plus, Trash2, X, Check, MapPin, Phone, ShieldCheck, Mail, Building2, KeyRound, Copy } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';

export default function StoreManagementModal({ isOpen, onClose, onShowToast }) {
  const { currentUser, stores, fetchStores, deleteStore, staffList, fetchStaff } = useAuthContext();
  const [activeTab, setActiveTab] = useState('stores'); // 'stores' | 'staff'

  // New Store Form State
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCode, setNewStoreCode] = useState('');
  const [newStoreAddress, setNewStoreAddress] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  // New Staff Form State
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('staff');
  const [newStaffStoreId, setNewStaffStoreId] = useState(stores[0]?.id || 'all');
  const [isAddingStaff, setIsAddingStaff] = useState(false);
  const [lastCreatedStaffCredentials, setLastCreatedStaffCredentials] = useState(null);

  if (!isOpen) return null;

  const handleCreateStore = async (e) => {
    e.preventDefault();
    if (!newStoreName.trim() || !newStoreCode.trim()) {
      alert('Please fill out Store Name and Code');
      return;
    }

    setIsCreatingStore(true);
    try {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStoreName.trim(),
          locationCode: newStoreCode.trim().toUpperCase(),
          address: newStoreAddress.trim(),
          phone: newStorePhone.trim()
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create store');
      }

      await fetchStores();
      setNewStoreName('');
      setNewStoreCode('');
      setNewStoreAddress('');
      setNewStorePhone('');
      if (onShowToast) onShowToast('New store location created successfully!');
    } catch (err) {
      alert(err.message);
    } finally {
      setIsCreatingStore(false);
    }
  };

  const handleDeleteStore = async (storeId, storeName) => {
    if (!window.confirm(`Are you sure you want to delete store location "${storeName}"?`)) return;
    try {
      await deleteStore(storeId);
      if (onShowToast) onShowToast(`Store location "${storeName}" removed`);
    } catch (err) {
      alert('Failed to delete store: ' + err.message);
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim()) {
      alert('Please provide Employee Name and Email');
      return;
    }

    setIsAddingStaff(true);
    setLastCreatedStaffCredentials(null);
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStaffName.trim(),
          email: newStaffEmail.trim(),
          role: newStaffRole,
          storeId: newStaffStoreId,
          password: newStaffPassword.trim() || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add employee');
      }

      await fetchStaff();
      setLastCreatedStaffCredentials({
        name: newStaffName.trim(),
        email: newStaffEmail.trim(),
        password: data.assignedPassword
      });

      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPassword('');
      if (onShowToast) onShowToast(`Team member added! Credentials generated.`);
    } catch (err) {
      alert(err.message);
    } finally {
      setIsAddingStaff(false);
    }
  };

  const handleDeleteStaff = async (memberId, memberName) => {
    if (!window.confirm(`Remove access for ${memberName}?`)) return;
    try {
      const res = await fetch(`/api/staff/${memberId}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchStaff();
        if (onShowToast) onShowToast(`Access removed for ${memberName}`);
      }
    } catch (err) {
      alert('Failed to remove staff: ' + err.message);
    }
  };

  const handleResetStaffPasscode = async (memberId, memberName) => {
    const inputPasscode = window.prompt(
      `Set new passcode for ${memberName}:\n(Leave blank to auto-generate a random secure passcode)`
    );
    if (inputPasscode === null) return; // user cancelled prompt

    try {
      const res = await fetch(`/api/staff/${memberId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: inputPasscode.trim() || undefined })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset passcode');
      }

      setLastCreatedStaffCredentials({
        name: data.name,
        email: data.email,
        password: data.assignedPassword
      });

      if (onShowToast) onShowToast(`New passcode generated for ${memberName}!`);
    } catch (err) {
      alert('Error resetting passcode: ' + err.message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#f2f0eb] rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden animate-slide-up sm:animate-scale-up border border-[#e2dfd9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="pt-2 sm:hidden flex justify-center">
          <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 bg-[#1E3932] text-white px-5 py-4 border-b border-[#2b5148] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#00754A] flex items-center justify-center text-white">
              <Building2 size={18} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white leading-tight">
                Store Locations & Staff Management
              </h2>
              <p className="text-xs text-[#d4e9e2]/80">
                Configure your locations and onboard team members
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all min-h-[44px] min-w-[44px]"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white border-b border-[#e2dfd9] px-5 py-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('stores')}
            className={`cursor-pointer px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[38px] flex items-center gap-1.5 ${
              activeTab === 'stores'
                ? 'bg-[#00754A] text-white shadow-sm'
                : 'text-[#4b5563] hover:bg-[#f2f0eb]'
            }`}
          >
            <Store size={14} />
            <span>Store Locations ({stores.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`cursor-pointer px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[38px] flex items-center gap-1.5 ${
              activeTab === 'staff'
                ? 'bg-[#00754A] text-white shadow-sm'
                : 'text-[#4b5563] hover:bg-[#f2f0eb]'
            }`}
          >
            <Users size={14} />
            <span>Team Members ({staffList.length})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
          {activeTab === 'stores' && (
            <>
              {/* Add Store Form */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfd9] shadow-sm">
                <h3 className="text-sm font-bold text-[#1E3932] mb-3 flex items-center gap-2">
                  <Plus size={16} className="text-[#00754A]" />
                  <span>Add New Store / Fulfillment Location</span>
                </h3>
                <form onSubmit={handleCreateStore} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Location Name *
                      </label>
                      <input
                        type="text"
                        value={newStoreName}
                        onChange={(e) => setNewStoreName(e.target.value)}
                        placeholder="e.g. Westside Branch or Hub 2"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Location Code *
                      </label>
                      <input
                        type="text"
                        value={newStoreCode}
                        onChange={(e) => setNewStoreCode(e.target.value)}
                        placeholder="e.g. WEST"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Physical Address
                      </label>
                      <input
                        type="text"
                        value={newStoreAddress}
                        onChange={(e) => setNewStoreAddress(e.target.value)}
                        placeholder="e.g. 789 West Street"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        value={newStorePhone}
                        onChange={(e) => setNewStorePhone(e.target.value)}
                        placeholder="e.g. (555) 987-6543"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isCreatingStore}
                      className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold tracking-wide shadow-sm transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>{isCreatingStore ? 'Adding...' : 'Create Location'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Stores List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                  Active Locations ({stores.length})
                </h4>

                {stores.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center border border-[#e2dfd9] text-[#6b7280]">
                    <Store size={24} className="mx-auto text-[#9ca3af] mb-2" />
                    <p className="text-xs font-semibold">No store locations created yet.</p>
                    <p className="text-[11px] text-[#9ca3af] mt-0.5">Use the form above to add your first store location.</p>
                  </div>
                ) : (
                  stores.map((store) => (
                    <div
                      key={store.id}
                      className="bg-white rounded-2xl p-4 border border-[#e2dfd9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[#d4e9e2] text-[#006241]">
                            {store.locationCode}
                          </span>
                          <span className="font-bold text-sm text-[#1E3932]">
                            {store.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1.5 text-xs text-[#6b7280]">
                          {store.address && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-[#00754A]" />
                              {store.address}
                            </span>
                          )}
                          {store.phone && (
                            <span className="flex items-center gap-1">
                              <Phone size={12} className="text-[#00754A]" />
                              {store.phone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span className="text-[11px] font-mono font-medium text-[#9ca3af]">
                          ID: {store.id}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteStore(store.id, store.name)}
                          className="cursor-pointer p-2 rounded-full text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-all min-h-[40px] min-w-[40px] flex items-center justify-center"
                          title="Delete store location"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {activeTab === 'staff' && (
            <>
              {/* Credentials Banner from recent add */}
              {lastCreatedStaffCredentials && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs">
                  <div className="font-bold text-sm text-emerald-950 flex items-center gap-1.5 mb-1">
                    <Check size={16} className="text-emerald-700" />
                    <span>Team Member Added Successfully!</span>
                  </div>
                  <p className="mb-2">Share these login credentials with {lastCreatedStaffCredentials.name}:</p>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-200 font-mono text-xs space-y-1">
                    <div>Email: <strong>{lastCreatedStaffCredentials.email}</strong></div>
                    <div>Password: <strong className="text-[#00754A]">{lastCreatedStaffCredentials.password}</strong></div>
                  </div>
                </div>
              )}

              {/* Add Staff Form */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfd9] shadow-sm">
                <h3 className="text-sm font-bold text-[#1E3932] mb-3 flex items-center gap-2">
                  <Plus size={16} className="text-[#00754A]" />
                  <span>Onboard Team Member</span>
                </h3>
                <form onSubmit={handleAddStaff} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Employee Full Name *
                      </label>
                      <input
                        type="text"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        placeholder="e.g. Sarah Miller"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Work / Login Email *
                      </label>
                      <input
                        type="email"
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        placeholder="sarah@workplace.com"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Role
                      </label>
                      <select
                        value={newStaffRole}
                        onChange={(e) => setNewStaffRole(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px] cursor-pointer"
                      >
                        <option value="staff">Staff (Orders & pickups for assigned store)</option>
                        <option value="manager">Manager (All stores & supplier queue)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#374151] mb-1">
                        Assigned Store Location
                      </label>
                      <select
                        value={newStaffStoreId}
                        onChange={(e) => setNewStaffStoreId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px] cursor-pointer"
                      >
                        <option value="all">All Locations (Global Access)</option>
                        {stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.locationCode})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#374151] mb-1">
                      Initial Password / Passcode (Optional)
                    </label>
                    <input
                      type="text"
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      placeholder="Leave blank to auto-generate secure passcode"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f9f9] border border-[#d1d5db] text-[#111827] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00754A] min-h-[44px]"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isAddingStaff}
                      className="cursor-pointer px-5 py-2.5 rounded-full bg-[#00754A] hover:bg-[#006241] text-white text-xs font-bold tracking-wide shadow-sm transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>{isAddingStaff ? 'Adding...' : 'Add Team Member'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Staff Directory List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
                  Team Directory ({staffList.length})
                </h4>

                {staffList.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center border border-[#e2dfd9] text-[#6b7280]">
                    <Users size={24} className="mx-auto text-[#9ca3af] mb-2" />
                    <p className="text-xs font-semibold">No team members added yet.</p>
                    <p className="text-[11px] text-[#9ca3af] mt-0.5">Add staff members using the form above to grant access.</p>
                  </div>
                ) : (
                  staffList.map((member) => {
                    const assignedStore = stores.find((s) => s.id === member.storeId);
                    const isMgr = member.role === 'manager';
                    const isSelf = member.id === currentUser?.id;

                    return (
                      <div
                        key={member.id}
                        className="bg-white rounded-2xl p-4 border border-[#e2dfd9] flex items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white ${
                              isMgr ? 'bg-[#1E3932]' : 'bg-[#00754A]'
                            }`}
                          >
                            {(member.name || 'U').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#1E3932]">
                                {member.name}
                              </span>
                              {isSelf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                  You
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                  isMgr
                                    ? 'bg-[#1E3932] text-[#d4e9e2]'
                                    : 'bg-[#d4e9e2] text-[#006241]'
                                }`}
                              >
                                {member.role}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-[#6b7280]">
                              <span className="flex items-center gap-1">
                                <Mail size={12} />
                                {member.email}
                              </span>
                              <span>•</span>
                              <span>
                                {member.storeId === 'all'
                                  ? 'All Locations'
                                  : assignedStore
                                  ? assignedStore.name
                                  : 'Assigned Store'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {/* Reset Passcode Button */}
                          <button
                            type="button"
                            onClick={() => handleResetStaffPasscode(member.id, member.name)}
                            className="cursor-pointer p-2 rounded-full text-[#4b5563] hover:text-[#00754A] hover:bg-[#d4e9e2]/30 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
                            title="Reset / Regenerate login passcode"
                          >
                            <KeyRound size={16} />
                          </button>

                          {/* Remove Button (don't allow removing own account) */}
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStaff(member.id, member.name)}
                              className="cursor-pointer p-2 rounded-full text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
                              title="Remove team member access"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-5 py-3 flex items-center justify-end pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-6 py-2.5 rounded-full bg-[#1E3932] hover:bg-[#162a25] text-white text-xs font-bold min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
