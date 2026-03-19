import React, { useState, useEffect, useCallback } from 'react';
import { X, Info } from 'lucide-react';
import Button from '../ui/Button';
import { EXPRESSIBLE_FIELDS, getAvailableExpressions, evaluateExpression } from '../../engine/expressions';
import type { ExpressionTemplate, ExpressionTemplateCreate } from '../../../shared/types';

/**
 * Modal for creating/editing expression templates.
 *
 * Shows a list of profile fields with an expression input next to each.
 * Includes a reference panel showing available expressions.
 */

interface TemplateEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ExpressionTemplateCreate) => Promise<void>;
  editTemplate?: ExpressionTemplate | null;
}

const TemplateEditorModal: React.FC<TemplateEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editTemplate,
}) => {
  const [name, setName] = useState('');
  const [fieldExpressions, setFieldExpressions] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReference, setShowReference] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  // Populate form when editing
  useEffect(() => {
    if (editTemplate) {
      setName(editTemplate.name);
      setFieldExpressions({ ...editTemplate.fieldExpressions });
    } else {
      setName('');
      setFieldExpressions({});
    }
    setError(null);
    setPreviews({});
  }, [editTemplate, isOpen]);

  const handleExpressionChange = useCallback((fieldKey: string, value: string) => {
    setFieldExpressions((prev) => {
      const next = { ...prev };
      if (value) {
        next[fieldKey] = value;
      } else {
        delete next[fieldKey];
      }
      return next;
    });
    // Clear preview for this field when expression changes
    setPreviews((prev) => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }, []);

  const handlePreview = useCallback((fieldKey: string, expression: string) => {
    if (!expression) return;
    const result = evaluateExpression(expression, 'John', fieldKey);
    setPreviews((prev) => ({ ...prev, [fieldKey]: result }));
  }, []);

  const handlePreviewAll = useCallback(() => {
    const newPreviews: Record<string, string> = {};
    for (const [key, expr] of Object.entries(fieldExpressions)) {
      if (expr) {
        newPreviews[key] = evaluateExpression(expr, 'Sample', key);
      }
    }
    setPreviews(newPreviews);
  }, [fieldExpressions]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Template name is required.');
      return;
    }

    // Filter out empty expressions
    const filtered: Record<string, string> = {};
    for (const [key, val] of Object.entries(fieldExpressions)) {
      if (val.trim()) filtered[key] = val.trim();
    }

    if (Object.keys(filtered).length === 0) {
      setError('At least one field expression is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), fieldExpressions: filtered });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const availableExprs = getAvailableExpressions();

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60">
      <div className="bg-navy-800 border border-border-default rounded-lg shadow-2xl w-[820px] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default">
          <h2 className="text-xl font-semibold text-white">
            {editTemplate ? 'Edit Template' : 'Create Expression Template'}
          </h2>
          <button
            onClick={onClose}
            className="text-text-secondary hover:text-white p-1 rounded hover:bg-navy-700 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Error */}
          {error && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">
              {error}
            </div>
          )}

          {/* Template Name */}
          <div>
            <label className="block text-sm text-text-secondary mb-1">Template Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Random US Profile"
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none transition-colors"
            />
          </div>

          {/* Reference toggle */}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-accent-teal">Field Expressions</h3>
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="sm" onClick={handlePreviewAll}>
                Preview All
              </Button>
              <button
                onClick={() => setShowReference(!showReference)}
                className="flex items-center gap-1.5 text-sm text-accent-teal hover:text-accent-teal/80 cursor-pointer"
              >
                <Info size={14} />
                {showReference ? 'Hide' : 'Show'} Reference
              </button>
            </div>
          </div>

          {/* Expression Reference Panel */}
          {showReference && (
            <div className="bg-navy-900 border border-border-default rounded p-4 space-y-1.5">
              <h4 className="text-sm font-semibold text-white mb-2">Available Expressions</h4>
              {availableExprs.map((expr) => (
                <div key={expr.token} className="flex items-start gap-3 text-sm">
                  <code className="text-accent-teal font-mono whitespace-nowrap min-w-[180px]">
                    {expr.token}
                  </code>
                  <span className="text-text-secondary">{expr.description}</span>
                </div>
              ))}
            </div>
          )}

          {/* Field → Expression grid */}
          <div className="space-y-2">
            {EXPRESSIBLE_FIELDS.map((field) => (
              <div key={field.key} className="flex items-center gap-3">
                <label className="text-sm text-text-secondary w-[180px] flex-shrink-0 text-right">
                  {field.label}
                </label>
                <input
                  type="text"
                  value={fieldExpressions[field.key] || ''}
                  onChange={(e) => handleExpressionChange(field.key, e.target.value)}
                  placeholder={`e.g., {{random}} or {{firstname}}`}
                  className="flex-1 bg-navy-900 border border-border-default rounded px-3 py-1.5 text-[14px] text-white font-mono
                             focus:border-accent-teal outline-none transition-colors"
                />
                {fieldExpressions[field.key] && (
                  <button
                    onClick={() => handlePreview(field.key, fieldExpressions[field.key])}
                    className="text-xs text-accent-teal hover:text-accent-teal/80 cursor-pointer whitespace-nowrap"
                  >
                    Preview
                  </button>
                )}
                {previews[field.key] && (
                  <span className="text-xs text-accent-green font-mono truncate max-w-[140px]" title={previews[field.key]}>
                    → {previews[field.key]}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-default">
          <Button variant="destructive" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : editTemplate ? 'Save Changes' : 'Create Template'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TemplateEditorModal;
