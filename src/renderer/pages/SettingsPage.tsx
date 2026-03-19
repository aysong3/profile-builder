import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Lock, Clock, Shield, RotateCcw } from 'lucide-react';
import Button from '../components/ui/Button';
import type { AutoLockTimeout } from '../../shared/types';

/**
 * Settings page — application configuration.
 *
 * Panels:
 * - Security: Change password, auto-lock timeout
 * - Data: Reset database
 */

const AUTO_LOCK_OPTIONS: { value: AutoLockTimeout; label: string }[] = [
  { value: 0, label: 'Never' },
  { value: 60000, label: '1 minute' },
  { value: 300000, label: '5 minutes' },
  { value: 900000, label: '15 minutes' },
  { value: 1800000, label: '30 minutes' },
  { value: 3600000, label: '1 hour' },
];

const SettingsPage: React.FC = () => {
  // ─── Auto-lock ─────────────────────────────────────────────────────
  const [autoLock, setAutoLock] = useState<AutoLockTimeout>(300000);

  useEffect(() => {
    window.electronAPI.getAutoLockTimeout().then(setAutoLock);
  }, []);

  const handleAutoLockChange = useCallback(async (value: AutoLockTimeout) => {
    setAutoLock(value);
    await window.electronAPI.setAutoLockTimeout(value);
  }, []);

  // ─── Change Password ──────────────────────────────────────────────
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const handleChangePassword = useCallback(async () => {
    setPwError(null);
    setPwSuccess(false);

    if (!currentPw) { setPwError('Current password is required.'); return; }
    if (newPw.length < 6) { setPwError('New password must be at least 6 characters.'); return; }
    if (newPw !== confirmPw) { setPwError('New passwords do not match.'); return; }

    setPwSaving(true);
    try {
      const result = await window.electronAPI.authChangePassword(currentPw, newPw);
      if (result.success) {
        setPwSuccess(true);
        setCurrentPw('');
        setNewPw('');
        setConfirmPw('');
      } else {
        setPwError(result.error || 'Failed to change password.');
      }
    } catch (err) {
      setPwError((err as Error).message);
    } finally {
      setPwSaving(false);
    }
  }, [currentPw, newPw, confirmPw]);

  // ─── Lock App ─────────────────────────────────────────────────────
  const handleLock = useCallback(async () => {
    await window.electronAPI.authLock();
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8 max-w-2xl">
      <h1 className="text-2xl font-semibold text-white flex items-center gap-3">
        <Settings size={24} className="text-accent-teal" />
        Settings
      </h1>

      {/* ─── Security ────────────────────────────────────────────────── */}
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-accent-teal flex items-center gap-2">
          <Shield size={18} />
          Security
        </h2>

        {/* Auto-Lock Timeout */}
        <div className="bg-navy-900 border border-border-default rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-medium text-white flex items-center gap-2">
                <Clock size={16} className="text-text-secondary" />
                Auto-Lock Timeout
              </h3>
              <p className="text-sm text-text-secondary mt-1">
                Automatically lock the app after a period of inactivity.
              </p>
            </div>
            <select
              value={autoLock}
              onChange={(e) => handleAutoLockChange(Number(e.target.value) as AutoLockTimeout)}
              className="bg-navy-800 border border-border-default rounded px-3 py-1.5 text-[15px] text-white
                         focus:border-accent-teal outline-none cursor-pointer"
            >
              {AUTO_LOCK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Lock Now */}
        <div className="bg-navy-900 border border-border-default rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-medium text-white flex items-center gap-2">
                <Lock size={16} className="text-text-secondary" />
                Lock App
              </h3>
              <p className="text-sm text-text-secondary mt-1">
                Lock the app now and require password to unlock.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLock}>
              Lock Now
            </Button>
          </div>
        </div>

        {/* Change Password */}
        <div className="bg-navy-900 border border-border-default rounded-lg p-4 space-y-3">
          <h3 className="text-[15px] font-medium text-white flex items-center gap-2">
            <Lock size={16} className="text-text-secondary" />
            Change Master Password
          </h3>

          {pwError && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">{pwError}</div>
          )}
          {pwSuccess && (
            <div className="text-accent-green text-sm bg-accent-green/10 px-3 py-2 rounded">
              Password changed successfully.
            </div>
          )}

          <div className="space-y-2">
            <input
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Current password"
              className="w-full bg-navy-800 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors"
            />
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="New password (min 6 characters)"
              className="w-full bg-navy-800 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors"
            />
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Confirm new password"
              className="w-full bg-navy-800 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors"
            />
          </div>
          <Button variant="primary" size="sm" onClick={handleChangePassword} disabled={pwSaving}>
            {pwSaving ? 'Changing...' : 'Change Password'}
          </Button>
        </div>
      </section>

      {/* ─── Data ─────────────────────────────────────────────────────── */}
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-accent-teal flex items-center gap-2">
          <RotateCcw size={18} />
          Data
        </h2>

        <div className="bg-navy-900 border border-border-default rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-medium text-white">App Version</h3>
              <p className="text-sm text-text-secondary mt-1">Profile Builder v1.0.0</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SettingsPage;
