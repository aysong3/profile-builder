import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import Button from '../ui/Button';
import { useCategoryStore } from '../../stores/useCategoryStore';
import type { Profile, ProfileCreate, CardType } from '../../../shared/types';

/**
 * Modal for creating and editing profiles.
 *
 * Sections:
 * 1. Profile Name / Group / Size
 * 2. Billing Address
 * 3. Shipping Address (with "Same as Billing" toggle)
 * 4. Payment Information
 *
 * On save, calls the appropriate store action (create or update).
 */

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProfileCreate) => Promise<void>;
  editProfile?: Profile | null;
  categoryId: string;
}

/** Default empty form values */
function getDefaultValues(categoryId: string): ProfileCreate {
  return {
    categoryId,
    profileName: '',
    profileGroup: '',
    billingFirstName: '',
    billingLastName: '',
    billingEmail: '',
    billingPhone: '',
    billingAddress1: '',
    billingAddress2: '',
    billingAddress3: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCountry: 'United States',
    sameAsShipping: true,
    shippingFirstName: '',
    shippingLastName: '',
    shippingEmail: '',
    shippingPhone: '',
    shippingAddress1: '',
    shippingAddress2: '',
    shippingAddress3: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    shippingCountry: 'United States',
    cardType: 'americanexpress',
    cardNumber: '',
    cardExpMonth: '',
    cardExpYear: '',
    cardCvv: '',
    cardholderName: '',
    onlyCheckoutOnce: false,
  };
}

const CARD_TYPES: { value: CardType; label: string }[] = [
  { value: 'visa', label: 'Visa' },
  { value: 'mastercard', label: 'Mastercard' },
  { value: 'americanexpress', label: 'American Express' },
  { value: 'discover', label: 'Discover' },
];

