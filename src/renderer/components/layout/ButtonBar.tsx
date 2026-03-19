import React, { useState, useRef, useEffect } from 'react';
import {
  ClipboardList,
  Pencil,
  Search,
  ChevronDown,
  Plus,
  Trash2,
  Copy,
  Download,
  Upload,
  ArrowUpDown,
  Filter,
  Wand2,
} from 'lucide-react';
import type { NavSection } from '../../../shared/types';
import type { SortField, SortDirection, FilterField } from '../../stores/useProfileStore';
import Button from '../ui/Button';

/**
 * Button bar row that sits below the top navigation bar.
 *
 * Layout:
 * Left:  [File ▾] [Edit ▾] "Selected Items: N"
 * Right: [Filter By ▾] [Sort By ▾] [Search input]
 */

interface ButtonBarProps {
  activeSection: NavSection;
  selectedCount: number;
  onCreateProfile?: () => void;
  onDeleteSelected?: () => void;
  onDuplicateSelected?: () => void;
  onImport?: () => void;
  onExport?: () => void;
  onGenerate?: () => void;
  onSearch?: (query: string) => void;
  onSortChange?: (field: SortField, direction: SortDirection) => void;
  onFilterChange?: (field: FilterField, value: string) => void;
  /** Available filter values for dynamic filters */
  filterOptions?: {
    groups: string[];
    countries: string[];
    cardTypes: string[];
  };
}

/** Sort field display labels */
const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'createdAt', label: 'Date Created' },
  { value: 'updatedAt', label: 'Date Updated' },
  { value: 'profileName', label: 'Profile Name' },
  { value: 'profileGroup', label: 'Group' },
  { value: 'shippingFirstName', label: 'First Name' },
  { value: 'shippingEmail', label: 'Email' },
];

