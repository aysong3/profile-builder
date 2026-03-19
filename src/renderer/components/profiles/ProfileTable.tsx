import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Trash2, Pencil, ClipboardCopy, Check, CreditCard, Mail, Copy, Shuffle } from 'lucide-react';
import type { Profile, ClipboardConfig } from '../../../shared/types';
import { CARD_TYPE_LABELS } from '../../../shared/types';
import { formatProfileForClipboard } from '../../utils/clipboardFormat';
import ContextMenu from '../ui/ContextMenu';
import type { ContextMenuItem } from '../ui/ContextMenu';

/**
 * Profile table — displays a list of profiles with selectable rows.
 *
 * Features:
 * - Click row to select (toggle)
 * - Shift+click to select range
 * - Checkbox column for multi-select
 * - Columns: Name, Group, Billing Name, Email, City, State, Country, Card Type, Last 4
 * - Double-click row to edit
 * - Right-click for context menu — bulk-aware for Jig, Duplicate, Delete
 */

interface ProfileTableProps {
  profiles: Profile[];
  selectedIds: Set<string>;
  onToggleSelection: (id: string) => void;
  onSelectRange: (fromId: string, toId: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onEdit: (profile: Profile) => void;
  onDelete: (id: string) => void;
  onBulkDelete?: (ids: string[]) => void;
  onAssignCard?: (profile: Profile) => void;
  onAssignEmail?: (profile: Profile) => void;
  onJig?: (profiles: Profile[]) => void;
  onDuplicate?: (profiles: Profile[]) => void;
}

/** Get the last 4 digits of a card number (or '****' if encrypted/empty) */
function getLast4(cardNumber: string): string {
  if (!cardNumber || cardNumber.length < 4) return '••••';
  return '••••' + cardNumber.slice(-4);
}

const ProfileTable: React.FC<ProfileTableProps> = ({
  profiles,
  selectedIds,
  onToggleSelection,
  onSelectRange,
  onSelectAll,
  onClearSelection,
  onEdit,
  onDelete,
  onBulkDelete,
  onAssignCard,
  onAssignEmail,
  onJig,
  onDuplicate,
}) => {
  const lastClickedId = useRef<string | null>(null);
  const [activeConfig, setActiveConfig] = useState<ClipboardConfig | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    profile: Profile;
  } | null>(null);

  // Load the active clipboard config once
  useEffect(() => {
    window.electronAPI.clipboardGetAll().then((configs) => {
      const active = configs.find((c) => c.isActive);
      if (active) setActiveConfig(active);
    }).catch(() => {});
  }, []);

  const handleCopy = useCallback(async (e: React.MouseEvent, profile: Profile) => {
    e.stopPropagation();
    if (!activeConfig || activeConfig.rows.length === 0) {
      await navigator.clipboard.writeText(profile.profileName);
    } else {
      const text = formatProfileForClipboard(profile, activeConfig);
      await navigator.clipboard.writeText(text);
    }
    setCopiedId(profile.id);
    setTimeout(() => setCopiedId(null), 1500);
  }, [activeConfig]);

  const allSelected = profiles.length > 0 && selectedIds.size === profiles.length;

  const handleRowClick = (e: React.MouseEvent, profile: Profile) => {
    if (e.shiftKey && lastClickedId.current) {
      onSelectRange(lastClickedId.current, profile.id);
    } else {
      onToggleSelection(profile.id);
    }
    lastClickedId.current = profile.id;
  };

  const handleHeaderCheckbox = () => {
    if (allSelected) {
      onClearSelection();
    } else {
      onSelectAll();
    }
  };

  const handleContextMenu = useCallback((e: React.MouseEvent, profile: Profile) => {
    e.preventDefault();
    e.stopPropagation();
    // If the right-clicked profile isn't in the selection, select it alone
    if (!selectedIds.has(profile.id)) {
      onClearSelection();
      onToggleSelection(profile.id);
    }
    setContextMenu({ x: e.clientX, y: e.clientY, profile });
  }, [selectedIds, onClearSelection, onToggleSelection]);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  /** Get the set of profiles that should be acted on (selected or just the one) */
  const getTargetProfiles = useCallback((clickedProfile: Profile): Profile[] => {
    if (selectedIds.has(clickedProfile.id) && selectedIds.size > 1) {
      return profiles.filter((p) => selectedIds.has(p.id));
    }
    return [clickedProfile];
  }, [selectedIds, profiles]);