/** Reusable text input field — defined outside the modal to preserve identity across renders */
const FormField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
}> = ({ label, value, onChange, placeholder, type = 'text', className = '' }) => (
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

const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editProfile,
  categoryId,
}) => {
  const [form, setForm] = useState<ProfileCreate>(getDefaultValues(categoryId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { getCategories, loadCategories, loadedTypes } = useCategoryStore();
  const categories = getCategories('profile');

  useEffect(() => {
    if (!loadedTypes.has('profile')) loadCategories('profile');
  }, [loadedTypes, loadCategories]);

  // Populate form when editing
  useEffect(() => {
    if (editProfile) {
      const { id, createdAt, updatedAt, ...rest } = editProfile;
      setForm(rest);
    } else {
      setForm(getDefaultValues(categoryId));
    }
    setError(null);
  }, [editProfile, categoryId, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof ProfileCreate, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.profileName.trim()) {
      setError('Profile name is required.');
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
      <div className="bg-navy-800 border border-border-default rounded-lg shadow-2xl w-[720px] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default">
          <h2 className="text-xl font-semibold text-white">
            {editProfile ? 'Edit Profile' : 'Create Profile'}
          </h2>
          <button
            onClick={onClose}
            className="text-text-secondary hover:text-white p-1 rounded hover:bg-navy-700 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form body — scrollable */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Error message */}
          {error && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">
              {error}
            </div>
          )}

          {/* ─── Profile Info ─── */}
          <section>
            <h3 className="text-base font-semibold text-accent-teal mb-3">Profile Info</h3>
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Profile Name *" value={form.profileName} onChange={(v) => handleChange('profileName', v)} placeholder="My Profile" />
              <FormField label="Group" value={form.profileGroup} onChange={(v) => handleChange('profileGroup', v)} placeholder="Group" />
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
          </section>

          {/* ─── Shipping Address ─── */}
          <section>
            <h3 className="text-base font-semibold text-accent-teal mb-3">Shipping Address</h3>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="First Name" value={form.shippingFirstName} onChange={(v) => handleChange('shippingFirstName', v)} placeholder="John" />
              <FormField label="Last Name" value={form.shippingLastName} onChange={(v) => handleChange('shippingLastName', v)} placeholder="Doe" />
              <FormField label="Email" value={form.shippingEmail} onChange={(v) => handleChange('shippingEmail', v)} placeholder="john@example.com" />
              <FormField label="Phone" value={form.shippingPhone} onChange={(v) => handleChange('shippingPhone', v)} placeholder="555-1234" />
              <FormField label="Address Line 1" value={form.shippingAddress1} onChange={(v) => handleChange('shippingAddress1', v)} placeholder="123 Main St" />
              <FormField label="Address Line 2" value={form.shippingAddress2} onChange={(v) => handleChange('shippingAddress2', v)} placeholder="Apt 4B" />
              <FormField label="City" value={form.shippingCity} onChange={(v) => handleChange('shippingCity', v)} placeholder="New York" />
              <FormField label="State" value={form.shippingState} onChange={(v) => handleChange('shippingState', v)} placeholder="NY" />
              <FormField label="Zip" value={form.shippingZip} onChange={(v) => handleChange('shippingZip', v)} placeholder="10001" />
              <FormField label="Country" value={form.shippingCountry} onChange={(v) => handleChange('shippingCountry', v)} placeholder="United States" />
            </div>
          </section>

          {/* ─── Billing Address ─── */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-accent-teal">Billing Address</h3>
              <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.sameAsShipping}
                  onChange={(e) => handleChange('sameAsShipping', e.target.checked)}
                  className="accent-accent-teal w-4 h-4 cursor-pointer"
                />
                Same as Shipping
              </label>
            </div>
            {!form.sameAsShipping && (
              <div className="grid grid-cols-2 gap-3">
                <FormField label="First Name" value={form.billingFirstName} onChange={(v) => handleChange('billingFirstName', v)} placeholder="John" />
                <FormField label="Last Name" value={form.billingLastName} onChange={(v) => handleChange('billingLastName', v)} placeholder="Doe" />
                <FormField label="Email" value={form.billingEmail} onChange={(v) => handleChange('billingEmail', v)} placeholder="john@example.com" />
                <FormField label="Phone" value={form.billingPhone} onChange={(v) => handleChange('billingPhone', v)} placeholder="555-1234" />
                <FormField label="Address Line 1" value={form.billingAddress1} onChange={(v) => handleChange('billingAddress1', v)} placeholder="123 Main St" />
                <FormField label="Address Line 2" value={form.billingAddress2} onChange={(v) => handleChange('billingAddress2', v)} placeholder="Apt 4B" />
                <FormField label="City" value={form.billingCity} onChange={(v) => handleChange('billingCity', v)} placeholder="New York" />
                <FormField label="State" value={form.billingState} onChange={(v) => handleChange('billingState', v)} placeholder="NY" />
                <FormField label="Zip" value={form.billingZip} onChange={(v) => handleChange('billingZip', v)} placeholder="10001" />
                <FormField label="Country" value={form.billingCountry} onChange={(v) => handleChange('billingCountry', v)} placeholder="United States" />
              </div>
            )}
          </section>

          {/* ─── Payment ─── */}
          <section>
            <h3 className="text-base font-semibold text-accent-teal mb-3">Payment</h3>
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
              <FormField label="Cardholder Name" value={form.cardholderName} onChange={(v) => handleChange('cardholderName', v)} placeholder="John Doe" />
              <FormField label="Card Number" value={form.cardNumber} onChange={(v) => handleChange('cardNumber', v)} placeholder="4111111111111111" />
              <div className="grid grid-cols-3 gap-3">
                <FormField label="Exp Month" value={form.cardExpMonth} onChange={(v) => handleChange('cardExpMonth', v)} placeholder="01" />
                <FormField label="Exp Year" value={form.cardExpYear} onChange={(v) => handleChange('cardExpYear', v)} placeholder="2028" />
                <FormField label="CVV" value={form.cardCvv} onChange={(v) => handleChange('cardCvv', v)} placeholder="123" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-text-secondary mt-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.onlyCheckoutOnce}
                onChange={(e) => handleChange('onlyCheckoutOnce', e.target.checked)}
                className="accent-accent-teal w-4 h-4 cursor-pointer"
              />
              Only checkout once
            </label>
          </section>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-default">
          <Button variant="destructive" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? 'Saving...' : editProfile ? 'Save Changes' : 'Create Profile'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
