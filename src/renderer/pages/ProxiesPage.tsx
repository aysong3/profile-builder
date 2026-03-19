import React, { useEffect, useState, useCallback } from 'react';
import { Globe, Trash2, Upload } from 'lucide-react';
import Button from '../components/ui/Button';
import { useProxyStore } from '../stores/useProxyStore';
import type { ProxyCreate, ProxyStatus } from '../../shared/types';

/**
 * Proxies page — manage proxy list with bulk import.
 *
 * Proxies are typically imported by pasting a list in format:
 *   ip:port
 *   ip:port:username:password
 */

interface ProxiesPageProps {
  categoryId: string;
}

/** Parse a multi-line proxy string into ProxyCreate objects */
function parseProxyList(text: string, categoryId: string): ProxyCreate[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const results: ProxyCreate[] = [];

  for (const line of lines) {
    const parts = line.split(':');
    if (parts.length < 2) continue;

    const ip = parts[0];
    const port = parseInt(parts[1], 10);
    if (isNaN(port)) continue;

    const username = parts[2] || '';
    const password = parts[3] || '';

    results.push({ categoryId, ip, port, username, password });
  }

  return results;
}

/** Status badge color */
function statusColor(status: ProxyStatus): string {
  switch (status) {
    case 'pass': return 'text-accent-green';
    case 'fail': return 'text-accent-red';
    default: return 'text-text-secondary';
  }
}

function statusLabel(status: ProxyStatus): string {
  switch (status) {
    case 'pass': return 'Pass';
    case 'fail': return 'Fail';
    default: return 'Untested';
  }
}

const ProxiesPage: React.FC<ProxiesPageProps> = ({ categoryId }) => {
  const {
    proxies,
    selectedIds,
    loading,
    loadProxies,
    importProxies,
    deleteProxy,
    bulkDeleteProxies,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useProxyStore();

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    loadProxies(categoryId);
  }, [categoryId, loadProxies]);

  const handleImport = useCallback(async () => {
    const parsed = parseProxyList(importText, categoryId);
    if (parsed.length === 0) {
      setImportError('No valid proxies found. Use format: ip:port or ip:port:user:pass');
      return;
    }
    setImportError(null);
    try {
      await importProxies(parsed);
      setImportText('');
      setShowImport(false);
    } catch (err) {
      setImportError((err as Error).message);
    }
  }, [importText, categoryId, importProxies]);

  const handleDeleteSelected = useCallback(async () => {
    if (selectedIds.size > 0) {
      await bulkDeleteProxies([...selectedIds]);
    }
  }, [selectedIds, bulkDeleteProxies]);

  const allSelected = proxies.length > 0 && selectedIds.size === proxies.length;

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && proxies.length === 0 && !showImport) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-8">
        <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
          <Globe size={40} className="text-accent-teal opacity-60" />
        </div>
        <h2 className="text-2xl font-medium text-white mb-3">No Proxies</h2>
        <p className="text-lg text-text-secondary mb-7 max-w-lg">
          Import proxies by pasting a list in <code className="text-accent-teal">ip:port</code> or{' '}
          <code className="text-accent-teal">ip:port:user:pass</code> format.
        </p>
        <Button
          variant="primary"
          size="lg"
          icon={<Upload size={20} />}
          onClick={() => setShowImport(true)}
        >
          Import Proxies
        </Button>
      </div>
    );
  }

  // ─── Main View ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-white">
            Proxies
            <span className="text-text-secondary font-normal ml-2 text-base">
              ({proxies.length})
            </span>
          </h2>
          {selectedIds.size > 0 && (
            <Button variant="destructive" size="sm" icon={<Trash2 size={14} />} onClick={handleDeleteSelected}>
              Delete ({selectedIds.size})
            </Button>
          )}
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Upload size={16} />}
          onClick={() => setShowImport(!showImport)}
        >
          Import
        </Button>
      </div>

      {/* Import panel */}
      {showImport && (
        <div className="px-5 py-4 border-b border-border-default bg-navy-900/50">
          <p className="text-sm text-text-secondary mb-2">
            Paste proxies, one per line: <code className="text-accent-teal">ip:port</code> or{' '}
            <code className="text-accent-teal">ip:port:user:pass</code>
          </p>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={"192.168.1.1:8080\n10.0.0.1:3128:user:pass"}
            rows={5}
            className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[14px] text-white font-mono
                       focus:border-accent-teal outline-none transition-colors resize-none mb-3"
          />
          {importError && (
            <div className="text-accent-red text-sm mb-2">{importError}</div>
          )}
          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={handleImport}>
              Import
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { setShowImport(false); setImportText(''); setImportError(null); }}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Proxy table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left">
          <thead className="sticky top-0 z-10">
            <tr className="bg-navy-900 border-b border-border-default">
              <th className="w-10 px-3 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => allSelected ? clearSelection() : selectAll()}
                  className="accent-accent-teal w-4 h-4 cursor-pointer"
                />
              </th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">IP</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Port</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Username</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Status</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Speed</th>
              <th className="w-16 px-3 py-3 text-sm font-medium text-text-secondary">Actions</th>
            </tr>
          </thead>
          <tbody>
            {proxies.map((proxy) => {
              const isSelected = selectedIds.has(proxy.id);
              return (
                <tr
                  key={proxy.id}
                  onClick={() => toggleSelection(proxy.id)}
                  className={`
                    border-b border-border-default cursor-pointer transition-colors duration-100
                    ${isSelected ? 'bg-accent-teal/15 hover:bg-accent-teal/20' : 'hover:bg-navy-700/50'}
                  `}
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(proxy.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="accent-accent-teal w-4 h-4 cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-white font-mono">{proxy.ip}</td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary font-mono">{proxy.port}</td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[150px]">
                    {proxy.username || '—'}
                  </td>
                  <td className={`px-3 py-2.5 text-[15px] font-medium ${statusColor(proxy.status)}`}>
                    {statusLabel(proxy.status)}
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary">
                    {proxy.speed !== null ? `${proxy.speed}ms` : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteProxy(proxy.id); }}
                      className="p-1.5 text-text-secondary hover:text-accent-red rounded hover:bg-navy-600 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProxiesPage;
