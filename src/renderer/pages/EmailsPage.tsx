/**
 * Emails page — stores email addresses with optional passwords.
 *
 * Displays a table of emails with address, password (masked/reveal),
 * notes, and action buttons. Supports CRUD operations, paste detection
 * for "email:password" format, and category-based filtering through the sidebar.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { Mail, Plus, Pencil, Trash2, Eye, EyeOff, Copy, Check, Search, X, Upload } from 'lucide-react';
import Button from '../components/ui/Button';
import EmailModal from '../components/emails/EmailModal';
import BulkImportEmailModal from '../components/emails/BulkImportEmailModal';
import ContextMenu from '../components/ui/ContextMenu';
import type { ContextMenuItem } from '../components/ui/ContextMenu';
import { useEmailStore } from '../stores/useEmailStore';
import type { Email, EmailCreate } from '../../shared/types';

interface EmailsPageProps {
  categoryId: string;
}

const EmailsPage: React.FC<EmailsPageProps> = ({ categoryId }) => {
  const {
    emails,
    selectedIds,
    loading,
    loadEmails,
    createEmail,
    updateEmail,
    deleteEmail,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useEmailStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<Email | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bulkImportOpen, setBulkImportOpen] = useState(false);

  // Track which passwords are revealed per-row
  const [revealedPasswords, setRevealedPasswords] = useState<Set<string>>(new Set());
  // Track which fields were recently copied
  const [copiedFields, setCopiedFields] = useState<Set<string>>(new Set());

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    email: Email;
  } | null>(null);

  // Load emails when category changes
  useEffect(() => {
    loadEmails(categoryId);
  }, [categoryId, loadEmails]);

  // Reset revealed passwords on category change
  useEffect(() => {
    setRevealedPasswords(new Set());
  }, [categoryId]);

  const handleCreate = useCallback(() => {
    setEditingEmail(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((email: Email) => {
    setEditingEmail(email);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (data: EmailCreate) => {
      if (editingEmail) {
        await updateEmail({ id: editingEmail.id, ...data });
      } else {
        await createEmail(data);
      }
      // Reload to reflect category changes
      await loadEmails(categoryId);
    },
    [editingEmail, createEmail, updateEmail, loadEmails, categoryId]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteEmail(id);
    },
    [deleteEmail]
  );

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditingEmail(null);
  }, []);

  const handleBulkImport = useCallback(
    async (entries: EmailCreate[]) => {
      for (const entry of entries) {
        await createEmail(entry);
      }
      await loadEmails(categoryId);
    },
    [createEmail, loadEmails, categoryId]
  );

  const togglePasswordReveal = (id: string) => {
    setRevealedPasswords((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (value: string, fieldKey: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedFields((prev) => new Set([...prev, fieldKey]));
      setTimeout(() => {
        setCopiedFields((prev) => {
          const next = new Set(prev);
          next.delete(fieldKey);
          return next;
        });
      }, 1500);
    } catch {
      // Clipboard not available
    }
  };

  const handleDuplicate = useCallback(
    async (email: Email) => {
      await createEmail({
        categoryId: email.categoryId,
        email: email.email,
        password: email.password,
        notes: email.notes,
      });
      await loadEmails(categoryId);
    },
    [createEmail, loadEmails, categoryId]
  );

  // Context menu
  const handleContextMenu = useCallback((e: React.MouseEvent, email: Email) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, email });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const getContextMenuItems = useCallback(
    (email: Email): ContextMenuItem[] => [
      {
        label: 'Edit',
        icon: <Pencil size={14} />,
        onClick: () => handleEdit(email),
      },
      {
        label: 'Copy Email',
        icon: <Copy size={14} />,
        onClick: () => handleCopy(email.email, `email-${email.id}`),
      },
      {
        label: 'Duplicate',
        icon: <Copy size={14} />,
        onClick: () => handleDuplicate(email),
      },
      {
        label: 'Delete',
        icon: <Trash2 size={14} />,
        onClick: () => handleDelete(email.id),
        danger: true,
        divider: true,
      },
    ],
    [handleEdit, handleDelete, handleDuplicate]
  );

  // Filter by search query
  const displayed = searchQuery.trim()
    ? emails.filter((e) => {
        const q = searchQuery.toLowerCase();
        return (
          e.email.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q)
        );
      })
    : emails;

  const allSelected = displayed.length > 0 && selectedIds.size === displayed.length;

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && emails.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <Mail size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Emails Yet</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Store your email addresses with optional passwords. Paste in{' '}
            <span className="text-accent-teal font-medium">email:password</span> format to auto-split.
          </p>
          <div className="flex items-center gap-3">
            <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
              Add Email
            </Button>
            <Button variant="secondary" size="lg" icon={<Upload size={20} />} onClick={() => setBulkImportOpen(true)}>
              Bulk Import
            </Button>
          </div>
        </div>

        <EmailModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          onSave={handleSave}
          editEmail={editingEmail}
          categoryId={categoryId}
        />

        <BulkImportEmailModal
          isOpen={bulkImportOpen}
          onClose={() => setBulkImportOpen(false)}
          onImport={handleBulkImport}
          categoryId={categoryId}
        />
      </>
    );
  }

  // ─── Email Table ──────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-white">
            Emails
            <span className="text-text-secondary font-normal ml-2 text-base">
              ({displayed.length}{displayed.length !== emails.length ? ` / ${emails.length}` : ''})
            </span>
          </h2>

          {/* Inline search */}
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search emails..."
              className="bg-navy-900 border border-border-default rounded pl-8 pr-7 py-1.5 text-sm text-white
                         focus:border-accent-teal outline-none w-52 placeholder:text-text-secondary/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary hover:text-white cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={<Upload size={14} />} onClick={() => setBulkImportOpen(true)}>
            Import
          </Button>
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={handleCreate}>
            Add Email
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left">
          <thead className="sticky top-0 z-10">
            <tr className="bg-navy-900 border-b border-border-default">
              <th className="w-10 px-3 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => (allSelected ? clearSelection() : selectAll())}
                  className="accent-accent-teal w-4 h-4 cursor-pointer"
                />
              </th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Email</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Password</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Notes</th>
              <th className="w-24 px-3 py-3 text-sm font-medium text-text-secondary">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayed.map((email) => {
              const isSelected = selectedIds.has(email.id);
              const isRevealed = revealedPasswords.has(email.id);
              const isEmailCopied = copiedFields.has(`email-${email.id}`);
              const isPasswordCopied = copiedFields.has(`password-${email.id}`);

              return (
                <tr
                  key={email.id}
                  onClick={() => toggleSelection(email.id)}
                  onDoubleClick={() => handleEdit(email)}
                  onContextMenu={(e) => handleContextMenu(e, email)}
                  className={`
                    border-b border-border-default cursor-pointer transition-colors duration-100
                    ${isSelected ? 'bg-accent-teal/15 hover:bg-accent-teal/20' : 'hover:bg-navy-700/50'}
                  `}
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(email.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="accent-accent-teal w-4 h-4 cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-white font-medium max-w-[280px]">
                    <div className="flex items-center gap-1">
                      <span className="truncate">{email.email || '—'}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(email.email, `email-${email.id}`);
                        }}
                        className={`p-1 rounded flex-shrink-0 cursor-pointer transition-colors ${
                          isEmailCopied
                            ? 'text-accent-green'
                            : 'text-text-secondary hover:text-accent-teal'
                        }`}
                        title={isEmailCopied ? 'Copied!' : 'Copy email'}
                      >
                        {isEmailCopied ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[15px] text-text-secondary font-mono min-w-[70px]">
                        {email.password
                          ? isRevealed
                            ? email.password
                            : '••••••••'
                          : '—'}
                      </span>
                      {email.password && (
                        <>
                          <button
                            onClick={() => togglePasswordReveal(email.id)}
                            className="p-1 text-text-secondary hover:text-white rounded cursor-pointer"
                            title={isRevealed ? 'Hide' : 'Show'}
                          >
                            {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                          <button
                            onClick={() => handleCopy(email.password, `password-${email.id}`)}
                            className={`p-1 rounded cursor-pointer transition-colors ${
                              isPasswordCopied
                                ? 'text-accent-green'
                                : 'text-text-secondary hover:text-white'
                            }`}
                            title="Copy password"
                          >
                            {isPasswordCopied ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-muted truncate max-w-[200px]">
                    {email.notes || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEdit(email); }}
                        className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(email.id); }}
                        className="p-1.5 text-text-secondary hover:text-accent-red rounded hover:bg-navy-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <EmailModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSave={handleSave}
        editEmail={editingEmail}
        categoryId={categoryId}
      />

      <BulkImportEmailModal
        isOpen={bulkImportOpen}
        onClose={() => setBulkImportOpen(false)}
        onImport={handleBulkImport}
        categoryId={categoryId}
      />

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.email)}
          onClose={closeContextMenu}
        />
      )}
    </div>
  );
};

export default EmailsPage;
