import { useState, useEffect, useRef } from 'react';
import {
  Store,
  Users,
  Plus,
  Trash2,
  X,
  Check,
  MapPin,
  Phone,
  ShieldCheck,
  Mail,
  Building2,
  Copy,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Clock,
  Sparkles,
  Edit2,
  AlertCircle
} from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';
import {
  generateSecurePassword,
  formatPhoneNumber,
  getCursorPositionAfterFormatting,
  isPhoneComplete,
  isPhoneInvalid,
  parseStoreIds,
  formatAssignedStores
} from '../utils/formatters';

function StoreLocationSelector({
  stores = [],
  selectedStoreIds = ['all'],
  onChange,
  label = 'Assigned Store Location(s)'
}) {
  const isAll = selectedStoreIds.includes('all');

  const handleToggleAll = () => {
    if (isAll) {
      onChange(stores[0]?.id ? [stores[0].id] : []);
    } else {
      onChange(['all']);
    }
  };

  const handleToggleStore = (storeId) => {
    if (isAll) {
      onChange([storeId]);
      return;
    }
    if (selectedStoreIds.includes(storeId)) {
      const next = selectedStoreIds.filter((id) => id !== storeId);
      if (next.length === 0) {
        onChange([storeId]); // Keep at least one store selected
      } else {
        onChange(next);
      }
    } else {
      onChange([...selectedStoreIds, storeId]);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-0.5">
        <label className="block text-xs font-bold text-[var(--ink)]">
          {label} *
        </label>
        <button
          type="button"
          onClick={handleToggleAll}
          className={`cursor-pointer text-[11px] font-bold px-2.5 py-1 rounded-full transition-all min-h-[32px] flex items-center gap-1 active:scale-[0.97] ${
            isAll
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'bg-[var(--surface-3)] text-[var(--ink)] hover:bg-[var(--semantic-success-bg)] hover:text-[var(--semantic-success)]'
          }`}
          title={isAll ? 'Switch to specific locations' : 'Grant global access to all store locations'}
        >
          <Building2 size={12} />
          <span>{isAll ? '✓ All Locations (Global)' : 'Grant All Locations'}</span>
        </button>
      </div>

      {isAll ? (
        <div className="p-3 rounded-xl bg-[var(--semantic-success-bg)] border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 size={16} className="text-[var(--accent-blue)] shrink-0" />
            <span className="font-semibold text-[11px] truncate">
              Global Access: Full access across all {stores.length} store location{stores.length === 1 ? '' : 's'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleAll}
            className="cursor-pointer text-[11px] font-bold text-[var(--accent-blue)] hover:underline shrink-0 min-h-[32px] flex items-center"
          >
            Restrict to specific location(s)
          </button>
        </div>
      ) : (
        <div className="border border-[var(--hairline)] rounded-xl bg-[var(--surface-2)] p-2 space-y-1.5">
          <div className="flex items-center justify-between px-1 text-[11px] text-[var(--ink-muted)]">
            <span>Select one or more locations:</span>
            <span className="font-bold text-[var(--accent-blue)]">
              {selectedStoreIds.length} location{selectedStoreIds.length === 1 ? '' : 's'} selected
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto touch-scroll pr-0.5">
            {stores.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] p-2 col-span-2">No store locations available</p>
            ) : (
              stores.map((s) => {
                const isChecked = selectedStoreIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleToggleStore(s.id)}
                    className={`cursor-pointer text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 min-h-[44px] active:scale-[0.98] ${
                      isChecked
                        ? 'bg-[var(--surface-1)] border-[var(--accent-blue)] shadow-xs ring-1 ring-[var(--accent-blue-ring)]'
                        : 'bg-[var(--surface-2)]/70 border-[var(--hairline)] hover:border-[var(--hairline)] hover:bg-[var(--surface-1)] text-[var(--ink-muted)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isChecked
                              ? 'bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]'
                              : 'bg-[var(--canvas)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {s.locationCode}
                        </span>
                        <span className="text-xs font-bold text-[var(--ink)] truncate">
                          {s.name}
                        </span>
                      </div>
                      {s.address && (
                        <span className="text-[10px] text-[var(--ink-muted)] truncate block mt-0.5">
                          {s.address}
                        </span>
                      )}
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                        isChecked
                          ? 'bg-[var(--accent-blue)] border-[var(--accent-blue)] text-white'
                          : 'border-[var(--hairline)] bg-[var(--surface-1)]'
                      }`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StoreManagementModal({ isOpen, onClose, onShowToast }) {
  const { currentUser, stores, fetchStores, deleteStore, staffList, fetchStaff, updateStaffMember } = useAuthContext();
  const [activeTab, setActiveTab] = useState('stores'); // 'stores' | 'staff'

  // New Store Form State
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCode, setNewStoreCode] = useState('');
  const [newStoreAddress, setNewStoreAddress] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);
  const phoneInputRef = useRef(null);

  // New Staff Form State
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [newStaffRole, setNewStaffRole] = useState('staff');
  const [newStaffStoreIds, setNewStaffStoreIds] = useState(() => (stores[0]?.id ? [stores[0].id] : ['all']));
  const hasInitializedStoresRef = useRef(false);
  const [isAddingStaff, setIsAddingStaff] = useState(false);
  const [lastCreatedStaffCredentials, setLastCreatedStaffCredentials] = useState(null);

  // Edit Staff Access Level State
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [editRole, setEditRole] = useState('staff');
  const [editStaffStoreIds, setEditStaffStoreIds] = useState(['all']);
  const [isSavingAccess, setIsSavingAccess] = useState(false);

  useEffect(() => {
    if (!hasInitializedStoresRef.current && stores.length > 0) {
      setNewStaffStoreIds([stores[0].id]);
      hasInitializedStoresRef.current = true;
    }
  }, [stores]);

  // Synchronize staff directory and store locations with SQLite DB whenever modal opens or tab changes
  useEffect(() => {
    if (isOpen) {
      fetchStaff();
      fetchStores();
    }
  }, [isOpen, fetchStaff, fetchStores]);

  useEffect(() => {
    if (isOpen && activeTab === 'staff') {
      fetchStaff();
    }
  }, [isOpen, activeTab, fetchStaff]);

  if (!isOpen) return null;

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${currentUser?.token || ''}`
  });

  const handleCreateStore = async (e) => {
    e.preventDefault();
    if (!newStoreName.trim() || !newStoreCode.trim()) {
      alert('Please fill out Store Name and Code');
      return;
    }

    if (newStorePhone.trim() && (isPhoneInvalid(newStorePhone) || !isPhoneComplete(newStorePhone))) {
      alert(
        isPhoneInvalid(newStorePhone)
          ? 'Store phone number cannot contain extensions. Please provide a direct 10-digit phone number without extensions.'
          : 'Please enter a complete 10-digit store contact phone number (or leave blank).'
      );
      if (phoneInputRef.current) {
        phoneInputRef.current.focus();
      }
      return;
    }

    setIsCreatingStore(true);
    try {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: getAuthHeaders(),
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

  const handlePhoneChange = (e) => {
    const input = e.target;
    const rawValue = input.value;
    const cursorPosition = input.selectionStart || 0;
    const digitsBeforeCursor = rawValue.slice(0, cursorPosition).replace(/\D/g, '').length;
    const hasPlus = rawValue.trim().startsWith('+');

    const formatted = formatPhoneNumber(rawValue);
    setNewStorePhone(formatted);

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
            setNewStorePhone(formatted);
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
            setNewStorePhone(formatted);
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
    setNewStorePhone(formatted);
    requestAnimationFrame(() => {
      if (phoneInputRef.current) {
        phoneInputRef.current.setSelectionRange(formatted.length, formatted.length);
      }
    });
  };

  const handleClearPhone = () => {
    setNewStorePhone('');
    if (phoneInputRef.current) {
      phoneInputRef.current.focus();
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim() || !newStaffPassword.trim()) {
      alert('Please provide Employee Name, Email, and Password (minimum 15 characters)');
      return;
    }
    if (newStaffPassword.trim().length < 15) {
      alert('Password must be at least 15 characters long');
      return;
    }

    if (!newStaffStoreIds || newStaffStoreIds.length === 0) {
      alert('Please select at least one assigned store location');
      return;
    }

    const finalStoreId = newStaffStoreIds.includes('all') ? 'all' : newStaffStoreIds.join(',');

    setIsAddingStaff(true);
    setLastCreatedStaffCredentials(null);
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: newStaffName.trim(),
          email: newStaffEmail.trim(),
          role: newStaffRole,
          storeId: finalStoreId,
          password: newStaffPassword.trim()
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
        role: newStaffRole,
        storeId: finalStoreId,
        password: newStaffPassword.trim()
      });

      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPassword('');
      // Do not default to 'all' locations; default to first store
      setNewStaffStoreIds(stores[0]?.id ? [stores[0].id] : ['all']);
      if (onShowToast) {
        const roleLabel = newStaffRole === 'manager' ? 'Manager' : 'Staff';
        onShowToast(`${roleLabel} account generated for ${newStaffName.trim()}!`);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsAddingStaff(false);
    }
  };

  const handleAutoGeneratePassword = () => {
    const generated = generateSecurePassword(16);
    setNewStaffPassword(generated);
    setShowStaffPassword(true);
    if (onShowToast) onShowToast('Secure 16-character password generated!');
  };

  const handleCopyPassword = (pwd) => {
    if (!pwd) return;
    navigator.clipboard?.writeText(pwd);
    if (onShowToast) onShowToast('Password copied to clipboard!');
  };

  const handleDeleteStaff = async (memberId, memberName) => {
    if (!window.confirm(`Remove access for ${memberName}?`)) return;
    try {
      const res = await fetch(`/api/staff/${memberId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove team member');
      }
      await fetchStaff();
      if (onShowToast) onShowToast(`Access removed for ${memberName}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStartEdit = (member) => {
    setEditingMemberId(member.id);
    setEditRole(member.role || 'staff');
    setEditStaffStoreIds(parseStoreIds(member.storeId));
  };

  const handleCancelEdit = () => {
    setEditingMemberId(null);
  };

  const handleSaveAccess = async (e, memberId, memberName) => {
    e.preventDefault();
    if (!editStaffStoreIds || editStaffStoreIds.length === 0) {
      alert('Please select at least one assigned store location');
      return;
    }

    const finalStoreId = editStaffStoreIds.includes('all') ? 'all' : editStaffStoreIds.join(',');

    setIsSavingAccess(true);
    try {
      if (updateStaffMember) {
        await updateStaffMember(memberId, {
          role: editRole,
          storeId: finalStoreId
        });
      } else {
        const res = await fetch(`/api/staff/${memberId}`, {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            role: editRole,
            storeId: finalStoreId
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed to update access level');
        }
        await fetchStaff();
      }

      setEditingMemberId(null);
      if (onShowToast) {
        const roleLabel = editRole === 'manager' ? 'Manager' : 'Staff';
        onShowToast(`Access permissions updated for ${memberName} (${roleLabel})!`);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSavingAccess(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#141a16]/45 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[var(--canvas)] rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-slide-up sm:animate-scale-up border border-[var(--hairline)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="w-12 h-1.5 bg-[#d1d5db] rounded-full mx-auto my-2 sm:hidden shrink-0" />

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 bg-[var(--surface-1)] text-[var(--ink)] px-4 sm:px-5 py-3 sm:py-4 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--accent-blue)] flex items-center justify-center text-white shrink-0">
              <Building2 size={17} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm xs:text-base sm:text-lg font-bold tracking-tight text-white leading-tight truncate">
                Store Locations & Staff Management
              </h2>
              <p className="text-[11px] xs:text-xs text-[var(--ink-muted)] truncate">
                Configure your locations and onboard team members
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-9 h-9 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-white flex items-center justify-center transition-all min-h-[44px] min-w-[44px] shrink-0"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-[var(--surface-1)] border-b border-[var(--hairline)] px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 touch-scroll">
          <button
            type="button"
            onClick={() => setActiveTab('stores')}
            className={`cursor-pointer px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 shrink-0 ${
              activeTab === 'stores'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:bg-[var(--canvas)]'
            }`}
          >
            <Store size={14} />
            <span>Store Locations ({stores.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`cursor-pointer px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 shrink-0 ${
              activeTab === 'staff'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:bg-[var(--canvas)]'
            }`}
          >
            <Users size={14} />
            <span>Team Members ({staffList.length})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 space-y-5 sm:space-y-6 touch-scroll">
          {activeTab === 'stores' && (
            <>
              {/* Add Store Form */}
              <div className="bg-[var(--surface-1)] rounded-2xl p-4 sm:p-5 border border-[var(--hairline)] shadow-sm">
                <h3 className="text-sm font-bold text-[var(--ink)] mb-3 flex items-center gap-2">
                  <Plus size={16} className="text-[var(--accent-blue)]" />
                  <span>Add New Store / Fulfillment Location</span>
                </h3>
                <form onSubmit={handleCreateStore} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Location Name *
                      </label>
                      <input
                        type="text"
                        value={newStoreName}
                        onChange={(e) => setNewStoreName(e.target.value)}
                        placeholder="e.g. Westside Branch or Hub 2"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Location Code *
                      </label>
                      <input
                        type="text"
                        value={newStoreCode}
                        onChange={(e) => setNewStoreCode(e.target.value)}
                        placeholder="e.g. WEST"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center mb-1 min-h-[18px]">
                        <label htmlFor="new-store-address" className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer">
                          <MapPin size={13} className="text-[var(--accent-blue)]" />
                          <span>Physical Address</span>
                        </label>
                      </div>
                      <input
                        id="new-store-address"
                        type="text"
                        value={newStoreAddress}
                        onChange={(e) => setNewStoreAddress(e.target.value)}
                        placeholder="e.g. 789 West Street"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1 min-h-[18px]">
                        <label htmlFor="new-store-phone" className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer">
                          <Phone size={13} className="text-[var(--accent-blue)]" />
                          <span>Contact Phone</span>
                        </label>
                        {newStorePhone && (
                          isPhoneComplete(newStorePhone) ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-blue)]">
                              <Check size={12} strokeWidth={2.5} />
                              <span>Ready</span>
                            </span>
                          ) : isPhoneInvalid(newStorePhone) ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--semantic-danger-ink)]">
                              <AlertCircle size={12} strokeWidth={2.5} />
                              <span>Extensions not supported</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--ink-muted)] font-medium">
                              {newStorePhone.replace(/\D/g, '').length}/10 digits
                            </span>
                          )
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          id="new-store-phone"
                          ref={phoneInputRef}
                          type="tel"
                          inputMode="tel"
                          value={newStorePhone}
                          onChange={handlePhoneChange}
                          onKeyDown={handlePhoneKeyDown}
                          onPaste={handlePhonePaste}
                          placeholder="(555) 123-4567"
                          maxLength={25}
                          className={`w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[var(--surface-2)] border text-[var(--ink)] text-base sm:text-sm font-mono tracking-tight focus:outline-none focus:ring-2 min-h-[44px] transition-colors ${
                            isPhoneInvalid(newStorePhone)
                              ? 'border-[var(--semantic-danger)]/50 focus:ring-rose-500 focus:border-rose-500'
                              : 'border-[var(--hairline)] focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)]'
                          }`}
                        />
                        {newStorePhone && (
                          <button
                            type="button"
                            onClick={handleClearPhone}
                            aria-label="Clear phone number"
                            className="absolute right-1 w-9 h-9 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] active:scale-95 transition-all cursor-pointer rounded-full"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#e5e7eb] hover:bg-[#d1d5db] flex items-center justify-center text-[var(--ink-muted)]">
                              <X size={12} strokeWidth={2.5} />
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isCreatingStore}
                      className="cursor-pointer px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold tracking-wide shadow-sm transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>{isCreatingStore ? 'Adding...' : 'Create Location'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Stores List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Active Locations ({stores.length})
                </h4>

                {stores.length === 0 ? (
                  <div className="bg-[var(--surface-1)] rounded-2xl p-6 text-center border border-[var(--hairline)] text-[var(--ink-muted)]">
                    <Store size={24} className="mx-auto text-[var(--ink-muted)] mb-2" />
                    <p className="text-xs font-semibold">No store locations created yet.</p>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Use the form above to add your first store location.</p>
                  </div>
                ) : (
                  stores.map((store) => (
                    <div
                      key={store.id}
                      className="bg-[var(--surface-1)] rounded-2xl p-4 border border-[var(--hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]">
                            {store.locationCode}
                          </span>
                          <span className="font-bold text-sm text-[var(--ink)]">
                            {store.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1.5 text-xs text-[var(--ink-muted)]">
                          {store.address && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-[var(--accent-blue)]" />
                              {store.address}
                            </span>
                          )}
                          {store.phone && (
                            <span className="flex items-center gap-1">
                              <Phone size={12} className="text-[var(--accent-blue)]" />
                              {store.phone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteStore(store.id, store.name)}
                          className="cursor-pointer p-2.5 rounded-full text-rose-500 hover:bg-[var(--semantic-danger-bg)] hover:text-[var(--semantic-danger-ink)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
                          title="Delete store location"
                          aria-label={`Delete ${store.name}`}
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
                    <span>Team Member Account Generated Successfully!</span>
                  </div>
                  <p className="mb-2">User account created for {lastCreatedStaffCredentials.name} ({lastCreatedStaffCredentials.email}).</p>
                  <div className="p-3 rounded-xl bg-[var(--surface-1)] border border-emerald-200 text-xs text-[var(--ink)] space-y-1.5">
                    <div>
                      Login Email: <span className="font-mono font-bold text-[var(--accent-blue)]">{lastCreatedStaffCredentials.email}</span>
                    </div>
                    <div>
                      Role & Location: <span className="font-bold capitalize">{lastCreatedStaffCredentials.role}</span> • <span>{formatAssignedStores(lastCreatedStaffCredentials.storeId, stores)}</span>
                    </div>
                    {lastCreatedStaffCredentials.password && (
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="truncate">
                          Initial Password: <span className="font-mono font-bold">{lastCreatedStaffCredentials.password}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyPassword(lastCreatedStaffCredentials.password)}
                          className="cursor-pointer px-2.5 py-1 rounded-md bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] font-bold text-[11px] hover:bg-[#c1e0d3] flex items-center gap-1 shrink-0 transition-all active:scale-[0.98]"
                        >
                          <Copy size={11} />
                          <span>Copy Password</span>
                        </button>
                      </div>
                    )}
                    <div className="text-[11px] text-[var(--ink-muted)] pt-1 flex items-start gap-1.5 border-t border-emerald-100 mt-1">
                      <ShieldCheck size={14} className="text-[var(--accent-blue)] shrink-0 mt-0.5" />
                      <span><strong>Email Verification Active:</strong> When {lastCreatedStaffCredentials.name} attempts to sign in, they will be required to verify their email address before accessing the workplace.</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Add Staff Form */}
              <div className="bg-[var(--surface-1)] rounded-2xl p-4 sm:p-5 border border-[var(--hairline)] shadow-sm">
                <h3 className="text-sm font-bold text-[var(--ink)] mb-3 flex items-center gap-2">
                  <Plus size={16} className="text-[var(--accent-blue)]" />
                  <span>Onboard Team Member</span>
                </h3>
                <form onSubmit={handleAddStaff} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Employee Full Name *
                      </label>
                      <input
                        type="text"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        placeholder="e.g. Sarah Miller"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                        Work / Login Email *
                      </label>
                      <input
                        type="email"
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        placeholder="sarah@workplace.com"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                      Role
                    </label>
                    <select
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px] cursor-pointer"
                    >
                      <option value="staff">Staff (Orders & pickups for assigned location)</option>
                      <option value="manager">Manager (Supplier queue & management operations for assigned location)</option>
                    </select>
                  </div>

                  <StoreLocationSelector
                    stores={stores}
                    selectedStoreIds={newStaffStoreIds}
                    onChange={setNewStaffStoreIds}
                    label="Assigned Store Location(s)"
                  />

                  <div>
                    <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="block text-xs font-bold text-[var(--ink)]">
                          Account Password (min. 15 characters) *
                        </label>
                        {newStaffPassword.length > 0 && (
                          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-all duration-150 ${
                            newStaffPassword.trim().length >= 15 ? 'text-[var(--semantic-success)]' : 'text-[var(--semantic-danger-ink)]'
                          }`}>
                            {newStaffPassword.trim().length >= 15 ? (
                              <>
                                <Check size={12} strokeWidth={3} className="text-[var(--accent-blue)]" />
                                <span>Requirement met</span>
                              </>
                            ) : (
                              <>
                                <X size={12} strokeWidth={3} className="text-[var(--semantic-danger-ink)]" />
                                <span>{15 - newStaffPassword.trim().length} more</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleAutoGeneratePassword}
                          className="cursor-pointer text-[11px] font-bold text-[var(--accent-blue)] hover:underline flex items-center gap-1 min-h-[32px]"
                          title="Auto-generate a secure 16-character password"
                        >
                          <Sparkles size={12} className="text-[var(--accent-blue)]" />
                          <span>Generate Password</span>
                        </button>
                        {newStaffPassword.trim().length >= 15 && (
                          <button
                            type="button"
                            onClick={() => handleCopyPassword(newStaffPassword.trim())}
                            className="cursor-pointer text-[11px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 min-h-[32px]"
                            title="Copy password to clipboard"
                          >
                            <Copy size={11} />
                            <span>Copy</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="relative">
                      <input
                        type={showStaffPassword ? 'text' : 'password'}
                        required
                        minLength={15}
                        value={newStaffPassword}
                        onChange={(e) => setNewStaffPassword(e.target.value)}
                        placeholder="Minimum 15 characters"
                        className={`w-full px-3.5 py-2.5 pr-20 rounded-xl bg-[var(--surface-2)] text-[var(--ink)] text-base sm:text-sm focus:outline-none transition-all duration-150 min-h-[44px] ${
                          newStaffPassword.length === 0
                            ? 'border border-[var(--hairline)] focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] focus:border-transparent'
                            : newStaffPassword.trim().length >= 15
                            ? 'border border-[var(--accent-blue)] bg-[var(--surface-2)] focus:ring-2 focus:ring-[var(--accent-blue-ring)]'
                            : 'border border-[var(--semantic-danger)]/50 bg-[var(--semantic-danger-bg)] focus:ring-2 focus:ring-rose-200'
                        }`}
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {newStaffPassword.length > 0 && (
                          newStaffPassword.trim().length >= 15 ? (
                            <div
                              className="w-6 h-6 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] flex items-center justify-center shadow-xs transition-all duration-200"
                              title="Password meets length requirement (15+ characters)"
                            >
                              <Check size={13} strokeWidth={3} />
                            </div>
                          ) : (
                            <div
                              className="w-6 h-6 rounded-full bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] flex items-center justify-center shadow-xs transition-all duration-200"
                              title={`Must be at least 15 characters (${15 - newStaffPassword.trim().length} more)`}
                            >
                              <X size={13} strokeWidth={3} />
                            </div>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => setShowStaffPassword(!showStaffPassword)}
                          className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] p-1.5 rounded-lg hover:bg-[var(--surface-3)] min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                          title={showStaffPassword ? 'Hide password' : 'Show password'}
                        >
                          {showStaffPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    {/* Micro requirement indicator line */}
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {newStaffPassword.length === 0 ? (
                        <p className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#9ca3af]" />
                          <span>Must be 15 or more characters</span>
                        </p>
                      ) : newStaffPassword.trim().length >= 15 ? (
                        <p className="text-[11px] font-semibold text-[var(--semantic-success)] flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-[var(--accent-blue)] shrink-0" strokeWidth={2.5} />
                          <span>Password meets length requirement (15+ characters)</span>
                        </p>
                      ) : (
                        <p className="text-[11px] font-medium text-[var(--semantic-danger-ink)] flex items-center gap-1.5">
                          <XCircle size={13} className="text-[var(--semantic-danger-ink)] shrink-0" strokeWidth={2.5} />
                          <span>Must be 15 or more characters ({15 - newStaffPassword.trim().length} more needed)</span>
                        </p>
                      )}
                    </div>

                    {/* Email Verification Requirement Notice */}
                    <div className="mt-2.5 p-2.5 rounded-xl bg-[var(--semantic-success-bg)]/70 border border-[var(--semantic-success)]/30 text-xs text-[var(--semantic-success)] flex items-start gap-2">
                      <ShieldCheck size={15} className="shrink-0 mt-0.5 text-[var(--accent-blue)]" />
                      <span className="text-[11px] leading-relaxed">
                        <strong>Mandatory Email Verification:</strong> When this team member tries to sign in, they will be prompted to verify their email address before access is granted.
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isAddingStaff}
                      className="cursor-pointer px-5 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold tracking-wide shadow-sm transition-all duration-150 active:scale-[0.97] min-h-[44px] flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>{isAddingStaff ? 'Adding...' : 'Add Team Member'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Staff Directory List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Team Directory ({staffList.length})
                </h4>

                {staffList.length === 0 ? (
                  <div className="bg-[var(--surface-1)] rounded-2xl p-6 text-center border border-[var(--hairline)] text-[var(--ink-muted)]">
                    <Users size={24} className="mx-auto text-[var(--ink-muted)] mb-2" />
                    <p className="text-xs font-semibold">No team members added yet.</p>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Add staff members using the form above to grant access.</p>
                  </div>
                ) : (
                  staffList.map((member) => {
                    const assignedStore = stores.find((s) => s.id === member.storeId);
                    const isMgr = member.role === 'manager';
                    const isSelf = member.id === currentUser?.id;

                    return (
                      <div
                        key={member.id}
                        className="bg-[var(--surface-1)] rounded-2xl p-3.5 sm:p-4 border border-[var(--hairline)] shadow-xs transition-all duration-150"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 ${
                                isMgr ? 'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30' : 'bg-[var(--surface-3)] text-[var(--ink)] border border-[var(--hairline)]'
                              }`}
                            >
                              {(member.name || 'U').substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                <span className="font-bold text-sm text-[var(--ink)] truncate">
                                  {member.name}
                                </span>
                                {isSelf && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] shrink-0">
                                    You
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(member)}
                                  className={`cursor-pointer text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 transition-all active:scale-[0.96] hover:opacity-90 ${
                                    isMgr
                                      ? 'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30'
                                      : 'bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]'
                                  }`}
                                  title="Click to modify access level"
                                >
                                  {member.role}
                                </button>
                                {member.emailVerified === 0 ? (
                                  <span
                                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border border-[var(--semantic-warning)]/30 shrink-0 inline-flex items-center gap-1"
                                    title="Must verify email before first sign-in"
                                  >
                                    <Clock size={10} strokeWidth={2.5} />
                                    <span>Pending Verification</span>
                                  </span>
                                ) : (
                                  <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] shrink-0 inline-flex items-center gap-1"
                                    title="Email address verified"
                                  >
                                    <Check size={10} strokeWidth={3} />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 sm:gap-3 mt-1 text-xs text-[var(--ink-muted)] flex-wrap">
                                <span className="flex items-center gap-1 truncate max-w-[190px] xs:max-w-xs sm:max-w-none">
                                  <Mail size={12} className="shrink-0" />
                                  <span className="truncate">{member.email}</span>
                                </span>
                                <span>•</span>
                                <span className="truncate">
                                  {formatAssignedStores(member.storeId, stores)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            {/* Edit Access Button */}
                            <button
                              type="button"
                              onClick={() => (editingMemberId === member.id ? handleCancelEdit() : handleStartEdit(member))}
                              className={`cursor-pointer px-3 py-2 rounded-full text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 active:scale-[0.97] ${
                                editingMemberId === member.id
                                  ? 'bg-[var(--surface-1)] text-[var(--ink)] shadow-xs'
                                  : 'text-[var(--accent-blue)] bg-[var(--canvas)] hover:bg-[var(--semantic-success-bg)]'
                              }`}
                              title="Modify access level and assigned locations"
                              aria-label={`Modify access level for ${member.name}`}
                            >
                              <Edit2 size={13} />
                              <span className="text-[11px]">Edit Access</span>
                            </button>

                            {/* Remove Button (don't allow removing own account) */}
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleDeleteStaff(member.id, member.name)}
                                className="cursor-pointer p-2 rounded-full text-rose-500 hover:bg-[var(--semantic-danger-bg)] hover:text-[var(--semantic-danger-ink)] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center active:scale-[0.98]"
                                title="Remove team member access"
                                aria-label={`Remove ${member.name}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Inline Access Level Editor */}
                        {editingMemberId === member.id && (
                          <form
                            onSubmit={(e) => handleSaveAccess(e, member.id, member.name)}
                            className="mt-3.5 pt-3.5 border-t border-[var(--hairline)] space-y-3 bg-[var(--canvas)]/60 p-3 sm:p-4 rounded-xl border border-[var(--hairline)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                                <ShieldCheck size={15} className="text-[var(--accent-blue)]" />
                                <span>Modify Access Level & Permissions for {member.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink)] p-1 rounded-full hover:bg-[var(--surface-3)]"
                                aria-label="Cancel editing"
                              >
                                <X size={14} />
                              </button>
                            </div>

                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-bold text-[var(--ink)] mb-1">
                                  Access Role
                                </label>
                                <select
                                  value={editRole}
                                  onChange={(e) => setEditRole(e.target.value)}
                                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-1)] border border-[var(--hairline)] text-[var(--ink)] text-base sm:text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue-ring)] focus:border-[var(--accent-blue)] min-h-[44px] cursor-pointer"
                                >
                                  <option value="staff">Staff (Orders & pickups for assigned location)</option>
                                  <option value="manager">Manager (Supplier queue & management operations for assigned location)</option>
                                </select>
                              </div>

                              <StoreLocationSelector
                                stores={stores}
                                selectedStoreIds={editStaffStoreIds}
                                onChange={setEditStaffStoreIds}
                                label="Assigned Store Location(s)"
                              />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="cursor-pointer px-4 py-2 rounded-full border border-[var(--hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-3)] text-xs font-bold transition-all min-h-[44px] active:scale-[0.97]"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isSavingAccess}
                                className="cursor-pointer px-5 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 shadow-xs active:scale-[0.97]"
                              >
                                <Check size={14} />
                                <span>{isSavingAccess ? 'Updating...' : 'Save Access Level'}</span>
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="sticky bottom-0 z-20 bg-[var(--surface-1)] border-t border-[var(--hairline)] px-4 sm:px-5 py-3 flex items-center justify-end pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-full sm:w-auto px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold min-h-[44px] flex items-center justify-center active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
