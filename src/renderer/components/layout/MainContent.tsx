import React from 'react';

/**
 * Main content area — the central portion of the app where tables, forms,
 * and section-specific content is rendered.
 *
 * In Phase 1, this is a placeholder. In later phases, it will render:
 * - Profile table (Phase 5)
 * - Card table (Phase 9)
 * - Proxy table (Phase 12)
 * - Account tasks table
 * - Settings forms (Phase 18)
 * - Expression templates list (Phase 7)
 * - Spreadsheet editor (Phase 15)
 *
 * The content area stretches to fill all remaining space.
 */

interface MainContentProps {
  children: React.ReactNode;
}

const MainContent: React.FC<MainContentProps> = ({ children }) => {
  return (
    <main className="flex-1 overflow-auto bg-navy-800">
      {children}
    </main>
  );
};

export default MainContent;
