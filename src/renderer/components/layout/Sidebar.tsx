import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookUser,
  BookOpen,
  CreditCard,
  FileSpreadsheet,
  KeyRound,
  Mail,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import type { NavSection, ProfileSubView, AccountSubView, EmailSubView, CategoryType } from '../../../shared/types';
import { useCategoryStore } from '../../stores/useCategoryStore';
import Button from '../ui/Button';

/**
 * Left sidebar with two distinct areas:
 *
 * 1. TOP: Section-specific sub-view icons (vertical strip)
 * 2. BELOW: Category list from the database
 *    - "All" always appears first (built-in, cannot be renamed/deleted)
 *    - User-created categories below
 *    - Active category has teal background highlight
 *    - Right-click for rename/delete context menu
 *    - "Create Category" button at the very bottom with inline input
 */

interface SidebarProps {
  activeSection: NavSection;
  activeSubView: ProfileSubView | AccountSubView | EmailSubView | null;
  onSubViewChange: (subView: ProfileSubView | AccountSubView | EmailSubView) => void;
  activeCategory: string;
  onCategoryChange: (categoryId: string) => void;
}

/** Sub-view icon configuration for the Profiles section */
const PROFILE_SUB_VIEWS: {
  id: ProfileSubView;
  icon: React.ReactNode;
  tooltip: string;
}[] = [
  { id: 'profiles', icon: <BookUser size={26} />, tooltip: 'Profiles' },
  { id: 'cards', icon: <CreditCard size={26} />, tooltip: 'Cards' },
  { id: 'expressionTemplates', icon: <BookOpen size={26} />, tooltip: 'Expression Templates' },
  { id: 'spreadsheets', icon: <FileSpreadsheet size={26} />, tooltip: 'Clipboard Configs' },
];

/** Sub-view icon configuration for the Accounts section */
const ACCOUNT_SUB_VIEWS: {
  id: AccountSubView;
  icon: React.ReactNode;
  tooltip: string;
}[] = [
  { id: 'accounts', icon: <KeyRound size={26} />, tooltip: 'Accounts' },
];

/** Sub-view icon configuration for the Emails section */
const EMAILS_SUB_VIEWS: {
  id: EmailSubView;
  icon: React.ReactNode;
  tooltip: string;
}[] = [
  { id: 'emails', icon: <Mail size={26} />, tooltip: 'Emails' },
];

/** Map the current context (section + sub-view) to its category type */
function getCategoryType(section: NavSection, subView: ProfileSubView | AccountSubView | EmailSubView | null): CategoryType | null {
  switch (section) {
    case 'profiles':
      if (subView === 'cards') return 'card';
      if (subView === 'expressionTemplates' || subView === 'spreadsheets') return null;
      return 'profile';
    case 'accounts': return 'account';
    case 'emails': return 'email';
    case 'proxies': return 'proxy';
    default: return null;
  }
}

/** Get the "All" category ID for a given type */
function getAllCategoryId(type: CategoryType): string {
  return `all-${type}`;
}

