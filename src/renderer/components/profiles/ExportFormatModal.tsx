/**
 * Modal for selecting the export format before exporting profiles.
 * Supports AYCD CSV, Hidden.ai CSV, and JSON formats.
 */

import React from 'react';
import { X, FileSpreadsheet, FileJson, Download } from 'lucide-react';
import type { ProfileExportFormat } from '../../../shared/types';

interface ExportFormatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (format: ProfileExportFormat) => void;
}

const FORMATS: { id: ProfileExportFormat; label: string; desc: string }[] = [
  {
    id: 'aycd',
    label: 'AYCD Template',
    desc: 'CSV format compatible with AYCD Toolbox and similar tools',
  },
  {
    id: 'hiddenai',
    label: 'Hidden.ai Template',
    desc: 'CSV format compatible with Hidden.ai profile imports',
  },
  {
    id: 'json',
    label: 'JSON',
    desc: 'Full profile data in JSON format for backup or transfer',
  },
];

export default function ExportFormatModal({ isOpen, onClose, onSelect }: ExportFormatModalProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 9998, backgroundColor: 'rgba(0,0,0,0.6)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          width: 420,
        }}
      >
        <div className="bg-surface border border-border rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Download size={18} className="text-teal" />
              <h2 className="text-base font-semibold text-white">Export Format</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Format Options */}
          <div className="p-4 space-y-2">
            {FORMATS.map((fmt) => (
              <button
                key={fmt.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const chosenFormat = fmt.id;
                  onSelect(chosenFormat);
                  onClose();
                }}
                className="w-full flex items-start gap-3 p-3 rounded-lg border border-border
                           hover:border-teal/50 hover:bg-teal/5 transition-all text-left group cursor-pointer"
              >
                <div className="mt-0.5 text-muted group-hover:text-teal transition-colors">
                  {fmt.id === 'json' ? <FileJson size={20} /> : <FileSpreadsheet size={20} />}
                </div>
                <div>
                  <div className="text-sm font-medium text-white group-hover:text-teal transition-colors">
                    {fmt.label}
                  </div>
                  <div className="text-xs text-muted mt-0.5">{fmt.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
