/**
 * Accounts page — credential vault for storing site accounts.
 *
 * Displays a table of accounts with site name, email, username, password
 * (masked), notes, and action buttons. Supports CRUD operations and
 * category-based filtering through the sidebar.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { KeyRound, Plus, Pencil, Trash2, Eye, EyeOff, Copy, Check, Search, X, Mail } from 'lucide-react';
import Button from '../components/ui/Button';
import AccountModal from '../components/accounts/AccountModal';
import AssignEmailModal from '../components/profiles/AssignEmailModal';
import ContextMenu from '../components/ui/ContextMenu';
import type { ContextMenuItem } from '../components/ui/ContextMenu';
import { useAccountStore } from '../stores/useAccountStore';
import type { Account, AccountCreate, Email } from '../../shared/types';

interface AccountsPageProps {
  categoryId: string;
}

const AccountsPage: React.FC<AccountsPageProps> = ({ categoryId }) => {
  const {
    accounts,
    selectedIds,
    loading,
    searchQuery,
    loadAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
    toggleSelection,
    selectAll,
    clearSelection,
    setSearchQuery,
    filteredAccounts,
  } = useAccountStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    account: Account;
  } | null>(null);

  // Assign Email modal state
  const [assignEmailOpen, setAssignEmailOpen] = useState(false);
  const [assignEmailTarget, setAssignEmailTarget] = useState<Account | null>(null);

  // Track which passwords are revealed per-row
  const [revealedPasswords, setRevealedPasswords] = useState<Set<string>>(new Set());
  // Track which passwords were recently copied
  const [copiedPasswords, setCopiedPasswords] = useState<Set<string>>(new Set());

  // Load accounts when category changes
  useEffect(() => {
    loadAccounts(categoryId);
  }, [categoryId, loadAccounts]);

  // Reset revealed passwords on category change
  useEffect(() => {
    setRevealedPasswords(new Set());
  }, [categoryId]);

  const handleCreate = useCallback(() => {
    setEditingAccount(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((account: Account) => {
    setEditingAccount(account);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (data: AccountCreate) => {
      if (editingAccount) {
        await updateAccount({ id: editingAccount.id, ...data });
      } else {
        await createAccount(data);
      }
      // Reload to reflect category changes
      await loadAccounts(categoryId);
    },
    [editingAccount, createAccount, updateAccount, loadAccounts, categoryId]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteAccount(id);
    },
    [deleteAccount]
  );

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditingAccount(null);
  }, []);

  const togglePasswordReveal = (id: string) => {
    setRevealedPasswords((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyPassword = async (id: string, password: string) => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopiedPasswords((prev) => new Set([...prev, id]));
      setTimeout(() => {
        setCopiedPasswords((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, 1500);
    } catch {
      // Clipboard not available
    }
  };

  const handleCopyEmail = async (email: string) => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Clipboard not available
    }
  };

  // ─── Context Menu ──────────────────────────────────────────────────────

  const handleContextMenu = useCallback((e: React.MouseEvent, account: Account) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, account });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const getContextMenuItems = useCallback(
    (account: Account): ContextMenuItem[] => [
      {
        label: 'Edit',
        icon: <Pencil size={14} />,
        onClick: () => handleEdit(account),
      },
      {
        label: 'Assign Email',
        icon: <Mail size={14} />,
        onClick: () => {
          setAssignEmailTarget(account);
          setAssignEmailOpen(true);
        },
      },
      {
        label: 'Delete',
        icon: <Trash2 size={14} />,
        onClick: () => handleDelete(account.id),
        danger: true,
        divider: true,
      },
    ],
    [handleEdit, handleDelete]
  );

  const handleEmailSelected = useCallback(
    async (email: Email) => {
      if (!assignEmailTarget) return;
      await updateAccount({
        id: assignEmailTarget.id,
        email: email.email,
      });
      await loadAccounts(categoryId);
    },
    [assignEmailTarget, updateAccount, loadAccounts, categoryId]
  );

  const displayed = filteredAccounts();
  const allSelected = displayed.length > 0 && selectedIds.size === displayed.length;

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && accounts.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <KeyRound size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Accounts</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Store your site credentials securely. Add accounts with emails, usernames, and passwords — all encrypted at rest.
          </p>
          <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
            Add Account
          </Button>
        </div>

        <AccountModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          onSave={handleSave}
          editAccount={editingAccount}
          categoryId={categoryId}
        />
      </>
    );
  }

  // ─── Account Table ──────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-white">
            Accounts
            <span className="text-text-secondary font-normal ml-2 text-base">
              ({displayed.length}{displayed.length !== accounts.length ? ` / ${accounts.length}` : ''})
            </span>
          </h2>

          {/* Inline search */}
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search accounts..."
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

        <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={handleCreate}>
          Add Account
        </Button>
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
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Site</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Email</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Username</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Password</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Notes</th>
              <th className="w-24 px-3 py-3 text-sm font-medium text-text-secondary">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayed.map((account) => {
              const isSelected = selectedIds.has(account.id);
              const isRevealed = revealedPasswords.has(account.id);
              const isCopied = copiedPasswords.has(account.id);

              return (
                <tr
                  key={account.id}
                  onClick={() => toggleSelection(account.id)}
                  onDoubleClick={() => handleEdit(account)}
                  onContextMenu={(e) => handleContextMenu(e, account)}
                  className={`
                    border-b border-border-default cursor-pointer transition-colors duration-100
                    ${isSelected ? 'bg-accent-teal/15 hover:bg-accent-teal/20' : 'hover:bg-navy-700/50'}
                  `}
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(account.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="accent-accent-teal w-4 h-4 cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-white font-medium truncate max-w-[160px]">
                    <div className="flex flex-col">
                      <span className="truncate">{account.siteName || '—'}</span>
                      {account.siteUrl && (
                        <span className="text-xs text-text-muted truncate">{account.siteUrl}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[180px]">
                    <span
                      className="cursor-pointer hover:text-accent-teal transition-colors"
                      onClick={(e) => { e.stopPropagation(); handleCopyEmail(account.email); }}
                      title="Click to copy email"
                    >
                      {account.email || '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[140px]">
                    {account.username || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[15px] text-text-secondary font-mono min-w-[70px]">
                        {account.password
                          ? isRevealed
                            ? account.password
                            : '••••••••'
                          : '—'}
                      </span>
                      {account.password && (
                        <>
                          <button
                            onClick={() => togglePasswordReveal(account.id)}
                            className="p-1 text-text-secondary hover:text-white rounded cursor-pointer"
                            title={isRevealed ? 'Hide' : 'Show'}
                          >
                            {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                          <button
                            onClick={() => handleCopyPassword(account.id, account.password)}
                            className={`p-1 rounded cursor-pointer transition-colors ${
                              isCopied
                                ? 'text-accent-green'
                                : 'text-text-secondary hover:text-white'
                            }`}
                            title="Copy password"
                          >
                            {isCopied ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-muted truncate max-w-[160px]">
                    {account.notes || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEdit(account); }}
                        className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(account.id); }}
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

      <AccountModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSave={handleSave}
        editAccount={editingAccount}
        categoryId={categoryId}
      />

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.account)}
          onClose={closeContextMenu}
        />
      )}

      <AssignEmailModal
        isOpen={assignEmailOpen}
        onClose={() => {
          setAssignEmailOpen(false);
          setAssignEmailTarget(null);
        }}
        onSelect={handleEmailSelected}
        targetName={assignEmailTarget?.siteName || assignEmailTarget?.email}
        targetType="Account"
      />
    </div>
  );
};

export default AccountsPage;
