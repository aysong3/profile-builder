/**
 * Modal for creating/editing a clipboard configuration.
 *
 * A clipboard config defines an ordered list of rows. Each row is either:
 * - "value" — a profile field name (e.g. shippingFirstName, cardNumber)
 * - "separator" — a literal separator string (e.g. "|", ",", tab, newline)
 *
 * When copying a profile, the app joins the rows in order using the config.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { X, Plus, Trash2, GripVertical, ArrowUp, ArrowDown } from 'lucide-react';
import Button from '../ui/Button';
import type { ClipboardConfig, ClipboardConfigRow } from '../../../shared/types';

/** All available profile fields that can be included */
const PROFILE_FIELDS: { value: string; label: string }[] = [
  { value: 'profileName', label: 'Profile Name' },
  { value: 'profileGroup', label: 'Group' },
  // Shipping
  { value: 'shippingFirstName', label: 'Shipping First Name' },
  { value: 'shippingLastName', label: 'Shipping Last Name' },
  { value: 'shippingEmail', label: 'Shipping Email' },
  { value: 'shippingPhone', label: 'Shipping Phone' },
  { value: 'shippingAddress1', label: 'Shipping Address 1' },
  { value: 'shippingAddress2', label: 'Shipping Address 2' },
  { value: 'shippingAddress3', label: 'Shipping Address 3' },
  { value: 'shippingCity', label: 'Shipping City' },
  { value: 'shippingState', label: 'Shipping State' },
  { value: 'shippingZip', label: 'Shipping Zip' },
  { value: 'shippingCountry', label: 'Shipping Country' },
  // Billing
  { value: 'billingFirstName', label: 'Billing First Name' },
  { value: 'billingLastName', label: 'Billing Last Name' },
  { value: 'billingEmail', label: 'Billing Email' },
  { value: 'billingPhone', label: 'Billing Phone' },
  { value: 'billingAddress1', label: 'Billing Address 1' },
  { value: 'billingAddress2', label: 'Billing Address 2' },
  { value: 'billingAddress3', label: 'Billing Address 3' },
  { value: 'billingCity', label: 'Billing City' },
  { value: 'billingState', label: 'Billing State' },
  { value: 'billingZip', label: 'Billing Zip' },
  { value: 'billingCountry', label: 'Billing Country' },
  // Payment
  { value: 'cardType', label: 'Card Type' },
  { value: 'cardNumber', label: 'Card Number' },
  { value: 'cardExpMonth', label: 'Card Exp Month' },
  { value: 'cardExpYear', label: 'Card Exp Year' },
  { value: 'cardCvv', label: 'Card CVV' },
  { value: 'cardholderName', label: 'Cardholder Name' },
];

/** Preset separator options */
const SEPARATOR_PRESETS = [
  { value: '|', label: 'Pipe ( | )' },
  { value: ',', label: 'Comma ( , )' },
  { value: '\t', label: 'Tab' },
  { value: '\n', label: 'New Line' },
  { value: ' ', label: 'Space' },
  { value: ':', label: 'Colon ( : )' },
  { value: ';', label: 'Semicolon ( ; )' },
];

interface ClipboardConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, rows: ClipboardConfigRow[]) => Promise<void>;
  editConfig?: ClipboardConfig | null;
}

