/**
 * Modal to search and assign a saved card to a profile.
 * Loads all cards from the database, lets the user search by nickname,
 * cardholder name, or last 4 digits, and assigns the selected card's
 * payment fields to the target profile.
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Search, CreditCard, Check } from 'lucide-react';
import { CARD_TYPE_LABELS } from '../../../shared/types';
import type { Card } from '../../../shared/types';

interface AssignCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (card: Card) => void;
  profileName?: string;
}

function getLast4(cardNumber: string): string {
  if (!cardNumber || cardNumber.length < 4) return '••••';
  return '••••' + cardNumber.slice(-4);
}

const AssignCardModal: React.FC<AssignCardModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  profileName,
}) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Load all cards when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setSearch('');
    setSelectedCardId(null);
    window.electronAPI.cardsGetAll().then((allCards) => {
      setCards(allCards);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [isOpen]);

  const filtered = useMemo(() => {
    if (!search.trim()) return cards;
    const q = search.toLowerCase();
    return cards.filter((c) =>
      c.nickname.toLowerCase().includes(q) ||
      c.cardholderName.toLowerCase().includes(q) ||
      c.cardNumber.slice(-4).includes(q) ||
      (CARD_TYPE_LABELS[c.cardType] || '').toLowerCase().includes(q)
    );
  }, [cards, search]);

  const handleConfirm = useCallback(() => {
    const card = cards.find((c) => c.id === selectedCardId);
    if (card) {
      onSelect(card);
      onClose();
    }
  }, [selectedCardId, cards, onSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-surface border border-border rounded-xl shadow-2xl w-[500px] max-h-[70vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-teal" />
              <h2 className="text-base font-semibold text-white">Assign Card</h2>
            </div>
            {profileName && (
              <p className="text-xs text-muted mt-1">
                Assigning to <span className="text-teal">{profileName}</span>
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-muted hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 pt-3 pb-2 flex-shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search by nickname, name, last 4, or card type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              className="w-full pl-9 pr-3 py-2 bg-navy-800 border border-border rounded-lg text-sm
                         text-white placeholder:text-muted focus:outline-none focus:border-teal"
            />
          </div>
        </div>

        {/* Card List */}
        <div className="flex-1 overflow-y-auto px-4 pb-2 min-h-0">
          {loading ? (
            <p className="text-sm text-muted text-center py-8">Loading cards...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">
              {cards.length === 0 ? 'No saved cards found.' : 'No cards match your search.'}
            </p>
          ) : (
            <div className="space-y-1 mt-1">
              {filtered.map((card) => {
                const isSelected = selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    onClick={() => setSelectedCardId(card.id)}
                    onDoubleClick={() => {
                      onSelect(card);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all text-left
                      ${
                        isSelected
                          ? 'border-teal bg-teal/10'
                          : 'border-transparent hover:border-border hover:bg-navy-800'
                      }
                    `}
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded-md bg-navy-700 flex items-center justify-center">
                      {isSelected ? (
                        <Check size={16} className="text-teal" />
                      ) : (
                        <CreditCard size={16} className="text-muted" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white truncate">
                          {card.nickname || card.cardholderName || 'Unnamed Card'}
                        </span>
                        <span className="text-xs text-muted flex-shrink-0">
                          {CARD_TYPE_LABELS[card.cardType] || card.cardType}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-muted font-mono">
                          {getLast4(card.cardNumber)}
                        </span>
                        <span className="text-xs text-muted">
                          {card.cardExpMonth}/{card.cardExpYear}
                        </span>
                        <span className="text-xs text-muted truncate">
                          {card.cardholderName}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted hover:text-white rounded-lg hover:bg-navy-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedCardId}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors
              ${
                selectedCardId
                  ? 'bg-teal text-white hover:bg-teal/90'
                  : 'bg-navy-700 text-muted cursor-not-allowed'
              }
            `}
          >
            Assign Card
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignCardModal;
