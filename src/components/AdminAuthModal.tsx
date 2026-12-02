import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useTournamentStore } from '../store/tournamentStore';

export const AdminAuthModal: React.FC = () => {
  const authModalOpen = useTournamentStore((s) => s.authModalOpen);
  const authPromptReason = useTournamentStore((s) => s.authPromptReason);
  const adminPinHash = useTournamentStore((s) => s.adminPinHash);
  const authLockoutUntil = useTournamentStore((s) => s.authLockoutUntil);
  const closeAuthModal = useTournamentStore((s) => s.closeAuthModal);
  const setupAdminPasscode = useTournamentStore((s) => s.setupAdminPasscode);
  const unlockAdmin = useTournamentStore((s) => s.unlockAdmin);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showText, setShowText] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSetupMode = adminPinHash === null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (authModalOpen) {
      setPasscode('');
      setConfirmPasscode('');
      setShowText(false);
      setError(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [authModalOpen]);

  // Light dismiss outside-rect fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) closeAuthModal();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [closeAuthModal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSetupMode) {
      if (passcode.trim().length < 4) {
        setError('Please choose a passcode of at least 4 characters.');
        return;
      }
      if (passcode.trim() !== confirmPasscode.trim()) {
        setError('Passcodes do not match.');
        return;
      }
      setSubmitting(true);
      const res = await setupAdminPasscode(passcode);
      setSubmitting(false);
      if (!res.ok) setError(res.error ?? 'Setup failed.');
      return;
    }

    setSubmitting(true);
    const res = await unlockAdmin(passcode);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
    }
  };

  const lockedSeconds =
    authLockoutUntil && authLockoutUntil > Date.now()
      ? Math.ceil((authLockoutUntil - Date.now()) / 1000)
      : 0;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="admin-auth-title"
      onClose={closeAuthModal}
      className="w-full max-w-md"
    >
      {authModalOpen && (
        <div className="arcade-panel rounded-3xl bg-gradient-to-b from-[#21185c] to-[#101338] text-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF2D95] to-[#FF6B1A] border-[3px] border-[#090c24] flex items-center justify-center shadow">
                {isSetupMode ? (
                  <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5 text-white" aria-hidden="true" />
                )}
              </div>
              <div>
                <h1
                  id="admin-auth-title"
                  className="font-display text-base sm:text-lg text-[#FFD500]"
                >
                  {isSetupMode ? 'SET ADMIN PASSCODE' : 'ADMIN LOGIN REQUIRED'}
                </h1>
                <p className="text-[11px] font-semibold text-indigo-200/80">
                  Players stay in View-Only mode and can inspect screenshots without logging in.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close admin authentication dialog"
              className="arcade-btn w-8 h-8 rounded-xl bg-[#262b6b] text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {authPromptReason && (
            <div
              role="status"
              className="mb-4 rounded-xl border-2 border-[#FF6B1A] bg-[#36162b] px-3 py-2 text-xs font-semibold text-amber-100"
            >
              {authPromptReason}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-bold text-sky-200 mb-1.5"
              >
                {isSetupMode ? 'Create Your Admin Passcode (min 4 chars)' : 'Enter Admin Passcode'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode-input"
                  type={showText ? 'text' : 'password'}
                  autoFocus
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter secret PIN or password"
                  required
                  className="w-full rounded-xl border-2 border-[#090c24] bg-[#0b0e2a] pl-3 pr-10 py-2.5 text-sm font-bold text-white placeholder:text-indigo-300/40"
                />
                <button
                  type="button"
                  onClick={() => setShowText((v) => !v)}
                  aria-label={showText ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-indigo-200 hover:text-white cursor-pointer"
                >
                  {showText ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-xs font-bold text-sky-200 mb-1.5"
                >
                  Confirm Admin Passcode
                </label>
                <input
                  id="admin-passcode-confirm"
                  type={showText ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter passcode"
                  required
                  className="w-full rounded-xl border-2 border-[#090c24] bg-[#0b0e2a] px-3 py-2.5 text-sm font-bold text-white placeholder:text-indigo-300/40"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-bold text-rose-400">
                {error}
              </p>
            )}

            {lockedSeconds > 0 && (
              <p role="status" className="text-xs font-bold text-amber-300">
                Lockout active ({lockedSeconds}s remaining).
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-indigo-400/20">
              <button
                type="button"
                onClick={closeAuthModal}
                className="arcade-btn px-4 py-2 rounded-xl bg-[#262b6b] text-white text-xs font-arcade font-bold cursor-pointer"
              >
                Stay in Player View
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="arcade-btn px-5 py-2 rounded-xl bg-gradient-to-r from-[#7CFC00] to-[#2ED573] text-[#090c24] text-xs font-display inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                {submitting
                  ? 'Verifying...'
                  : isSetupMode
                    ? 'Save & Unlock Admin'
                    : 'Unlock Admin'}
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
};
