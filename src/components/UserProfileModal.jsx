import { useState } from 'react';
import {
  User,
  Building2,
  Store,
  ShieldCheck,
  LogOut,
  UserX,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';
import ModalShell from './ui/ModalShell';

export default function UserProfileModal({ isOpen, onClose }) {
  const {
    currentUser,
    isManager,
    stores,
    signOut,
    deleteAccount
  } = useAuthContext();

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (!isOpen) return null;

  const workplaceName =
    currentUser?.workplaceName ||
    localStorage.getItem('orderhub_workplace_name') ||
    'OrderHub Operations';

  const assignedStore = stores.find((s) => s.id === currentUser?.storeId);
  const storeAccessLabel =
    isManager || currentUser?.storeId === 'all'
      ? `All Locations (${stores.length} location${stores.length === 1 ? '' : 's'})`
      : assignedStore
      ? `${assignedStore.name} [${assignedStore.locationCode}]`
      : 'Unassigned';

  const userInitial = currentUser?.name
    ? currentUser.name.charAt(0).toUpperCase()
    : currentUser?.email
    ? currentUser.email.charAt(0).toUpperCase()
    : 'U';

  const handleSignOut = async () => {
    onClose();
    await signOut();
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount();
      onClose();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete account. Please try again.');
      setIsDeleting(false);
    }
  };

  const footer = (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="cursor-pointer w-full sm:w-auto px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-semibold transition-all active:scale-[0.98] min-h-[44px] flex items-center justify-center"
      >
        Close
      </button>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="User Profile"
      subtitle="Account settings & workplace identity"
      icon={<User size={17} />}
      maxWidthClass="sm:max-w-md"
      ariaLabelledBy="user-profile-title"
      footer={footer}
    >
      <div className="p-4 sm:p-6 space-y-4">
        {/* Identity Card */}
        <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-4 sm:p-5 border border-[var(--hairline)]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-base sm:text-lg font-medium flex items-center justify-center shrink-0 relative">
              {userInitial}
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--accent)] ring-2 ring-[var(--canvas-soft)]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-medium text-[var(--ink)] truncate">
                  {currentUser?.name || 'User'}
                </h3>
                <span
                  className={`text-[10px] font-mono font-semibold uppercase tracking-[0.02em] px-2 py-0.5 rounded-full shrink-0 ${
                    isManager
                      ? 'bg-[var(--accent)] text-[var(--on-primary)]'
                      : 'bg-[var(--surface-chip)] text-[var(--ink-muted)] border border-[var(--hairline)]'
                  }`}
                >
                  {isManager ? 'Manager' : 'Staff'}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                {currentUser?.email}
              </p>
            </div>
          </div>

          {/* Details list */}
          <div className="mt-4 pt-4 border-t border-[var(--hairline-soft)] space-y-3">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="flex items-center gap-2 text-[var(--ink-muted)] font-medium shrink-0">
                <Building2 size={14} className="text-[var(--ink-muted)]" />
                Workplace
              </span>
              <span className="font-semibold text-[var(--ink)] truncate max-w-[160px] xs:max-w-[200px] text-right">
                {workplaceName}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs gap-2">
              <span className="flex items-center gap-2 text-[var(--ink-muted)] font-medium shrink-0">
                <Store size={14} className="text-[var(--ink-muted)]" />
                Store Access
              </span>
              <span className="font-semibold text-[var(--ink)] truncate max-w-[160px] xs:max-w-[200px] text-right">
                {storeAccessLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs gap-2">
              <span className="flex items-center gap-2 text-[var(--ink-muted)] font-medium shrink-0">
                <ShieldCheck size={14} className="text-[var(--ink-muted)]" />
                Permissions
              </span>
              <span className="font-semibold text-[var(--ink)] truncate max-w-[160px] xs:max-w-[200px] text-right">
                {isManager ? 'Store & Staff Admin' : 'Order Operations'}
              </span>
            </div>
          </div>
        </div>

        {/* Session Actions Card */}
        <div className="bg-[var(--surface-2)] rounded-[var(--r-lg)] p-4 border border-[var(--hairline)] space-y-2.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Session
          </h4>
          <button
            type="button"
            onClick={handleSignOut}
            className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--surface-3)] hover:bg-[var(--surface-2)] text-[var(--ink)] text-xs font-semibold transition-all active:scale-[0.98] min-h-[44px] border border-[var(--hairline)]"
          >
            <LogOut size={15} />
            <span>Sign Out of OrderHub</span>
          </button>
        </div>

        {/* Danger Zone */}
        <div className="bg-[var(--semantic-danger-bg)] rounded-[var(--r-lg)] p-4 sm:p-5 border border-[var(--semantic-danger)]/30 space-y-3">
          <div className="flex items-center gap-2 text-[var(--semantic-danger-ink)]">
            <AlertTriangle size={17} className="shrink-0" />
            <h4 className="text-xs font-semibold uppercase tracking-wider">
              Danger Zone
            </h4>
          </div>

          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Permanently delete your account. This removes your login credentials and workplace profile from the system. This action cannot be reversed.
          </p>

          {deleteError && (
            <div className="p-2.5 rounded-[var(--r-md)] bg-[var(--surface-1)] border border-[var(--semantic-danger)]/40 text-[var(--semantic-danger-ink)] text-xs">
              {deleteError}
            </div>
          )}

          {!isConfirmingDelete ? (
            <button
              type="button"
              onClick={() => setIsConfirmingDelete(true)}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--semantic-danger)] hover:bg-[#b91c1c] text-white text-xs font-semibold transition-all active:scale-[0.98] min-h-[44px]"
            >
              <UserX size={15} />
              <span>Delete Account</span>
            </button>
          ) : (
            <div className="p-3 bg-[var(--surface-1)] rounded-[var(--r-md)] border border-[var(--semantic-danger)]/40 space-y-2.5 animate-fade-in">
              <p className="text-xs font-medium text-[var(--ink)]">
                Are you absolutely sure you want to delete <span className="font-semibold underline">{currentUser?.email}</span>?
              </p>
              <div className="flex flex-col xs:flex-row items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteAccount}
                  className="cursor-pointer w-full xs:flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[var(--semantic-danger)] hover:bg-[#b91c1c] disabled:opacity-40 text-white text-xs font-semibold transition-all active:scale-[0.98] min-h-[44px]"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <UserX size={14} />
                      <span>Confirm Delete</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    setIsConfirmingDelete(false);
                    setDeleteError('');
                  }}
                  className="cursor-pointer w-full xs:flex-1 inline-flex items-center justify-center px-3 py-2 rounded-full bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--ink)] text-xs font-semibold border border-[var(--hairline)] transition-all active:scale-[0.98] min-h-[44px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
