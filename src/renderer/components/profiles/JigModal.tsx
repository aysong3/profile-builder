/**
 * Modal for jigging a profile — randomize name and/or phone number.
 *
 * Options:
 * - Random Name: replaces first + last name (billing & shipping) with real random names
 * - Random Phone: keeps area code, randomizes last 7 digits (billing & shipping)
 */

import React, { useState, useCallback } from 'react';
import { X, Shuffle } from 'lucide-react';
import type { Profile, ProfileUpdate } from '../../../shared/types';
import { randomFirstName, randomLastName, jigPhone } from '../../utils/nameData';

interface JigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJig: (update: ProfileUpdate) => Promise<void>;
  profiles: Profile[];
}

const JigModal: React.FC<JigModalProps> = ({ isOpen, onClose, onJig, profiles }) => {
  const [jigName, setJigName] = useState(true);
  const [jigPhoneNum, setJigPhoneNum] = useState(true);
  const [applying, setApplying] = useState(false);

  const handleApply = useCallback(async () => {
    if (profiles.length === 0) return;
    setApplying(true);

    try {
      for (const profile of profiles) {
        const update: ProfileUpdate = { id: profile.id };

        if (jigName) {
          const newFirst = randomFirstName();
          const newLast = randomLastName();
          update.shippingFirstName = newFirst;
          update.shippingLastName = newLast;
          if (!profile.sameAsShipping) {
            update.billingFirstName = randomFirstName();
            update.billingLastName = randomLastName();
          }
          update.cardholderName = `${newFirst} ${newLast}`;
        }

        if (jigPhoneNum) {
          if (profile.shippingPhone) {
            update.shippingPhone = jigPhone(profile.shippingPhone);
          }
          if (!profile.sameAsShipping && profile.billingPhone) {
            update.billingPhone = jigPhone(profile.billingPhone);
          }
        }

        await onJig(update);
      }
      onClose();
    } finally {
      setApplying(false);
    }
  }, [profiles, jigName, jigPhoneNum, onJig, onClose]);

  if (!isOpen || profiles.length === 0) return null;

  const nothingSelected = !jigName && !jigPhoneNum;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />

      <div
        className="relative z-[51] bg-surface border border-border rounded-xl shadow-2xl flex flex-col"
        style={{ width: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Shuffle size={18} className="text-teal" />
            <h2 className="text-base font-semibold text-white">Jig Profile</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          <p className="text-sm text-text-secondary">
            Jigging{' '}
            <span className="text-white font-medium">
              {profiles.length === 1 ? profiles[0].profileName : `${profiles.length} profiles`}
            </span>
          </p>

          {/* Checkboxes */}
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={jigName}
              onChange={(e) => setJigName(e.target.checked)}
              className="accent-accent-teal w-4 h-4 cursor-pointer"
            />
            <div>
              <span className="text-[15px] text-white group-hover:text-accent-teal transition-colors">
                Random Name
              </span>
              <p className="text-xs text-text-muted mt-0.5">
                Replace first &amp; last name with a random real name
              </p>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={jigPhoneNum}
              onChange={(e) => setJigPhoneNum(e.target.checked)}
              className="accent-accent-teal w-4 h-4 cursor-pointer"
            />
            <div>
              <span className="text-[15px] text-white group-hover:text-accent-teal transition-colors">
                Random Phone Number
              </span>
              <p className="text-xs text-text-muted mt-0.5">
                Keep area code, randomize the last 7 digits
              </p>
            </div>
          </label>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted hover:text-white rounded-lg hover:bg-navy-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={nothingSelected || applying}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors flex items-center gap-2
              ${
                !nothingSelected && !applying
                  ? 'bg-teal text-white hover:bg-teal/90'
                  : 'bg-navy-700 text-muted cursor-not-allowed'
              }
            `}
          >
            <Shuffle size={14} />
            {applying ? 'Applying...' : 'Jig'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default JigModal;
