import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import Button from '../ui/Button';
import { useCategoryStore } from '../../stores/useCategoryStore';
import type { Card, CardCreate, CardType } from '../../../shared/types';

/**
 * Modal for creating and editing standalone cards.
 */

interface CardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CardCreate) => Promise<void>;
  editCard?: Card | null;
  categoryId?: string;
}

const CARD_TYPES: { value: CardType; label: string }[] = [
  { value: 'visa', label: 'Visa' },
  { value: 'mastercard', label: 'Mastercard' },
  { value: 'americanexpress', label: 'American Express' },
  { value: 'discover', label: 'Discover' },
];

function getDefaultValues(): CardCreate {
  return {
    categoryId: 'all-card',
    cardType: 'americanexpress',
    cardNumber: '',
    cardExpMonth: '',
    cardExpYear: '',
    cardCvv: '',
    cardholderName: '',
    nickname: '',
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
}> = ({ label, value, onChange, placeholder, className = '' }) => (
  <div className={className}>
    <label className="block text-sm text-text-secondary mb-1">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                 focus:border-accent-teal outline-none transition-colors"
    />
  </div>
);

const CardModal: React.FC<CardModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editCard,
  categoryId = 'all-card',
}) => {
  const [form, setForm] = useState<CardCreate>(getDefaultValues());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { getCategories, loadCategories, loadedTypes } = useCategoryStore();
  const categories = getCategories('card');

  useEffect(() => {
    if (!loadedTypes.has('card')) loadCategories('card');
  }, [loadedTypes, loadCategories]);

  useEffect(() => {
    if (editCard) {
      const { id, createdAt, updatedAt, ...rest } = editCard;
      setForm(rest);
    } else {
      setForm({ ...getDefaultValues(), categoryId });
    }
    setError(null);
  }, [editCard, isOpen, categoryId]);

  if (!isOpen) return null;

  const handleChange = (field: keyof CardCreate, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cardholderName.trim() && !form.nickname.trim()) {
      setError('Cardholder name or nickname is required.');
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
            {editCard ? 'Edit Card' : 'Add Card'}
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

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Nickname"
              value={form.nickname}
              onChange={(v) => handleChange('nickname', v)}
              placeholder="e.g., Personal Amex"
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
            <div>
              <label className="block text-sm text-text-secondary mb-1">Card Type</label>
              <select
                value={form.cardType}
                onChange={(e) => handleChange('cardType', e.target.value)}
                className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                           focus:border-accent-teal outline-none transition-colors cursor-pointer"
              >
                {CARD_TYPES.map((ct) => (
                  <option key={ct.value} value={ct.value}>
                    {ct.label}
                  </option>
                ))}
              </select>
            </div>
            <FormField
              label="Cardholder Name"
              value={form.cardholderName}
              onChange={(v) => handleChange('cardholderName', v)}
              placeholder="John Doe"
            />
          </div>

          <FormField
            label="Card Number"
            value={form.cardNumber}
            onChange={(v) => handleChange('cardNumber', v)}
            placeholder="4111111111111111"
          />

          <div className="grid grid-cols-3 gap-3">
            <FormField
              label="Exp Month"
              value={form.cardExpMonth}
              onChange={(v) => handleChange('cardExpMonth', v)}
              placeholder="01"
            />
            <FormField
              label="Exp Year"
              value={form.cardExpYear}
              onChange={(v) => handleChange('cardExpYear', v)}
              placeholder="2028"
            />
            <FormField
              label="CVV"
              value={form.cardCvv}
              onChange={(v) => handleChange('cardCvv', v)}
              placeholder="123"
            />
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Optional notes..."
              rows={2}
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
            {saving ? 'Saving...' : editCard ? 'Save Changes' : 'Add Card'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CardModal;
