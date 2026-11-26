import { useState } from 'react';
import {
  X,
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

  // Store access label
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-profile-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#f2f0eb] rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-slide-up sm:animate-scale-up border border-[#e2dfd9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Grab Handle Pill */}
        <div className="pt-2 sm:hidden flex justify-center bg-[#1E3932]">
          <div className="w-12 h-1.5 bg-[#d4e9e2]/40 rounded-full" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 bg-[#1E3932] text-white px-4 sm:px-5 py-3 sm:py-4 border-b border-[#2b5148] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#00754A] flex items-center justify-center text-white shadow-xs shrink-0">
              <User size={17} />
            </div>
            <div className="min-w-0">
              <h2
                id="user-profile-title"
                className="text-sm xs:text-base sm:text-lg font-bold tracking-tight text-white leading-tight truncate"
              >
                User Profile
              </h2>
              <p className="text-[11px] xs:text-xs text-[#d4e9e2]/80 truncate">
                Account settings & workplace identity
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all min-h-[44px] min-w-[44px] shrink-0 active:scale-[0.98]"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 space-y-4 touch-scroll">
          {/* Identity Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfd9] shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#00754A] text-white text-base sm:text-lg font-bold flex items-center justify-center shrink-0 shadow-xs">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-bold text-[#1E3932] truncate">
                    {currentUser?.name || 'User'}
                  </h3>
                  <span
                    className={`text-[9px] xs:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
                      isManager
                        ? 'bg-[#cba258] text-[#1E3932]'
                        : 'bg-[#d4e9e2] text-[#006241]'
                    }`}
                  >
                    {isManager ? 'Manager' : 'Staff'}
                  </span>
                </div>
                <p className="text-xs text-[#5a6265] truncate mt-0.5">
                  {currentUser?.email}
                </p>
              </div>
            </div>

            {/* Details list */}
            <div className="mt-4 pt-4 border-t border-[#edebe9] space-y-3">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-[#5a6265] font-medium shrink-0">
                  <Building2 size={14} className="text-[#00754A]" />
                  Workplace
                </span>
                <span className="font-semibold text-[#1E3932] truncate max-w-[140px] xs:max-w-[200px] text-right">
                  {workplaceName}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-[#5a6265] font-medium shrink-0">
                  <Store size={14} className="text-[#00754A]" />
                  Store Access
                </span>
                <span className="font-semibold text-[#1E3932] truncate max-w-[140px] xs:max-w-[200px] text-right">
                  {storeAccessLabel}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-[#5a6265] font-medium shrink-0">
                  <ShieldCheck size={14} className="text-[#00754A]" />
                  Permissions
                </span>
                <span className="font-semibold text-[#1E3932] truncate max-w-[140px] xs:max-w-[200px] text-right">
                  {isManager ? 'Store & Staff Admin' : 'Order Operations'}
                </span>
              </div>
            </div>
          </div>

          {/* Session Actions Card */}
          <div className="bg-white rounded-2xl p-4 border border-[#e2dfd9] shadow-xs space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#6b7280]">
              Session
            </h4>
            <button
              type="button"
              onClick={handleSignOut}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#f2f0eb] hover:bg-[#edebe9] text-[#1E3932] text-xs font-bold transition-all active:scale-[0.98] min-h-[44px] border border-[#e2dfd9]"
            >
              <LogOut size={15} />
              <span>Sign Out of OrderHub</span>
            </button>
          </div>

          {/* Danger Zone: User Account Deletion */}
          <div className="bg-rose-50/80 rounded-2xl p-4 sm:p-5 border border-rose-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle size={17} className="shrink-0" />
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Danger Zone
              </h4>
            </div>

            <p className="text-xs text-rose-900/80 leading-relaxed">
              Permanently delete your account. This removes your login credentials and workplace profile from the system. This action cannot be reversed.
            </p>

            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs">
                {deleteError}
              </div>
            )}

            {!isConfirmingDelete ? (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                className="cursor-pointer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] min-h-[44px]"
              >
                <UserX size={15} />
                <span>Delete Account</span>
              </button>
            ) : (
              <div className="p-3 bg-white/90 rounded-xl border border-rose-300 space-y-2.5 animate-fade-in">
                <p className="text-xs font-semibold text-rose-950">
                  Are you absolutely sure you want to delete <span className="font-bold underline">{currentUser?.email}</span>?
                </p>
                <div className="flex flex-col xs:flex-row items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteAccount}
                    className="cursor-pointer w-full xs:flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] min-h-[44px]"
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
                    className="cursor-pointer w-full xs:flex-1 inline-flex items-center justify-center px-3 py-2 rounded-full bg-white hover:bg-gray-100 text-gray-700 text-xs font-bold border border-gray-300 transition-all active:scale-[0.98] min-h-[44px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-[#e2dfd9] px-4 sm:px-5 py-3 flex justify-end pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#1E3932] hover:bg-[#2b5148] text-white text-xs font-bold transition-all active:scale-[0.98] min-h-[44px] flex items-center justify-center"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

