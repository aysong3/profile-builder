import React, { useState } from 'react';
import { Lock, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import Button from '../components/ui/Button';

/**
 * Unlock screen — shown on subsequent launches (master password already exists).
 *
 * Features:
 * - Password input field with show/hide toggle
 * - "Unlock" button
 * - Failed attempt counter with visual feedback
 * - Increasing delay between attempts (handled in main process)
 * - "Forgot Password?" link with explanation that data cannot be recovered
 * - Loading state during password verification (Argon2id can take 1-2 seconds)
 */

interface UnlockScreenProps {
  onUnlocked: () => void;
}

const UnlockScreen: React.FC<UnlockScreenProps> = ({ onUnlocked }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  const canUnlock = password.length > 0 && !isUnlocking;

  const handleUnlock = async () => {
    if (!canUnlock) return;

    setIsUnlocking(true);
    setError('');

    try {
      const result = await window.electronAPI.authUnlock(password);
      if (result.success) {
        onUnlocked();
      } else {
        setError(result.error || 'Incorrect password.');
        setPassword(''); // Clear the field on failure
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && canUnlock) {
      handleUnlock();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen w-screen bg-navy-800 no-select">
      <div className="w-full max-w-md px-8">
        {/* Lock icon and title */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <Lock size={40} className="text-accent-teal" />
          </div>
          <h1 className="text-2xl font-semibold text-white mb-2">
            Profile Builder
          </h1>
          <p className="text-base text-text-secondary text-center">
            Enter your master password to unlock.
          </p>
        </div>

        {/* Password field */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Master Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="Enter your master password"
              className="w-full pr-12 bg-navy-900 border border-border-default rounded-md
                         focus:border-accent-teal transition-colors text-white"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted
                         hover:text-white transition-colors cursor-pointer"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-accent-red/10 border border-accent-red/30 rounded-md flex items-start gap-2">
            <AlertTriangle size={18} className="text-accent-red flex-shrink-0 mt-0.5" />
            <p className="text-sm text-accent-red">{error}</p>
          </div>
        )}

        {/* Unlock button */}
        <Button
          variant="primary"
          size="lg"
          className="w-full justify-center mb-4"
          disabled={!canUnlock}
          onClick={handleUnlock}
        >
          {isUnlocking ? 'Unlocking...' : 'Unlock'}
        </Button>

        {/* Forgot password link */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowForgotInfo(!showForgotInfo)}
            className="text-sm text-accent-teal hover:text-accent-teal/80 transition-colors cursor-pointer"
          >
            Forgot Password?
          </button>
        </div>

        {/* Forgot password info */}
        {showForgotInfo && (
          <div className="mt-4 p-4 bg-navy-700 border border-border-default rounded-md">
            <div className="flex items-start gap-2">
              <AlertTriangle size={18} className="text-orange-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-white mb-1.5">
                  Password Cannot Be Recovered
                </p>
                <p className="text-sm text-text-secondary">
                  Your master password is never stored — only a one-way hash is
                  kept for verification. All sensitive data (card numbers, passwords,
                  CVVs) is encrypted with a key derived from your master password.
                </p>
                <p className="text-sm text-text-secondary mt-2">
                  Without the correct password, encrypted data cannot be decrypted.
                  If you&apos;ve truly forgotten your password, you will need to
                  reset the application and re-enter your data.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UnlockScreen;
