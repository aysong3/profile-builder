/**
 * Clipboard Configuration page — manage clipboard format definitions.
 *
 * Accessed via the "spreadsheets" sub-view in the Profiles section.
 * Each config defines the format for copying profile data to clipboard.
 * Only one config can be active at a time (shown with a teal badge).
 */

import React, { useEffect, useState, useCallback } from 'react';
import { ClipboardList, Plus, Pencil, Trash2, Check, Copy } from 'lucide-react';
import Button from '../components/ui/Button';
import ClipboardConfigModal from '../components/clipboard/ClipboardConfigModal';
import { useClipboardStore } from '../stores/useClipboardStore';
import type { ClipboardConfig, ClipboardConfigRow } from '../../shared/types';

/** Get display label for a field */
function getFieldLabel(val: string): string {
  const map: Record<string, string> = {
    profileName: 'Profile Name',
    profileGroup: 'Group',
    shippingFirstName: 'Ship First',
    shippingLastName: 'Ship Last',
    shippingEmail: 'Ship Email',
    shippingPhone: 'Ship Phone',
    shippingAddress1: 'Ship Addr 1',
    shippingAddress2: 'Ship Addr 2',
    shippingAddress3: 'Ship Addr 3',
    shippingCity: 'Ship City',
    shippingState: 'Ship State',
    shippingZip: 'Ship Zip',
    shippingCountry: 'Ship Country',
    billingFirstName: 'Bill First',
    billingLastName: 'Bill Last',
    billingEmail: 'Bill Email',
    billingPhone: 'Bill Phone',
    billingAddress1: 'Bill Addr 1',
    billingAddress2: 'Bill Addr 2',
    billingAddress3: 'Bill Addr 3',
    billingCity: 'Bill City',
    billingState: 'Bill State',
    billingZip: 'Bill Zip',
    billingCountry: 'Bill Country',
    cardType: 'Card Type',
    cardNumber: 'Card #',
    cardExpMonth: 'Exp Month',
    cardExpYear: 'Exp Year',
    cardCvv: 'CVV',
    cardholderName: 'Cardholder',
  };
  return map[val] || val;
}

/** Summarize a config's rows into a short preview string */
function summarizeRows(rows: ClipboardConfigRow[]): string {
  return rows
    .map((r) => {
      if (r.fieldType === 'value') return getFieldLabel(r.fieldValue);
      if (r.fieldValue === '\n') return '↵';
      if (r.fieldValue === '\t') return '→';
      return r.fieldValue;
    })
    .join(' ');
}

const ClipboardConfigPage: React.FC = () => {
  const {
    configs,
    loading,
    loadConfigs,
    createConfig,
    updateConfig,
    deleteConfig,
    setActive,
  } = useClipboardStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ClipboardConfig | null>(null);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  const handleCreate = useCallback(() => {
    setEditingConfig(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((config: ClipboardConfig) => {
    setEditingConfig(config);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (name: string, rows: ClipboardConfigRow[]) => {
      if (editingConfig) {
        await updateConfig(editingConfig.id, { name, rows });
      } else {
        await createConfig({ name, rows, isActive: false });
      }
    },
    [editingConfig, createConfig, updateConfig]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteConfig(id);
    },
    [deleteConfig]
  );

  const handleSetActive = useCallback(
    async (id: string) => {
      await setActive(id);
    },
    [setActive]
  );

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && configs.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <ClipboardList size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Clipboard Configs</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Create clipboard configurations to define how profile data is formatted
            when copied to your clipboard.
          </p>
          <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
            Create Configuration
          </Button>
        </div>

        <ClipboardConfigModal
          isOpen={modalOpen}
          onClose={() => { setModalOpen(false); setEditingConfig(null); }}
          onSave={handleSave}
          editConfig={editingConfig}
        />
      </>
    );
  }

  // ─── Config List ────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <h2 className="text-lg font-semibold text-white">
          Clipboard Configurations
          <span className="text-text-secondary font-normal ml-2 text-base">
            ({configs.length})
          </span>
        </h2>
        <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={handleCreate}>
          New Config
        </Button>
      </div>

      {/* Config cards */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {configs.map((config) => (
          <div
            key={config.id}
            className={`
              bg-navy-900 border rounded-lg p-4 transition-colors
              ${config.isActive
                ? 'border-accent-teal/50 bg-accent-teal/5'
                : 'border-border-default hover:border-border-default/80'
              }
            `}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-medium text-white">{config.name}</h3>
                {config.isActive && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-accent-teal/20 text-accent-teal flex items-center gap-1">
                    <Check size={12} />
                    Active
                  </span>
                )}
                {config.id === 'default-clipboard' && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-navy-700 text-text-secondary">
                    Default
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {!config.isActive && (
                  <button
                    onClick={() => handleSetActive(config.id)}
                    className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                    title="Set as Active"
                  >
                    <Check size={14} />
                  </button>
                )}
                <button
                  onClick={() => handleEdit(config)}
                  className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                  title="Edit"
                >
                  <Pencil size={14} />
                </button>
                {config.id !== 'default-clipboard' && (
                  <button
                    onClick={() => handleDelete(config.id)}
                    className="p-1.5 text-text-secondary hover:text-accent-red rounded hover:bg-navy-600 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Row summary */}
            <div className="text-sm text-text-secondary">
              <span className="text-text-muted">{config.rows.length} rows:</span>{' '}
              <span className="font-mono text-xs">
                {summarizeRows(config.rows).slice(0, 120)}
                {summarizeRows(config.rows).length > 120 ? '...' : ''}
              </span>
            </div>
          </div>
        ))}
      </div>

      <ClipboardConfigModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingConfig(null); }}
        onSave={handleSave}
        editConfig={editingConfig}
      />
    </div>
  );
};

export default ClipboardConfigPage;
