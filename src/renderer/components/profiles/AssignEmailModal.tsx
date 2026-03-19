/**
 * Modal to search and assign a saved email to a profile or account.
 * Loads all emails from the database, lets the user search by address,
 * and assigns the selected email to the target entity.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Search, Mail, Check } from 'lucide-react';
import type { Email } from '../../../shared/types';

interface AssignEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (email: Email) => void;
  targetName?: string;
  /** Label for what we're assigning to, e.g. "Profile" or "Account" */
  targetType?: string;
  /** Email addresses already assigned to other profiles — these will be hidden from the list */
  excludeEmails?: Set<string>;
}

const AssignEmailModal: React.FC<AssignEmailModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  targetName,
  targetType = 'Profile',
  excludeEmails,
}) => {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

  // Load all emails when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setSearch('');
    setSelectedEmailId(null);
    window.electronAPI.emailsGetAll().then((allEmails) => {
      setEmails(allEmails);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [isOpen]);

  // Remove emails already assigned to other profiles
  const available = useMemo(() => {
    if (!excludeEmails || excludeEmails.size === 0) return emails;
    return emails.filter((e) => !excludeEmails.has(e.email.toLowerCase()));
  }, [emails, excludeEmails]);

  const filtered = useMemo(() => {
    if (!search.trim()) return available;
    const q = search.toLowerCase();
    return available.filter((e) =>
      e.email.toLowerCase().includes(q) ||
      e.notes.toLowerCase().includes(q)
    );
  }, [available, search]);

  const handleConfirm = useCallback(() => {
    const email = emails.find((e) => e.id === selectedEmailId);
    if (email) {
      onSelect(email);
      onClose();
    }
  }, [selectedEmailId, emails, onSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-surface border border-border rounded-xl shadow-2xl w-[500px] max-h-[70vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Mail size={18} className="text-teal" />
              <h2 className="text-base font-semibold text-white">Assign Email</h2>
            </div>
            {targetName && (
              <p className="text-xs text-muted mt-1">
                Assigning to <span className="text-teal">{targetName}</span>
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 pt-3 pb-2 flex-shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search by email address or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              className="w-full pl-9 pr-3 py-2 bg-navy-800 border border-border rounded-lg text-sm
                         text-white placeholder:text-muted focus:outline-none focus:border-teal"
            />
          </div>
        </div>

        {/* Email List */}
        <div className="flex-1 overflow-y-auto px-4 pb-2 min-h-0">
          {loading ? (
            <p className="text-sm text-muted text-center py-8">Loading emails...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">
              {emails.length === 0
                ? 'No saved emails found.'
                : available.length === 0
                  ? 'All emails are already assigned to profiles.'
                  : 'No emails match your search.'}
            </p>
          ) : (
            <div className="space-y-1 mt-1">
              {filtered.map((email) => {
                const isSelected = selectedEmailId === email.id;
                return (
                  <button
                    key={email.id}
                    onClick={() => setSelectedEmailId(email.id)}
                    onDoubleClick={() => {
                      onSelect(email);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all text-left
                      ${
                        isSelected
                          ? 'border-teal bg-teal/10'
                          : 'border-transparent hover:border-border hover:bg-navy-800'
                      }
                    `}
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded-md bg-navy-700 flex items-center justify-center">
                      {isSelected ? (
                        <Check size={16} className="text-teal" />
                      ) : (
                        <Mail size={16} className="text-muted" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-white truncate block">
                        {email.email}
                      </span>
                      {email.notes && (
                        <span className="text-xs text-muted truncate block mt-0.5">
                          {email.notes}
                        </span>
                      )}
                    </div>
                    {email.password && (
                      <span className="text-xs text-muted flex-shrink-0">Has password</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted hover:text-white rounded-lg hover:bg-navy-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedEmailId}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors
              ${
                selectedEmailId
                  ? 'bg-teal text-white hover:bg-teal/90'
                  : 'bg-navy-700 text-muted cursor-not-allowed'
              }
            `}
          >
            Assign Email
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignEmailModal;
