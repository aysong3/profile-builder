import React, { useState } from 'react';
import { Shield, Eye, EyeOff } from 'lucide-react';
import Button from '../components/ui/Button';
import PasswordStrengthIndicator, {
  calculateStrength,
} from '../components/ui/PasswordStrength';

/**
 * Master Password Setup screen — shown on first launch.
 *
 * Features:
 * - Password input with show/hide toggle
 * - Confirm password field
 * - Password strength indicator (weak/medium/strong/very strong with color coding)
 * - "Create" button disabled until passwords match and meet minimum strength
 * - Error message display
 * - Loading state during key derivation (can take 1-2 seconds for Argon2id)
 */

interface MasterPasswordSetupProps {
  onPasswordCreated: () => void;
}

const MasterPasswordSetup: React.FC<MasterPasswordSetupProps> = ({
  onPasswordCreated,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Validation
  const passwordsMatch = password === confirmPassword && password.length > 0;
  const strength = calculateStrength(password);
  const meetsMinStrength = strength !== 'weak';
  const canCreate = passwordsMatch && meetsMinStrength && !isCreating;

  const handleCreate = async () => {
    if (!canCreate) return;

    setIsCreating(true);
    setError('');

    try {
      const result = await window.electronAPI.authCreatePassword(password);
      if (result.success) {
        onPasswordCreated();
      } else {
        setError(result.error || 'Failed to create master password.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Enter key to submit
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && canCreate) {
      handleCreate();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen w-screen bg-navy-800 no-select">
      {/* Centered card */}
      <div className="w-full max-w-md px-8">
        {/* Shield icon and title */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <Shield size={40} className="text-accent-teal" />
          </div>
          <h1 className="text-2xl font-semibold text-white mb-2">
            Create Master Password
          </h1>
          <p className="text-base text-text-secondary text-center">
            Your master password encrypts all sensitive data. Choose a strong
            password you can remember — it cannot be recovered if forgotten.
          </p>
        </div>

        {/* Password field */}
        <div className="mb-4">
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
          <PasswordStrengthIndicator password={password} />
        </div>

        {/* Confirm password field */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-text-secondary mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="Confirm your master password"
              className="w-full pr-12 bg-navy-900 border border-border-default rounded-md
                         focus:border-accent-teal transition-colors text-white"
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted
                         hover:text-white transition-colors cursor-pointer"
              tabIndex={-1}
            >
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {/* Mismatch warning */}
          {confirmPassword.length > 0 && !passwordsMatch && (
            <p className="text-sm text-accent-red mt-1.5">Passwords do not match.</p>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-accent-red/10 border border-accent-red/30 rounded-md">
            <p className="text-sm text-accent-red">{error}</p>
          </div>
        )}

        {/* Create button */}
        <Button
          variant="primary"
          size="lg"
          className="w-full justify-center"
          disabled={!canCreate}
          onClick={handleCreate}
        >
          {isCreating ? 'Creating...' : 'Create Master Password'}
        </Button>

        {/* Minimum strength hint */}
        {password.length > 0 && !meetsMinStrength && (
          <p className="text-sm text-text-muted text-center mt-3">
            Password must be at least <span className="text-accent-teal">Medium</span> strength.
          </p>
        )}
      </div>
    </div>
  );
};

export default MasterPasswordSetup;
