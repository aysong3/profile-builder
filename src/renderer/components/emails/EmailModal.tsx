/**
 * Modal for creating/editing an email entry.
 * Email is mandatory, password is optional.
 * Supports paste detection for "email:password" format.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { X, Eye, EyeOff, Copy, Check } from 'lucide-react';
import type { EmailCreate, Email } from '../../../shared/types';
import { useCategoryStore } from '../../stores/useCategoryStore';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: EmailCreate) => Promise<void>;
  editEmail?: Email | null;
  categoryId: string;
}

function getDefaultValues(categoryId: string): EmailCreate {
  return {
    categoryId,
    email: '',
    password: '',
    notes: '',
  };
}

// Define FormField at module level to prevent React focus-loss bugs
const FormField: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ label, required, children }) => (
  <div>
    <label className="block text-sm font-medium text-text-secondary mb-1.5">
      {label}
      {required && <span className="text-accent-red ml-0.5">*</span>}
    </label>
    {children}
  </div>
);

const EmailModal: React.FC<EmailModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editEmail,
  categoryId,
}) => {
  const [form, setForm] = useState<EmailCreate>(getDefaultValues(categoryId));
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Category support
  const { loadCategories, getCategories, loadedTypes } = useCategoryStore();
  useEffect(() => {
    if (isOpen && !loadedTypes.has('email')) {
      loadCategories('email');
    }
  }, [isOpen, loadedTypes, loadCategories]);
  const emailCategories = getCategories('email');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (editEmail) {
        setForm({
          categoryId: editEmail.categoryId,
          email: editEmail.email,
          password: editEmail.password,
          notes: editEmail.notes,
        });
      } else {
        setForm(getDefaultValues(categoryId));
      }
      setShowPassword(false);
      setCopiedField(null);
      setError(null);
    }
  }, [isOpen, editEmail, categoryId]);

  const handleChange = useCallback(
    (field: keyof EmailCreate, value: string) => {
      setForm((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // Detect pasted email:password format
  const handleEmailPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pasted = e.clipboardData.getData('text').trim();
      if (pasted.includes(':') && !pasted.includes(' ')) {
        const [email, ...rest] = pasted.split(':');
        const password = rest.join(':');
        if (email && email.includes('@')) {
          e.preventDefault();
          setForm((prev) => ({
            ...prev,
            email,
            password: password || prev.password,
          }));
        }
      }
    },
    []
  );

  const handleCopy = useCallback(async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!form.email.trim()) {
      setError('Email is required.');
      return;
    }
    try {
      setError(null);
      await onSave(form);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }, [form, onSave, onClose]);

  if (!isOpen) return null;

  const inputClass =
    'w-full bg-navy-800 border border-border text-white text-[15px] px-3 py-2.5 rounded-lg focus:outline-none focus:border-teal';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />

      <div
        className="relative z-[51] bg-surface border border-border rounded-xl shadow-2xl flex flex-col"
        style={{ width: 480, maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <h2 className="text-base font-semibold text-white">
            {editEmail ? 'Edit Email' : 'Add Email'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="text-sm text-accent-red bg-accent-red/10 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* Email + Category row */}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Email" required>
              <input
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                onPaste={handleEmailPaste}
                placeholder="user@example.com"
                className={inputClass}
                autoFocus
              />
            </FormField>

            <FormField label="Category">
              <select
                value={form.categoryId}
                onChange={(e) => handleChange('categoryId', e.target.value)}
                className={inputClass}
              >
                {emailCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {/* Password */}
          <FormField label="Password">
            <div className="relative flex items-center gap-1">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Optional"
                className={`${inputClass} pr-20`}
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-muted hover:text-white transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                {form.password && (
                  <button
                    type="button"
                    onClick={() => handleCopy(form.password, 'password')}
                    className={`p-1 transition-colors ${
                      copiedField === 'password' ? 'text-accent-green' : 'text-muted hover:text-white'
                    }`}
                    tabIndex={-1}
                  >
                    {copiedField === 'password' ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                )}
              </div>
            </div>
          </FormField>

          {/* Notes */}
          <FormField label="Notes">
            <textarea
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Optional notes..."
              rows={3}
              className={`${inputClass} resize-none`}
            />
          </FormField>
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
            onClick={handleSubmit}
            className="px-4 py-2 text-sm bg-teal text-white rounded-lg font-medium hover:bg-teal/90 transition-colors"
          >
            {editEmail ? 'Save Changes' : 'Add Email'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailModal;
