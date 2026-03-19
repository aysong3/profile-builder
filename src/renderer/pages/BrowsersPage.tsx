/**
 * Browsers section — browser profile management.
 *
 * Currently displays a feature preview page with planned capabilities.
 * Future: Will manage concurrent browser sessions, cookie management,
 * fingerprint profiles, and multi-session workflows.
 */

import React from 'react';
import { Globe, Fingerprint, Cookie, Layers, Monitor, Settings } from 'lucide-react';

/** Feature card component */
const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
}> = ({ icon, title, description }) => (
  <div className="bg-navy-900 border border-border-default rounded-lg p-4 flex items-start gap-3">
    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
      {icon}
    </div>
    <div>
      <h3 className="text-[15px] font-medium text-white mb-1">{title}</h3>
      <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
    </div>
  </div>
);

const BrowsersPage: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-14 h-14 rounded-full bg-navy-700 flex items-center justify-center">
          <Globe size={28} className="text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-white">Browser Profiles</h1>
          <p className="text-sm text-text-secondary">
            Coming in a future update — manage browser sessions and fingerprints.
          </p>
        </div>
      </div>

      {/* Planned features */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium text-text-muted uppercase tracking-wider">
          Planned Features
        </h2>

        <FeatureCard
          icon={<Fingerprint size={20} />}
          title="Browser Fingerprinting"
          description="Create unique browser fingerprint profiles for each session — canvas, WebGL, fonts, user agent, and more."
        />

        <FeatureCard
          icon={<Cookie size={20} />}
          title="Cookie Management"
          description="Import, export, and manage cookies across browser sessions. Maintain persistent login states."
        />

        <FeatureCard
          icon={<Layers size={20} />}
          title="Concurrent Sessions"
          description="Run multiple browser sessions simultaneously, each with its own profile, proxy, and cookies."
        />

        <FeatureCard
          icon={<Monitor size={20} />}
          title="Session Monitor"
          description="Real-time dashboard showing all active browser sessions with status, memory usage, and controls."
        />

        <FeatureCard
          icon={<Settings size={20} />}
          title="Automation Presets"
          description="Save and reuse browser automation workflows — auto-fill forms, navigate sequences, and handle CAPTCHAs."
        />
      </div>

      {/* Browser session preview */}
      <div className="mt-6 bg-navy-900 border border-border-default rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-border-default">
          <span className="text-sm text-text-muted">Session Preview</span>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border-default">
              <th className="px-4 py-2.5 text-xs font-medium text-text-muted">Profile</th>
              <th className="px-4 py-2.5 text-xs font-medium text-text-muted">Proxy</th>
              <th className="px-4 py-2.5 text-xs font-medium text-text-muted">User Agent</th>
              <th className="px-4 py-2.5 text-xs font-medium text-text-muted">Cookies</th>
              <th className="px-4 py-2.5 text-xs font-medium text-text-muted">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-sm text-text-secondary">
                No browser sessions yet. Sessions will appear here once the feature is available.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BrowsersPage;
