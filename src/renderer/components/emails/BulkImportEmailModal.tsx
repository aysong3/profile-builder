/**
 * Modal for bulk importing emails from a pasted list.
 *
 * Supports formats (one per line):
 *   - email
 *   - email:password
 *
 * Blank lines and duplicates within the paste are skipped.
 * Shows a preview count before importing.
 */

import React, { useState, useCallback } from 'react';
import { X, Upload, AlertCircle } from 'lucide-react';
import type { EmailCreate } from '../../../shared/types';

interface BulkImportEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (emails: EmailCreate[]) => Promise<void>;
  categoryId: string;
}

/** Parse a block of text into EmailCreate entries */
function parseEmails(text: string, categoryId: string): { emails: EmailCreate[]; skipped: number } {
  const lines = text.split(/\r?\n/);
  const seen = new Set<string>();
  const emails: EmailCreate[] = [];
  let skipped = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let email: string;
    let password = '';

    // Check for email:password format
    if (line.includes(':') && !line.includes(' ')) {
      const [first, ...rest] = line.split(':');
      email = first.trim();
      password = rest.join(':').trim();
    } else {
      email = line;
    }

    // Basic email validation — must contain @
    if (!email.includes('@')) {
      skipped++;
      continue;
    }

    // Skip duplicates within this paste
    const key = email.toLowerCase();
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);

    emails.push({
      categoryId,
      email,
      password,
      notes: '',
    });
  }

  return { emails, skipped };
}

const BulkImportEmailModal: React.FC<BulkImportEmailModalProps> = ({
  isOpen,
  onClose,
  onImport,
  categoryId,
}) => {
  const [text, setText] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state on open
  const handleClose = useCallback(() => {
    setText('');
    setError(null);
    setImporting(false);
    onClose();
  }, [onClose]);

  const parsed = text.trim() ? parseEmails(text, categoryId) : null;
  const validCount = parsed?.emails.length ?? 0;
  const skippedCount = parsed?.skipped ?? 0;

  const handleImport = useCallback(async () => {
    if (!parsed || parsed.emails.length === 0) {
      setError('No valid emails found. Each line should be an email or email:password.');
      return;
    }

    try {
      setError(null);
      setImporting(true);
      await onImport(parsed.emails);
      handleClose();
    } catch (err) {
      setError((err as Error).message);
      setImporting(false);
    }
  }, [parsed, onImport, handleClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60" onClick={handleClose} />

      <div
        className="relative z-[51] bg-surface border border-border rounded-xl shadow-2xl flex flex-col"
        style={{ width: 540, maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Upload size={18} className="text-teal" />
            <h2 className="text-base font-semibold text-white">Bulk Import Emails</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {error && (
            <div className="flex items-center gap-2 text-sm text-accent-red bg-accent-red/10 px-3 py-2 rounded-lg">
              <AlertCircle size={14} className="flex-shrink-0" />
              {error}
            </div>
          )}

          <p className="text-sm text-text-secondary">
            Paste your emails below, one per line. Supports{' '}
            <span className="text-white font-medium">email</span> or{' '}
            <span className="text-white font-medium">email:password</span> format.
          </p>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`user1@example.com\nuser2@example.com:mypassword\nuser3@example.com:pass123`}
            rows={12}
            autoFocus
            className="w-full bg-navy-800 border border-border text-white text-[14px] font-mono
                       px-3 py-2.5 rounded-lg focus:outline-none focus:border-teal resize-none
                       placeholder:text-text-secondary/40"
          />

          {/* Preview stats */}
          {text.trim() && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-accent-teal font-medium">
                {validCount} email{validCount !== 1 ? 's' : ''} ready
              </span>
              {skippedCount > 0 && (
                <span className="text-text-muted">
                  {skippedCount} skipped (invalid or duplicate)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border flex-shrink-0">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm text-muted hover:text-white rounded-lg hover:bg-navy-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={validCount === 0 || importing}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors flex items-center gap-2
              ${
                validCount > 0 && !importing
                  ? 'bg-teal text-white hover:bg-teal/90'
                  : 'bg-navy-700 text-muted cursor-not-allowed'
              }
            `}
          >
            <Upload size={14} />
            {importing ? 'Importing...' : `Import ${validCount} Email${validCount !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkImportEmailModal;
