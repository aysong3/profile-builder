import React from 'react';
import type { PasswordStrength } from '../../../shared/types';

/**
 * Password strength indicator with color-coded bar and label.
 *
 * Strength levels:
 * - Weak (red):        < 8 chars or very simple
 * - Medium (orange):   8+ chars with some complexity
 * - Strong (yellow):   10+ chars with mixed case, numbers, and symbols
 * - Very Strong (green): 12+ chars with high entropy
 *
 * Displayed as a 4-segment bar that fills progressively with the strength color.
 */

interface PasswordStrengthProps {
  password: string;
}

/** Calculate password strength based on length and character variety */
function calculateStrength(password: string): PasswordStrength {
  if (password.length === 0) return 'weak';

  let score = 0;

  // Length scoring
  if (password.length >= 8) score += 1;
  if (password.length >= 10) score += 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;

  // Character variety scoring
  if (/[a-z]/.test(password)) score += 1;   // Has lowercase
  if (/[A-Z]/.test(password)) score += 1;   // Has uppercase
  if (/[0-9]/.test(password)) score += 1;   // Has numbers
  if (/[^a-zA-Z0-9]/.test(password)) score += 1; // Has special chars

  // Map score to strength level
  if (score <= 2) return 'weak';
  if (score <= 4) return 'medium';
  if (score <= 6) return 'strong';
  return 'veryStrong';
}

/** Strength level display configuration */
const STRENGTH_CONFIG: Record<PasswordStrength, { label: string; color: string; bars: number }> = {
  weak: { label: 'Weak', color: 'bg-red-500', bars: 1 },
  medium: { label: 'Medium', color: 'bg-orange-500', bars: 2 },
  strong: { label: 'Strong', color: 'bg-yellow-500', bars: 3 },
  veryStrong: { label: 'Very Strong', color: 'bg-accent-green', bars: 4 },
};

const PasswordStrengthIndicator: React.FC<PasswordStrengthProps> = ({ password }) => {
  const strength = calculateStrength(password);
  const config = STRENGTH_CONFIG[strength];

  if (password.length === 0) {
    return null; // Don't show anything if no password typed
  }

  return (
    <div className="mt-2">
      {/* Strength bar — 4 segments */}
      <div className="flex gap-1.5 mb-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              segment <= config.bars ? config.color : 'bg-navy-600'
            }`}
          />
        ))}
      </div>
      {/* Strength label */}
      <p
        className={`text-sm font-medium ${
          strength === 'weak'
            ? 'text-red-500'
            : strength === 'medium'
              ? 'text-orange-500'
              : strength === 'strong'
                ? 'text-yellow-500'
                : 'text-accent-green'
        }`}
      >
        {config.label}
      </p>
    </div>
  );
};

export { calculateStrength };
export default PasswordStrengthIndicator;
