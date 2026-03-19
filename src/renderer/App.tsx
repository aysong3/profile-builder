import React, { useState, useCallback, useMemo } from 'react';
import type { NavSection, ProfileSubView, AccountSubView, EmailSubView, ProfileExportFormat } from '../shared/types';
import { useAuth } from './hooks/useAuth';
import { useProfileStore } from './stores/useProfileStore';
import type { SortField, SortDirection, FilterField } from './stores/useProfileStore';

// Layout components
import TopNavBar from './components/layout/TopNavBar';
import StatusBar from './components/layout/StatusBar';
import Sidebar from './components/layout/Sidebar';
import ButtonBar from './components/layout/ButtonBar';
import MainContent from './components/layout/MainContent';

// Auth screens
import MasterPasswordSetup from './pages/MasterPasswordSetup';
import UnlockScreen from './pages/UnlockScreen';

// Page components
import ProfilesPage from './pages/ProfilesPage';
import CardsPage from './pages/CardsPage';
import ExpressionTemplatesPage from './pages/ExpressionTemplatesPage';
import AccountsPage from './pages/AccountsPage';
import EmailsPage from './pages/EmailsPage';
import BrowsersPage from './pages/BrowsersPage';
import ProxiesPage from './pages/ProxiesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import ClipboardConfigPage from './pages/ClipboardConfigPage';
import GenerateProfilesModal from './components/profiles/GenerateProfilesModal';
import ExportFormatModal from './components/profiles/ExportFormatModal';

/**
 * Root application component.
 *
 * Auth flow:
 * 1. On startup: Show loading → check if master password exists
 * 2. First launch (no password): Show MasterPasswordSetup screen
 * 3. Returning user (password exists): Show UnlockScreen
 * 4. After unlock/create: Show the main application
 * 5. On auto-lock or manual lock: Return to UnlockScreen
 *
 * Layout structure (when unlocked):
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  [Profiles] [Accounts] [Browsers] [Proxies] [Analytics] [Settings]  │ Time / Status │
 * ├────────┬─────────────────────────────────────────────────────────┤
 * │        │  [File] [Edit] Selected Items: N   [Filter] [Sort] [Search] [Tools] [Options] │
 * │ Icons  ├─────────────────────────────────────────────────────────┤
 * │        │                                                         │
 * │  All   │                    Main Content Area                    │
 * │  Cat1  │                 (Table / Empty State)                   │
 * │  Cat2  │                                                         │
 * │        │                                                         │
 * │ [Create│                                                         │
 * │  Category]                                                       │
 * └────────┴─────────────────────────────────────────────────────────┘
 */

