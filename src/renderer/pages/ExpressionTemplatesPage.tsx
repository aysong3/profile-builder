import React, { useEffect, useState, useCallback } from 'react';
import { FileCode2, Plus, Pencil, Trash2, Copy } from 'lucide-react';
import Button from '../components/ui/Button';
import TemplateEditorModal from '../components/expressions/TemplateEditorModal';
import { useTemplateStore } from '../stores/useTemplateStore';
import type { ExpressionTemplate, ExpressionTemplateCreate } from '../../shared/types';

/**
 * Expression Templates page — list, create, edit, delete templates.
 *
 * Accessed via the Profiles section sidebar sub-view "Expression Templates".
 */

const ExpressionTemplatesPage: React.FC = () => {
  const {
    templates,
    loading,
    loadTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  } = useTemplateStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ExpressionTemplate | null>(null);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleCreate = useCallback(() => {
    setEditingTemplate(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((template: ExpressionTemplate) => {
    setEditingTemplate(template);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (data: ExpressionTemplateCreate) => {
      if (editingTemplate) {
        await updateTemplate(editingTemplate.id, data);
      } else {
        await createTemplate(data);
      }
    },
    [editingTemplate, createTemplate, updateTemplate]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteTemplate(id);
    },
    [deleteTemplate]
  );

  const handleDuplicate = useCallback(
    async (template: ExpressionTemplate) => {
      await createTemplate({
        name: `${template.name} (Copy)`,
        fieldExpressions: { ...template.fieldExpressions },
      });
    },
    [createTemplate]
  );

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditingTemplate(null);
  }, []);

  /** Format field expressions for display */
  const formatExpressionSummary = (fieldExpressions: Record<string, string>): string => {
    const count = Object.keys(fieldExpressions).length;
    if (count === 0) return 'No expressions';
    const firstThree = Object.entries(fieldExpressions)
      .slice(0, 3)
      .map(([key, val]) => {
        // Shorten the field key for display
        const shortKey = key
          .replace('shipping', 'Ship.')
          .replace('billing', 'Bill.')
          .replace('FirstName', 'First')
          .replace('LastName', 'Last');
        return `${shortKey}: ${val}`;
      });
    const suffix = count > 3 ? ` +${count - 3} more` : '';
    return firstThree.join(', ') + suffix;
  };

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && templates.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <FileCode2 size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Expression Templates</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Expression templates let you define rules for auto-generating profile field values.
            Use expressions like{' '}
            <code className="text-accent-teal">{'{{random}}'}</code>,{' '}
            <code className="text-accent-teal">{'{{jig}}'}</code>, or{' '}
            <code className="text-accent-teal">{'{{catchall:domain.com}}'}</code>.
          </p>
          <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
            Create Template
          </Button>
        </div>

        <TemplateEditorModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          onSave={handleSave}
          editTemplate={editingTemplate}
        />
      </>
    );
  }

  // ─── Template List ──────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <h2 className="text-lg font-semibold text-white">
          Expression Templates
          <span className="text-text-secondary font-normal ml-2 text-base">
            ({templates.length})
          </span>
        </h2>
        <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={handleCreate}>
          New Template
        </Button>
      </div>

      {/* Template cards */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {templates.map((template) => (
          <div
            key={template.id}
            className="bg-navy-900 border border-border-default rounded-lg p-4 hover:border-accent-teal/40 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="text-[15px] font-semibold text-white mb-1">{template.name}</h3>
                <p className="text-sm text-text-secondary font-mono truncate">
                  {formatExpressionSummary(template.fieldExpressions)}
                </p>
                <p className="text-xs text-text-secondary mt-1.5">
                  {Object.keys(template.fieldExpressions).length} field
                  {Object.keys(template.fieldExpressions).length !== 1 ? 's' : ''} configured
                </p>
              </div>
              <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                <button
                  onClick={() => handleDuplicate(template)}
                  className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-700 cursor-pointer"
                  title="Duplicate"
                >
                  <Copy size={14} />
                </button>
                <button
                  onClick={() => handleEdit(template)}
                  className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-700 cursor-pointer"
                  title="Edit"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleDelete(template.id)}
                  className="p-1.5 text-text-secondary hover:text-accent-red rounded hover:bg-navy-700 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <TemplateEditorModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSave={handleSave}
        editTemplate={editingTemplate}
      />
    </div>
  );
};

export default ExpressionTemplatesPage;