  // Build context menu items — bulk-aware
  const getContextMenuItems = useCallback((profile: Profile): ContextMenuItem[] => {
    const targets = getTargetProfiles(profile);
    const isBulk = targets.length > 1;
    const countLabel = isBulk ? ` (${targets.length})` : '';

    const items: ContextMenuItem[] = [];

    // Single-profile actions only shown when one profile targeted
    if (!isBulk) {
      items.push(
        {
          label: 'Edit Profile',
          icon: <Pencil size={14} />,
          onClick: () => onEdit(profile),
        },
        {
          label: 'Assign Card',
          icon: <CreditCard size={14} />,
          onClick: () => onAssignCard?.(profile),
        },
        {
          label: 'Assign Email',
          icon: <Mail size={14} />,
          onClick: () => onAssignEmail?.(profile),
        },
      );
    }

    // Bulk-capable actions
    items.push({
      label: `Jig${countLabel}`,
      icon: <Shuffle size={14} />,
      onClick: () => onJig?.(targets),
    });

    if (onDuplicate) {
      items.push({
        label: `Duplicate${countLabel}`,
        icon: <Copy size={14} />,
        onClick: () => onDuplicate(targets),
      });
    }

    if (!isBulk) {
      items.push({
        label: 'Copy to Clipboard',
        icon: <ClipboardCopy size={14} />,
        onClick: async () => {
          if (!activeConfig || activeConfig.rows.length === 0) {
            await navigator.clipboard.writeText(profile.profileName);
          } else {
            const text = formatProfileForClipboard(profile, activeConfig);
            await navigator.clipboard.writeText(text);
          }
          setCopiedId(profile.id);
          setTimeout(() => setCopiedId(null), 1500);
        },
      });
    }

    items.push({
      label: `Delete${countLabel}`,
      icon: <Trash2 size={14} />,
      onClick: () => {
        if (isBulk && onBulkDelete) {
          onBulkDelete(targets.map((p) => p.id));
        } else {
          onDelete(profile.id);
        }
      },
      danger: true,
      divider: true,
    });

    return items;
  }, [getTargetProfiles, onEdit, onAssignCard, onAssignEmail, onJig, onDuplicate, onDelete, onBulkDelete, activeConfig]);

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full text-left">
        <thead className="sticky top-0 z-10">
          <tr className="bg-navy-900 border-b border-border-default">
            <th className="w-10 px-3 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={handleHeaderCheckbox}
                className="accent-accent-teal w-4 h-4 cursor-pointer"
              />
            </th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Profile Name</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Group</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Name</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Email</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">City</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">State</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Card</th>
            <th className="px-3 py-3 text-sm font-medium text-text-secondary">Last 4</th>
            <th className="w-28 px-3 py-3 text-sm font-medium text-text-secondary">Actions</th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((profile) => {
            const isSelected = selectedIds.has(profile.id);
            return (
              <tr
                key={profile.id}
                onClick={(e) => handleRowClick(e, profile)}
                onDoubleClick={() => onEdit(profile)}
                onContextMenu={(e) => handleContextMenu(e, profile)}
                className={`
                  border-b border-border-default cursor-pointer transition-colors duration-100
                  ${
                    isSelected
                      ? 'bg-accent-teal/15 hover:bg-accent-teal/20'
                      : 'hover:bg-navy-700/50'
                  }
                `}
              >
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelection(profile.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="accent-accent-teal w-4 h-4 cursor-pointer"
                  />
                </td>
                <td className="px-3 py-2.5 text-[15px] text-white font-medium truncate max-w-[180px]">
                  {profile.profileName || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[120px]">
                  {profile.profileGroup || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[160px]">
                  {profile.shippingFirstName} {profile.shippingLastName}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[180px]">
                  {profile.shippingEmail || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[120px]">
                  {profile.shippingCity || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[80px]">
                  {profile.shippingState || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary">
                  {CARD_TYPE_LABELS[profile.cardType] || '—'}
                </td>
                <td className="px-3 py-2.5 text-[15px] text-text-secondary font-mono">
                  {getLast4(profile.cardNumber)}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleCopy(e, profile)}
                      className={`p-1.5 rounded hover:bg-navy-600 cursor-pointer ${
                        copiedId === profile.id
                          ? 'text-accent-green'
                          : 'text-text-secondary hover:text-accent-teal'
                      }`}
                      title={copiedId === profile.id ? 'Copied!' : 'Copy to Clipboard'}
                    >
                      {copiedId === profile.id ? <Check size={14} /> : <ClipboardCopy size={14} />}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(profile);
                      }}
                      className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(profile.id);
                      }}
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

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={getContextMenuItems(contextMenu.profile)}
          onClose={closeContextMenu}
        />
      )}
    </div>
  );
};

export default ProfileTable;