const ClipboardConfigModal: React.FC<ClipboardConfigModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editConfig,
}) => {
  const [name, setName] = useState('');
  const [rows, setRows] = useState<ClipboardConfigRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form on open
  useEffect(() => {
    if (isOpen) {
      if (editConfig) {
        setName(editConfig.name);
        setRows([...editConfig.rows]);
      } else {
        setName('');
        setRows([]);
      }
      setError(null);
    }
  }, [isOpen, editConfig]);

  const addValueRow = useCallback(() => {
    setRows((prev) => [...prev, { fieldType: 'value', fieldValue: 'shippingFirstName' }]);
  }, []);

  const addSeparatorRow = useCallback(() => {
    setRows((prev) => [...prev, { fieldType: 'separator', fieldValue: '|' }]);
  }, []);

  const removeRow = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateRow = useCallback((index: number, updates: Partial<ClipboardConfigRow>) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...updates } : row))
    );
  }, []);

  const moveRow = useCallback((index: number, direction: 'up' | 'down') => {
    setRows((prev) => {
      const next = [...prev];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  }, []);

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setError('Configuration name is required.');
      return;
    }
    if (rows.length === 0) {
      setError('Add at least one row to the configuration.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(name.trim(), rows);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }, [name, rows, onSave, onClose]);

  if (!isOpen) return null;

  /** Get display label for a separator value */
  const getSeparatorLabel = (val: string): string => {
    const preset = SEPARATOR_PRESETS.find((s) => s.value === val);
    return preset ? preset.label : `"${val}"`;
  };

  /** Get display label for a field value */
  const getFieldLabel = (val: string): string => {
    const field = PROFILE_FIELDS.find((f) => f.value === val);
    return field ? field.label : val;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-navy-800 border border-border-default rounded-lg shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-default">
          <h2 className="text-lg font-semibold text-white">
            {editConfig ? 'Edit Configuration' : 'New Clipboard Configuration'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-text-secondary hover:text-white rounded hover:bg-navy-600 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">{error}</div>
          )}

          {/* Config name */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Configuration Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Full Profile Copy"
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors"
            />
          </div>

          {/* Row list */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Rows ({rows.length})
            </label>

            {rows.length === 0 && (
              <div className="text-center py-6 text-text-secondary text-sm border border-dashed border-border-default rounded">
                No rows yet. Add fields and separators to define the clipboard format.
              </div>
            )}

            <div className="space-y-1.5">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-navy-900 border border-border-default rounded px-3 py-2"
                >
                  {/* Row number */}
                  <span className="text-sm text-text-muted w-6 text-center flex-shrink-0">
                    {idx + 1}
                  </span>

                  {/* Row type badge */}
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded flex-shrink-0 ${
                      row.fieldType === 'value'
                        ? 'bg-accent-teal/20 text-accent-teal'
                        : 'bg-purple-500/20 text-purple-400'
                    }`}
                  >
                    {row.fieldType === 'value' ? 'Field' : 'Sep'}
                  </span>

                  {/* Value selector */}
                  {row.fieldType === 'value' ? (
                    <select
                      value={row.fieldValue}
                      onChange={(e) => updateRow(idx, { fieldValue: e.target.value })}
                      className="flex-1 bg-navy-800 border border-border-default rounded px-2 py-1 text-sm text-white
                                 focus:border-accent-teal outline-none cursor-pointer"
                    >
                      {PROFILE_FIELDS.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={row.fieldValue}
                      onChange={(e) => updateRow(idx, { fieldValue: e.target.value })}
                      className="flex-1 bg-navy-800 border border-border-default rounded px-2 py-1 text-sm text-white
                                 focus:border-accent-teal outline-none cursor-pointer"
                    >
                      {SEPARATOR_PRESETS.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  )}

                  {/* Move up/down */}
                  <button
                    onClick={() => moveRow(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1 text-text-secondary hover:text-white rounded hover:bg-navy-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    onClick={() => moveRow(idx, 'down')}
                    disabled={idx === rows.length - 1}
                    className="p-1 text-text-secondary hover:text-white rounded hover:bg-navy-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowDown size={14} />
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => removeRow(idx)}
                    className="p-1 text-text-secondary hover:text-accent-red rounded hover:bg-navy-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            {/* Add row buttons */}
            <div className="flex items-center gap-2 mt-3">
              <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={addValueRow}>
                Add Field
              </Button>
              <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={addSeparatorRow}>
                Add Separator
              </Button>
            </div>
          </div>

          {/* Preview */}
          {rows.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                Preview (example output)
              </label>
              <div className="bg-navy-900 border border-border-default rounded px-3 py-2 text-sm font-mono text-text-secondary break-all">
                {rows
                  .map((row) =>
                    row.fieldType === 'value'
                      ? `{${getFieldLabel(row.fieldValue)}}`
                      : row.fieldValue === '\n'
                        ? '↵'
                        : row.fieldValue === '\t'
                          ? '→'
                          : row.fieldValue
                  )
                  .join('')}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border-default">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : editConfig ? 'Update' : 'Create'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ClipboardConfigModal;
