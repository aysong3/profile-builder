/**
 * Analytics page — dashboard with usage statistics.
 *
 * Shows counts for profiles, cards, proxies, templates, and clipboard configs.
 * Includes a visual breakdown of proxy statuses and card types.
 */

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookUser,
  CreditCard,
  Globe,
  BookOpen,
  ClipboardList,
  Shield,
} from 'lucide-react';
import type { Profile, Card, Proxy, ExpressionTemplate, ClipboardConfig } from '../../shared/types';
import { CARD_TYPE_LABELS } from '../../shared/types';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, color }) => (
  <div className="bg-navy-900 border border-border-default rounded-lg p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
      {icon}
    </div>
    <div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-text-secondary">{label}</div>
    </div>
  </div>
);

interface BarProps {
  label: string;
  count: number;
  total: number;
  color: string;
}

const Bar: React.FC<BarProps> = ({ label, count, total, color }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-text-secondary w-24 text-right">{label}</span>
      <div className="flex-1 bg-navy-800 rounded-full h-5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%` }}
        />
      </div>
      <span className="text-sm text-white w-10 text-right">{count}</span>
    </div>
  );
};

const AnalyticsPage: React.FC = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [proxies, setProxies] = useState<Proxy[]>([]);
  const [templates, setTemplates] = useState<ExpressionTemplate[]>([]);
  const [configs, setConfigs] = useState<ClipboardConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, c, px, t, cl] = await Promise.all([
          window.electronAPI.profilesGetAll(),
          window.electronAPI.cardsGetAll(),
          window.electronAPI.proxiesGetAll(),
          window.electronAPI.templatesGetAll(),
          window.electronAPI.clipboardGetAll(),
        ]);
        setProfiles(p);
        setCards(c);
        setProxies(px);
        setTemplates(t);
        setConfigs(cl);
      } catch {
        // silently handle — data might not be available
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-10 h-10 border-4 border-accent-teal/30 border-t-accent-teal rounded-full animate-spin" />
      </div>
    );
  }

  // Proxy status breakdown
  const proxyPass = proxies.filter((p) => p.status === 'pass').length;
  const proxyFail = proxies.filter((p) => p.status === 'fail').length;
  const proxyUntested = proxies.filter((p) => p.status === 'untested').length;

  // Card type breakdown (from profiles + standalone cards)
  const allCardTypes = [
    ...profiles.map((p) => p.cardType),
    ...cards.map((c) => c.cardType),
  ];
  const cardTypeCounts: Record<string, number> = {};
  for (const ct of allCardTypes) {
    cardTypeCounts[ct] = (cardTypeCounts[ct] || 0) + 1;
  }

  // Profile group breakdown
  const groupCounts: Record<string, number> = {};
  for (const p of profiles) {
    const group = p.profileGroup || 'No Group';
    groupCounts[group] = (groupCounts[group] || 0) + 1;
  }
  const topGroups = Object.entries(groupCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8 max-w-4xl">
      <h1 className="text-2xl font-semibold text-white flex items-center gap-3">
        <BarChart3 size={24} className="text-accent-teal" />
        Analytics
      </h1>

      {/* ─── Overview Cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          icon={<BookUser size={24} className="text-accent-teal" />}
          label="Profiles"
          value={profiles.length}
          color="bg-accent-teal/15"
        />
        <StatCard
          icon={<CreditCard size={24} className="text-blue-400" />}
          label="Standalone Cards"
          value={cards.length}
          color="bg-blue-400/15"
        />
        <StatCard
          icon={<Globe size={24} className="text-purple-400" />}
          label="Proxies"
          value={proxies.length}
          color="bg-purple-400/15"
        />
        <StatCard
          icon={<BookOpen size={24} className="text-orange-400" />}
          label="Templates"
          value={templates.length}
          color="bg-orange-400/15"
        />
        <StatCard
          icon={<ClipboardList size={24} className="text-green-400" />}
          label="Clipboard Configs"
          value={configs.length}
          color="bg-green-400/15"
        />
        <StatCard
          icon={<Shield size={24} className="text-amber-400" />}
          label="Encrypted Fields"
          value={profiles.length * 2 + cards.length * 2 + proxies.length}
          color="bg-amber-400/15"
        />
      </div>

      {/* ─── Proxy Status Breakdown ──────────────────────────────────────── */}
      {proxies.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Globe size={18} className="text-purple-400" />
            Proxy Status
          </h2>
          <div className="bg-navy-900 border border-border-default rounded-lg p-5 space-y-3">
            <Bar label="Pass" count={proxyPass} total={proxies.length} color="bg-accent-green" />
            <Bar label="Fail" count={proxyFail} total={proxies.length} color="bg-accent-red" />
            <Bar label="Untested" count={proxyUntested} total={proxies.length} color="bg-text-secondary" />
          </div>
        </section>
      )}

      {/* ─── Card Type Distribution ──────────────────────────────────────── */}
      {allCardTypes.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <CreditCard size={18} className="text-blue-400" />
            Card Type Distribution
          </h2>
          <div className="bg-navy-900 border border-border-default rounded-lg p-5 space-y-3">
            {Object.entries(cardTypeCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([type, count]) => (
                <Bar
                  key={type}
                  label={CARD_TYPE_LABELS[type as keyof typeof CARD_TYPE_LABELS] || type}
                  count={count}
                  total={allCardTypes.length}
                  color="bg-blue-400"
                />
              ))}
          </div>
        </section>
      )}

      {/* ─── Top Profile Groups ──────────────────────────────────────────── */}
      {topGroups.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <BookUser size={18} className="text-accent-teal" />
            Top Profile Groups
          </h2>
          <div className="bg-navy-900 border border-border-default rounded-lg p-5 space-y-3">
            {topGroups.map(([group, count]) => (
              <Bar key={group} label={group} count={count} total={profiles.length} color="bg-accent-teal" />
            ))}
          </div>
        </section>
      )}

      {/* ─── Quick Facts ─────────────────────────────────────────────────── */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Quick Facts</h2>
        <div className="bg-navy-900 border border-border-default rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Profiles with "Same as Shipping"</span>
            <span className="text-white font-medium">
              {profiles.filter((p) => p.sameAsShipping).length} / {profiles.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Profiles with "Checkout Once"</span>
            <span className="text-white font-medium">
              {profiles.filter((p) => p.onlyCheckoutOnce).length} / {profiles.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Active Clipboard Config</span>
            <span className="text-white font-medium">
              {configs.find((c) => c.isActive)?.name || 'None'}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-secondary">Proxies with Authentication</span>
            <span className="text-white font-medium">
              {proxies.filter((p) => p.username).length} / {proxies.length}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AnalyticsPage;