const ButtonBar: React.FC<ButtonBarProps> = ({
  activeSection,
  selectedCount,
  onCreateProfile,
  onDeleteSelected,
  onDuplicateSelected,
  onImport,
  onExport,
  onGenerate,
  onSearch,
  onSortChange,
  onFilterChange,
  filterOptions,
}) => {
  // Dropdown state
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [editMenuOpen, setEditMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const editMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  // Current sort/filter state (local tracking for display)
  const [currentSort, setCurrentSort] = useState<SortField>('createdAt');
  const [currentDir, setCurrentDir] = useState<SortDirection>('desc');
  const [currentFilter, setCurrentFilter] = useState<FilterField>('all');
  const [currentFilterValue, setCurrentFilterValue] = useState('');

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(e.target as Node)) {
        setFileMenuOpen(false);
      }
      if (editMenuRef.current && !editMenuRef.current.contains(e.target as Node)) {
        setEditMenuOpen(false);
      }
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Only show the button bar for sections that have data tables
  const showBar =
    activeSection === 'profiles' ||
    activeSection === 'accounts' ||
    activeSection === 'proxies';

  if (!showBar) {
    return null;
  }

  const sectionLabel =
    activeSection === 'profiles'
      ? 'Profile'
      : activeSection === 'proxies'
        ? 'Proxy'
        : 'Item';

  const closeAllMenus = () => {
    setFileMenuOpen(false);
    setEditMenuOpen(false);
    setSortMenuOpen(false);
    setFilterMenuOpen(false);
  };

  /** Handle sort selection */
  const handleSort = (field: SortField) => {
    let dir: SortDirection = 'asc';
    if (field === currentSort) {
      dir = currentDir === 'asc' ? 'desc' : 'asc';
    } else if (field === 'createdAt' || field === 'updatedAt') {
      dir = 'desc';
    }
    setCurrentSort(field);
    setCurrentDir(dir);
    onSortChange?.(field, dir);
    setSortMenuOpen(false);
  };

  /** Handle filter selection */
  const handleFilter = (field: FilterField, value: string) => {
    setCurrentFilter(field);
    setCurrentFilterValue(value);
    onFilterChange?.(field, value);
    setFilterMenuOpen(false);
  };

  /** Get current sort label */
  const sortLabel = SORT_OPTIONS.find((s) => s.value === currentSort)?.label || 'Sort By';
  const sortDirIcon = currentDir === 'asc' ? '↑' : '↓';

  return (
    <div className="flex items-center justify-between bg-navy-800 border-b border-border-default px-4 py-2.5 no-select gap-3">
      {/* Left side: File, Edit, Selected Items */}
      <div className="flex items-center gap-2">
        {/* File dropdown */}
        <div ref={fileMenuRef} className="relative">
          <Button
            variant="ghost"
            size="md"
            icon={<ClipboardList size={18} />}
            onClick={() => {
              closeAllMenus();
              setFileMenuOpen(!fileMenuOpen);
            }}
          >
            File
            <ChevronDown size={14} className="ml-0.5" />
          </Button>

          {fileMenuOpen && (
            <div className="absolute top-full left-0 mt-1 z-50 bg-navy-700 border border-border-default rounded shadow-xl py-1 min-w-[180px]">
              <button
                className="w-full text-left px-4 py-2.5 text-[15px] text-text-secondary hover:bg-navy-600 hover:text-white flex items-center gap-2.5 cursor-pointer"
                onClick={() => {
                  onCreateProfile?.();
                  setFileMenuOpen(false);
                }}
              >
                <Plus size={15} />
                Create {sectionLabel}
              </button>
              <button
                className="w-full text-left px-4 py-2.5 text-[15px] text-text-secondary hover:bg-navy-600 hover:text-white flex items-center gap-2.5 cursor-pointer"
                onClick={() => {
                  onImport?.();
                  setFileMenuOpen(false);
                }}
              >
                <Upload size={15} />
                Import
              </button>
              <button
                className="w-full text-left px-4 py-2.5 text-[15px] text-text-secondary hover:bg-navy-600 hover:text-white flex items-center gap-2.5 cursor-pointer"
                onClick={() => {
                  onExport?.();
                  setFileMenuOpen(false);
                }}
              >
                <Download size={15} />
                Export
              </button>
              {activeSection === 'profiles' && (
                <>
                  <div className="border-t border-border-default my-1" />
                  <button
                    className="w-full text-left px-4 py-2.5 text-[15px] text-text-secondary hover:bg-navy-600 hover:text-white flex items-center gap-2.5 cursor-pointer"
                    onClick={() => {
                      onGenerate?.();
                      setFileMenuOpen(false);
                    }}
                  >
                    <Wand2 size={15} />
                    Generate from Template
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Edit dropdown */}
        <div ref={editMenuRef} className="relative">
          <Button
            variant="ghost"
            size="md"
            icon={<Pencil size={18} />}
            onClick={() => {
              closeAllMenus();
              setEditMenuOpen(!editMenuOpen);
            }}
          >
            Edit
            <ChevronDown size={14} className="ml-0.5" />
          </Button>

          {editMenuOpen && (
            <div className="absolute top-full left-0 mt-1 z-50 bg-navy-700 border border-border-default rounded shadow-xl py-1 min-w-[180px]">
              <button
                className={`w-full text-left px-4 py-2.5 text-[15px] flex items-center gap-2.5 cursor-pointer
                  ${selectedCount > 0 ? 'text-text-secondary hover:bg-navy-600 hover:text-white' : 'text-text-muted cursor-not-allowed'}`}
                onClick={() => {
                  if (selectedCount > 0) {
                    onDuplicateSelected?.();
                    setEditMenuOpen(false);
                  }
                }}
              >
                <Copy size={15} />
                Duplicate ({selectedCount})
              </button>
              <button
                className={`w-full text-left px-4 py-2.5 text-[15px] flex items-center gap-2.5 cursor-pointer
                  ${selectedCount > 0 ? 'text-accent-red hover:bg-navy-600' : 'text-text-muted cursor-not-allowed'}`}
                onClick={() => {
                  if (selectedCount > 0) {
                    onDeleteSelected?.();
                    setEditMenuOpen(false);
                  }
                }}
              >
                <Trash2 size={15} />
                Delete Selected ({selectedCount})
              </button>
            </div>
          )}
        </div>

        {/* Selected items counter */}
        <span className="text-base text-text-secondary ml-2">
          Selected Items: <span className="text-white font-medium">{selectedCount}</span>
        </span>
      </div>

      {/* Right side: Filter, Sort, Search */}
      <div className="flex items-center gap-2">
        {/* Filter By dropdown */}
        {activeSection === 'profiles' && (
          <div ref={filterMenuRef} className="relative">
            <button
              onClick={() => {
                closeAllMenus();
                setFilterMenuOpen(!filterMenuOpen);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-base bg-navy-900 border rounded transition-colors duration-150 cursor-pointer
                ${currentFilter !== 'all'
                  ? 'text-accent-teal border-accent-teal/50'
                  : 'text-text-secondary hover:text-white border-border-default'
                }`}
            >
              <Filter size={15} />
              {currentFilter === 'all' ? 'Filter By' : `Filtered`}
              <ChevronDown size={16} />
            </button>

            {filterMenuOpen && (
              <div className="absolute top-full right-0 mt-1 z-50 bg-navy-700 border border-border-default rounded shadow-xl py-1 min-w-[200px] max-h-[300px] overflow-y-auto">
                {/* Show All (clear filter) */}
                <button
                  className={`w-full text-left px-4 py-2 text-[14px] flex items-center gap-2 cursor-pointer
                    ${currentFilter === 'all' ? 'text-accent-teal bg-accent-teal/10' : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                  onClick={() => handleFilter('all', '')}
                >
                  Show All
                </button>

                <div className="border-t border-border-default my-1" />

                {/* Group filter */}
                {filterOptions && filterOptions.groups.length > 0 && (
                  <>
                    <div className="px-4 py-1.5 text-xs font-medium text-text-muted uppercase tracking-wider">Group</div>
                    {filterOptions.groups.map((g) => (
                      <button
                        key={`group-${g}`}
                        className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                          ${currentFilter === 'group' && currentFilterValue === g
                            ? 'text-accent-teal bg-accent-teal/10'
                            : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                        onClick={() => handleFilter('group', g)}
                      >
                        {g || '(No Group)'}
                      </button>
                    ))}
                  </>
                )}

                {/* Card Type filter */}
                {filterOptions && filterOptions.cardTypes.length > 0 && (
                  <>
                    <div className="border-t border-border-default my-1" />
                    <div className="px-4 py-1.5 text-xs font-medium text-text-muted uppercase tracking-wider">Card Type</div>
                    {filterOptions.cardTypes.map((ct) => (
                      <button
                        key={`card-${ct}`}
                        className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                          ${currentFilter === 'cardType' && currentFilterValue === ct
                            ? 'text-accent-teal bg-accent-teal/10'
                            : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                        onClick={() => handleFilter('cardType', ct)}
                      >
                        {ct.toUpperCase()}
                      </button>
                    ))}
                  </>
                )}

                {/* Country filter */}
                {filterOptions && filterOptions.countries.length > 0 && (
                  <>
                    <div className="border-t border-border-default my-1" />
                    <div className="px-4 py-1.5 text-xs font-medium text-text-muted uppercase tracking-wider">Country</div>
                    {filterOptions.countries.map((c) => (
                      <button
                        key={`country-${c}`}
                        className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                          ${currentFilter === 'country' && currentFilterValue === c
                            ? 'text-accent-teal bg-accent-teal/10'
                            : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                        onClick={() => handleFilter('country', c)}
                      >
                        {c || '(No Country)'}
                      </button>
                    ))}
                  </>
                )}

                {/* Boolean filters */}
                <div className="border-t border-border-default my-1" />
                <div className="px-4 py-1.5 text-xs font-medium text-text-muted uppercase tracking-wider">Flags</div>
                <button
                  className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                    ${currentFilter === 'sameAsShipping' && currentFilterValue === 'yes'
                      ? 'text-accent-teal bg-accent-teal/10'
                      : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                  onClick={() => handleFilter('sameAsShipping', 'yes')}
                >
                  Same as Shipping: Yes
                </button>
                <button
                  className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                    ${currentFilter === 'sameAsShipping' && currentFilterValue === 'no'
                      ? 'text-accent-teal bg-accent-teal/10'
                      : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                  onClick={() => handleFilter('sameAsShipping', 'no')}
                >
                  Same as Shipping: No
                </button>
                <button
                  className={`w-full text-left px-4 py-2 text-[14px] cursor-pointer
                    ${currentFilter === 'onlyCheckoutOnce' && currentFilterValue === 'yes'
                      ? 'text-accent-teal bg-accent-teal/10'
                      : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                  onClick={() => handleFilter('onlyCheckoutOnce', 'yes')}
                >
                  Checkout Once: Yes
                </button>
              </div>
            )}
          </div>
        )}

        {/* Sort By dropdown */}
        {activeSection === 'profiles' && (
          <div ref={sortMenuRef} className="relative">
            <button
              onClick={() => {
                closeAllMenus();
                setSortMenuOpen(!sortMenuOpen);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-base text-text-secondary hover:text-white bg-navy-900 border border-border-default rounded transition-colors duration-150 cursor-pointer"
            >
              <ArrowUpDown size={15} />
              {sortLabel} {sortDirIcon}
              <ChevronDown size={16} />
            </button>

            {sortMenuOpen && (
              <div className="absolute top-full right-0 mt-1 z-50 bg-navy-700 border border-border-default rounded shadow-xl py-1 min-w-[180px]">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`w-full text-left px-4 py-2.5 text-[14px] flex items-center justify-between cursor-pointer
                      ${currentSort === opt.value
                        ? 'text-accent-teal bg-accent-teal/10'
                        : 'text-text-secondary hover:bg-navy-600 hover:text-white'}`}
                    onClick={() => handleSort(opt.value)}
                  >
                    <span>{opt.label}</span>
                    {currentSort === opt.value && (
                      <span className="text-xs">{currentDir === 'asc' ? '↑ ASC' : '↓ DESC'}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search input */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search"
            onChange={(e) => onSearch?.(e.target.value)}
            className="pl-10 pr-3 py-2 text-base w-52 bg-navy-900 border border-border-default rounded
                       focus:border-accent-teal transition-colors duration-150"
          />
        </div>
      </div>
    </div>
  );
};

export default ButtonBar;
