import React from 'react';
import type { NavSection } from '../../../shared/types';

/**
 * Top navigation bar — horizontal tabs for main sections.
 *
 * Layout: [Profiles] [Accounts] [Browsers] [Proxies] [Analytics] [Settings]
 * Active tab: Teal underline + white text
 * Inactive tab: Gray text, no underline
 *
 * The StatusBar component handles the top-right clock/task status area.
 */

interface TopNavBarProps {
  activeSection: NavSection;
  onSectionChange: (section: NavSection) => void;
}

/** Configuration for each navigation tab */
const NAV_TABS: { id: NavSection; label: string }[] = [
  { id: 'profiles', label: 'Profiles' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'emails', label: 'Emails' },
  { id: 'proxies', label: 'Proxies' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'settings', label: 'Settings' },
];

const TopNavBar: React.FC<TopNavBarProps> = ({ activeSection, onSectionChange }) => {
  return (
    <nav className="flex items-center bg-navy-800 border-b border-border-default no-select h-14 px-4">
      {/* Navigation tabs — left-aligned */}
      <div className="flex items-center gap-0">
        {NAV_TABS.map((tab) => {
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSectionChange(tab.id)}
              className={`
                relative px-5 py-3.5 text-lg font-medium transition-colors duration-150
                cursor-pointer
                ${isActive ? 'text-white' : 'text-text-secondary hover:text-white'}
              `}
            >
              {tab.label}
              {/* Active tab underline indicator */}
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent-teal" />
              )}
            </button>
          );
        })}
      </div>

      {/* Right side spacer — the StatusBar is rendered separately in the top-right corner */}
      <div className="flex-1" />
    </nav>
  );
};

export default TopNavBar;