const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  activeSubView,
  onSubViewChange,
  activeCategory,
  onCategoryChange,
}) => {
  const [hoveredIcon, setHoveredIcon] = useState<string | null>(null);

  // ─── Category Store ──────────────────────────────────────────────────
  const { loadCategories, createCategory, renameCategory, deleteCategory, getCategories, loadedTypes } =
    useCategoryStore();

  const categoryType = getCategoryType(activeSection, activeSubView);
  const categories = categoryType ? getCategories(categoryType) : [];

  // Load categories when section changes
  useEffect(() => {
    if (categoryType && !loadedTypes.has(categoryType)) {
      loadCategories(categoryType);
    }
  }, [categoryType, loadedTypes, loadCategories]);

  // Auto-select "All" when categories load and nothing is selected
  useEffect(() => {
    if (categoryType && categories.length > 0 && !activeCategory) {
      onCategoryChange(getAllCategoryId(categoryType));
    }
  }, [categoryType, categories, activeCategory, onCategoryChange]);

  // ─── Create Category (inline input) ──────────────────────────────────
  const [isCreating, setIsCreating] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const createInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreating && createInputRef.current) {
      createInputRef.current.focus();
    }
  }, [isCreating]);

  const handleCreateSubmit = useCallback(async () => {
    const name = newCategoryName.trim();
    if (!name || !categoryType) {
      setIsCreating(false);
      setNewCategoryName('');
      return;
    }
    try {
      const created = await createCategory({ type: categoryType, name });
      onCategoryChange(created.id);
      setIsCreating(false);
      setNewCategoryName('');
    } catch {
      // Error is set in store
    }
  }, [newCategoryName, categoryType, createCategory, onCategoryChange]);

  // ─── Rename Category (inline input) ──────────────────────────────────
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const handleRenameSubmit = useCallback(async () => {
    const name = renameValue.trim();
    if (!name || !renamingId || !categoryType) {
      setRenamingId(null);
      setRenameValue('');
      return;
    }
    try {
      await renameCategory(renamingId, name, categoryType);
    } catch {
      // Error is set in store
    }
    setRenamingId(null);
    setRenameValue('');
  }, [renameValue, renamingId, categoryType, renameCategory]);

  // ─── Context Menu ────────────────────────────────────────────────────
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    categoryId: string;
    categoryName: string;
  } | null>(null);

  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [contextMenu]);

  const handleContextMenu = (e: React.MouseEvent, categoryId: string, categoryName: string) => {
    // Don't show context menu for "All" categories
    if (categoryId.startsWith('all-')) return;
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, categoryId, categoryName });
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!categoryType) return;
    setContextMenu(null);

    // Move items to "All" by default (safer option)
    try {
      await deleteCategory(categoryId, true, categoryType);
      // If we were viewing the deleted category, switch to "All"
      if (activeCategory === categoryId) {
        onCategoryChange(getAllCategoryId(categoryType));
      }
    } catch {
      // Error is set in store
    }
  };

  // ─── Render Helpers ──────────────────────────────────────────────────

  const getSubViewIcons = () => {
    switch (activeSection) {
      case 'profiles': return PROFILE_SUB_VIEWS;
      case 'accounts': return ACCOUNT_SUB_VIEWS;
      case 'emails': return EMAILS_SUB_VIEWS;
      default: return [];
    }
  };

  const subViewIcons = getSubViewIcons();

  // Show sidebar for sections that have sub-views or categories
  const hasSidebar =
    activeSection === 'profiles' ||
    activeSection === 'accounts' ||
    activeSection === 'emails' ||
    activeSection === 'proxies';

  if (!hasSidebar) {
    return null;
  }

  return (
    <aside className="flex flex-col bg-navy-900 border-r border-border-default w-56 min-w-[224px] no-select">
      {/* Sub-view icon strip */}
      {subViewIcons.length > 0 && (
        <div className="flex items-center gap-1 px-3 py-2 border-b border-border-default">
          {subViewIcons.map((sv) => {
            const isActive = activeSubView === sv.id;
            return (
              <div key={sv.id} className="relative">
                <button
                  onClick={() => onSubViewChange(sv.id)}
                  onMouseEnter={() => setHoveredIcon(sv.id)}
                  onMouseLeave={() => setHoveredIcon(null)}
                  className={`
                    p-2 rounded transition-colors duration-150 cursor-pointer
                    ${
                      isActive
                        ? 'text-accent-teal bg-accent-teal/10'
                        : 'text-text-secondary hover:text-accent-teal hover:bg-navy-700'
                    }
                  `}
                  aria-label={sv.tooltip}
                >
                  {sv.icon}
                </button>
                {hoveredIcon === sv.id && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 px-3 py-1.5 text-base text-white bg-navy-600 rounded shadow-lg whitespace-nowrap pointer-events-none">
                    {sv.tooltip}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Category list — only shown when the current context has categories */}
      {categoryType ? (
        <>
          <div className="flex-1 overflow-y-auto py-2">
            {categories.map((category) => {
              const isActive = activeCategory === category.id;
              const isAll = category.id.startsWith('all-');
              const isRenaming = renamingId === category.id;

              if (isRenaming) {
                return (
                  <div key={category.id} className="flex items-center gap-1 px-2 py-1">
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSubmit();
                        if (e.key === 'Escape') {
                          setRenamingId(null);
                          setRenameValue('');
                        }
                      }}
                      onBlur={handleRenameSubmit}
                      className="flex-1 bg-navy-700 border border-accent-teal text-white text-[17px] px-2 py-1.5 rounded outline-none"
                    />
                  </div>
                );
              }

              return (
                <button
                  key={category.id}
                  onClick={() => onCategoryChange(category.id)}
                  onContextMenu={(e) => handleContextMenu(e, category.id, category.name)}
                  onDoubleClick={() => {
                    if (!isAll) {
                      setRenamingId(category.id);
                      setRenameValue(category.name);
                    }
                  }}
                  className={`
                    w-full text-left px-4 py-3 text-[17px] transition-colors duration-150 cursor-pointer
                    flex items-center justify-between group
                    ${
                      isActive
                        ? 'bg-accent-teal/20 text-white'
                        : 'text-text-secondary hover:bg-navy-700 hover:text-white'
                    }
                  `}
                >
                  <span className="truncate">{category.name}</span>
                </button>
              );
            })}

            {/* Inline create input */}
            {isCreating && (
              <div className="flex items-center gap-1 px-2 py-1">
                <input
                  ref={createInputRef}
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateSubmit();
                    if (e.key === 'Escape') {
                      setIsCreating(false);
                      setNewCategoryName('');
                    }
                  }}
                  onBlur={handleCreateSubmit}
                  placeholder="Category name..."
                  className="flex-1 bg-navy-700 border border-accent-teal text-white text-[17px] px-2 py-1.5 rounded outline-none placeholder:text-text-secondary/50"
                />
              </div>
            )}
          </div>

          {/* Create Category button — pinned at bottom */}
          <div className="p-3 border-t border-border-default">
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} />}
              className="w-full justify-center"
              onClick={() => {
                setIsCreating(true);
                setNewCategoryName('');
              }}
            >
              Create Category
            </Button>
          </div>
        </>
      ) : (
        <div className="flex-1" />
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed z-[100] bg-navy-700 border border-border-default rounded shadow-xl py-1 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            className="w-full text-left px-4 py-2.5 text-[15px] text-text-secondary hover:bg-navy-600 hover:text-white flex items-center gap-2.5 cursor-pointer"
            onClick={() => {
              setRenamingId(contextMenu.categoryId);
              setRenameValue(contextMenu.categoryName);
              setContextMenu(null);
            }}
          >
            <Pencil size={15} />
            Rename
          </button>
          <button
            className="w-full text-left px-4 py-2.5 text-[15px] text-accent-red hover:bg-navy-600 flex items-center gap-2.5 cursor-pointer"
            onClick={() => handleDeleteCategory(contextMenu.categoryId)}
          >
            <Trash2 size={15} />
            Delete
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