const App: React.FC = () => {
  // Auth state from the useAuth hook
  const { authState, onPasswordCreated, onUnlocked } = useAuth();

  // Active top-level navigation section
  const [activeSection, setActiveSection] = useState<NavSection>('profiles');

  // Active sub-view within sections that have them (Profiles, Accounts, Emails)
  const [activeSubView, setActiveSubView] = useState<
    ProfileSubView | AccountSubView | EmailSubView
  >('profiles');

  // Track active category independently per context (profile, card, account, proxy)
  // Each context remembers its own selected category.
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({
    profile: 'all-profile',
    card: 'all-card',
    account: 'all-account',
    email: 'all-email',
    proxy: 'all-proxy',
  });

  /** Resolve the current category type key from section + sub-view */
  function getCategoryKey(section: NavSection, subView: ProfileSubView | AccountSubView | EmailSubView): string {
    if (section === 'profiles') {
      if (subView === 'cards') return 'card';
      return 'profile';
    }
    if (section === 'accounts') return 'account';
    if (section === 'emails') return 'email';
    if (section === 'proxies') return 'proxy';
    return 'profile';
  }

  const activeCategoryKey = getCategoryKey(activeSection, activeSubView);
  const activeCategory = categoryMap[activeCategoryKey] || `all-${activeCategoryKey}`;

  const setActiveCategory = useCallback((categoryId: string) => {
    setCategoryMap((prev) => ({ ...prev, [activeCategoryKey]: categoryId }));
  }, [activeCategoryKey]);

  // Selected items count from the profile store (for the button bar)
  const selectedIds = useProfileStore((s) => s.selectedIds);
  const bulkDeleteProfiles = useProfileStore((s) => s.bulkDeleteProfiles);
  const duplicateSelected = useProfileStore((s) => s.duplicateSelected);
  const setSearchQuery = useProfileStore((s) => s.setSearchQuery);
  const setSortField = useProfileStore((s) => s.setSortField);
  const setSortDirection = useProfileStore((s) => s.setSortDirection);
  const setFilter = useProfileStore((s) => s.setFilter);
  const selectedCount = selectedIds.size;

  // Profile create modal — controlled from ButtonBar's File menu
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Profile generation modal — controlled from ButtonBar's File menu
  const [generateModalOpen, setGenerateModalOpen] = useState(false);

  const handleDeleteSelected = useCallback(async () => {
    if (selectedIds.size > 0) {
      await bulkDeleteProfiles([...selectedIds]);
    }
  }, [selectedIds, bulkDeleteProfiles]);

  const handleDuplicateSelected = useCallback(async () => {
    await duplicateSelected();
  }, [duplicateSelected]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, [setSearchQuery]);

  const handleSortChange = useCallback((field: SortField, direction: SortDirection) => {
    setSortField(field);
    setSortDirection(direction);
  }, [setSortField, setSortDirection]);

  const handleFilterChange = useCallback((field: FilterField, value: string) => {
    setFilter(field, value);
  }, [setFilter]);

  const profiles = useProfileStore((s) => s.profiles);

  // Compute dynamic filter options from current profiles
  const filterOptions = useMemo(() => {
    const groups = [...new Set(profiles.map((p) => p.profileGroup).filter(Boolean))].sort();
    const countries = [...new Set(profiles.map((p) => p.shippingCountry).filter(Boolean))].sort();
    const cardTypes = [...new Set(profiles.map((p) => p.cardType).filter(Boolean))].sort();
    return { groups, countries, cardTypes };
  }, [profiles]);
  const createProfile = useProfileStore((s) => s.createProfile);

  const [exportModalOpen, setExportModalOpen] = useState(false);

  const handleExport = useCallback(() => {
    if (profiles.length === 0) return;
    setExportModalOpen(true);
  }, [profiles]);

  const handleExportWithFormat = useCallback(async (format: ProfileExportFormat) => {
    console.log('[EXPORT] handleExportWithFormat called with format:', format);
    if (profiles.length === 0) return;
    setExportModalOpen(false);
    console.log('[EXPORT] calling electronAPI.exportProfiles with format:', format);
    await window.electronAPI.exportProfiles(profiles, format);
  }, [profiles]);

  const handleImport = useCallback(async () => {
    const result = await window.electronAPI.importProfiles();
    if (result.success && result.profiles) {
      for (const profile of result.profiles) {
        await createProfile(profile);
      }
    }
  }, [createProfile]);

  /**
   * Handle top-level section change.
   * Reset sub-view to the default for that section.
   */
  const handleSectionChange = (section: NavSection) => {
    setActiveSection(section);

    // Set default sub-view for the new section
    switch (section) {
      case 'profiles':
        setActiveSubView('profiles');
        break;
      case 'accounts':
        setActiveSubView('accounts');
        break;
      case 'emails':
        setActiveSubView('emails');
        break;
      default:
        break;
    }
    // activeCategory is derived from categoryMap automatically
  };

  /** Render the correct page component for the active section */
  const renderPage = (): React.ReactNode => {
    switch (activeSection) {
      case 'profiles':
        if (activeSubView === 'cards') {
          return <CardsPage categoryId={activeCategory} />;
        }
        if (activeSubView === 'expressionTemplates') {
          return <ExpressionTemplatesPage />;
        }
        if (activeSubView === 'spreadsheets') {
          return <ClipboardConfigPage />;
        }
        return (
          <ProfilesPage
            categoryId={activeCategory}
            externalModalOpen={profileModalOpen}
            onExternalModalClose={() => setProfileModalOpen(false)}
          />
        );
      case 'accounts':
        return <AccountsPage categoryId={activeCategory} />;
      case 'emails':
        return <EmailsPage categoryId={activeCategory} />;
      case 'browsers':
        return <BrowsersPage />;
      case 'proxies':
        return <ProxiesPage categoryId={activeCategory} />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return (
          <ProfilesPage
            categoryId={activeCategory}
            externalModalOpen={profileModalOpen}
            onExternalModalClose={() => setProfileModalOpen(false)}
          />
        );
    }
  };

  // ─── Auth Screens ─────────────────────────────────────────────────────

  /** Loading state — checking if master password exists */
  if (authState === 'loading') {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-navy-800">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-accent-teal/30 border-t-accent-teal rounded-full animate-spin mb-4" />
          <p className="text-lg text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  /** First launch — create master password */
  if (authState === 'firstLaunch') {
    return <MasterPasswordSetup onPasswordCreated={onPasswordCreated} />;
  }

  /** Locked — enter password to unlock */
  if (authState === 'locked') {
    return <UnlockScreen onUnlocked={onUnlocked} />;
  }

  // ─── Main Application (unlocked) ─────────────────────────────────────

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-navy-800">
      {/* ─── Top Row: Navigation + Status ─── */}
      <div className="relative flex-shrink-0">
        <TopNavBar
          activeSection={activeSection}
          onSectionChange={handleSectionChange}
        />
        {/* Status bar positioned in the top-right corner, overlaying the nav bar */}
        <div className="absolute top-1.5 right-4">
          <StatusBar />
        </div>
      </div>

      {/* ─── Button Bar Row ─── */}
      <div className="flex-shrink-0">
        <ButtonBar
          activeSection={activeSection}
          selectedCount={selectedCount}
          onCreateProfile={() => setProfileModalOpen(true)}
          onDeleteSelected={handleDeleteSelected}
          onDuplicateSelected={handleDuplicateSelected}
          onImport={handleImport}
          onExport={handleExport}
          onGenerate={() => setGenerateModalOpen(true)}
          onSearch={handleSearch}
          onSortChange={handleSortChange}
          onFilterChange={handleFilterChange}
          filterOptions={filterOptions}
        />
      </div>

      {/* ─── Body: Sidebar + Main Content ─── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar (categories + sub-view icons) */}
        <Sidebar
          activeSection={activeSection}
          activeSubView={activeSubView}
          onSubViewChange={(sv) => setActiveSubView(sv)}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />

        {/* Main Content Area */}
        <MainContent>
          {renderPage()}
        </MainContent>
      </div>

      {/* ─── Generate Profiles Modal ─── */}
      <GenerateProfilesModal
        isOpen={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        categoryId={activeCategory}
      />
      <ExportFormatModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        onSelect={handleExportWithFormat}
      />
    </div>
  );
};

export default App;
