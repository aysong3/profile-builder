import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff, Copy, Check } from 'lucide-react';
import Button from '../ui/Button';
import { useCategoryStore } from '../../stores/useCategoryStore';
import type { Account, AccountCreate } from '../../../shared/types';

/**
 * Modal for creating and editing account credentials.
 *
 * Fields: Site Name, Site URL, Email, Username, Password (with show/hide toggle), Notes
 * FormField is defined at module level to prevent React focus-loss bugs.
 */

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: AccountCreate) => Promise<void>;
  editAccount?: Account | null;
  categoryId: string;
}

function getDefaultValues(categoryId: string): AccountCreate {
  return {
    categoryId,
    siteName: '',
    siteUrl: '',
    email: '',
    username: '',
    password: '',
    notes: '',
  };
}

/** Reusable text input — defined outside to preserve identity across renders */
const FormField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  type?: string;
}> = ({ label, value, onChange, placeholder, className = '', type = 'text' }) => (
  <div className={className}>
    <label className="block text-sm text-text-secondary mb-1">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                 focus:border-accent-teal outline-none transition-colors"
    />
  </div>
);

const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editAccount,
  categoryId,
}) => {
  const [form, setForm] = useState<AccountCreate>(getDefaultValues(categoryId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const { getCategories, loadCategories, loadedTypes } = useCategoryStore();
  const categories = getCategories('account');

  useEffect(() => {
    if (!loadedTypes.has('account')) loadCategories('account');
  }, [loadedTypes, loadCategories]);

  useEffect(() => {
    if (editAccount) {
      const { id, createdAt, updatedAt, ...rest } = editAccount;
      setForm(rest);
    } else {
      setForm(getDefaultValues(categoryId));
    }
    setError(null);
    setShowPassword(false);
    setCopied(false);
  }, [editAccount, isOpen, categoryId]);

  if (!isOpen) return null;

  const handleChange = (field: keyof AccountCreate, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCopyPassword = async () => {
    if (!form.password) return;
    try {
      await navigator.clipboard.writeText(form.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard not available
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.siteName.trim() && !form.email.trim()) {
      setError('Site name or email is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60">
      <div className="bg-navy-800 border border-border-default rounded-lg shadow-2xl w-[520px] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default">
          <h2 className="text-xl font-semibold text-white">
            {editAccount ? 'Edit Account' : 'Add Account'}
          </h2>
          <button
            onClick={onClose}
            className="text-text-secondary hover:text-white p-1 rounded hover:bg-navy-700 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <FormField
              label="Site Name"
              value={form.siteName}
              onChange={(v) => handleChange('siteName', v)}
              placeholder="e.g., Nike, Gmail, Shopify"
            />
            <FormField
              label="Site URL"
              value={form.siteUrl}
              onChange={(v) => handleChange('siteUrl', v)}
              placeholder="https://example.com"
            />
            <div>
              <label className="block text-sm text-text-secondary mb-1">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => handleChange('categoryId', e.target.value)}
                className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                           focus:border-accent-teal outline-none transition-colors cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Email"
              value={form.email}
              onChange={(v) => handleChange('email', v)}
              placeholder="user@example.com"
            />
            <FormField
              label="Username"
              value={form.username}
              onChange={(v) => handleChange('username', v)}
              placeholder="username"
            />
          </div>

          {/* Password field with show/hide toggle and copy button */}
          <div>
            <label className="block text-sm text-text-secondary mb-1">Password</label>
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                             focus:border-accent-teal outline-none transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-secondary hover:text-white rounded cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyPassword}
                className={`p-2 rounded border border-border-default transition-colors cursor-pointer ${
                  copied
                    ? 'text-accent-green bg-accent-green/10 border-accent-green/30'
                    : 'text-text-secondary hover:text-white hover:bg-navy-700'
                }`}
                title="Copy password"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Optional notes..."
              rows={3}
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-default">
          <Button variant="destructive" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : editAccount ? 'Save Changes' : 'Add Account'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AccountModal;
