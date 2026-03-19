import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Plus, Pencil, Trash2, Upload } from 'lucide-react';
import Button from '../components/ui/Button';
import CardModal from '../components/cards/CardModal';
import { useCardStore } from '../stores/useCardStore';
import { CARD_TYPE_LABELS } from '../../shared/types';
import type { Card, CardCreate } from '../../shared/types';

/**
 * Cards page — manage standalone payment cards.
 */

interface CardsPageProps {
  categoryId: string;
}

const CardsPage: React.FC<CardsPageProps> = ({ categoryId }) => {
  const {
    cards,
    selectedIds,
    loading,
    loadCards,
    createCard,
    updateCard,
    deleteCard,
    toggleSelection,
    selectAll,
    clearSelection,
  } = useCardStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);

  useEffect(() => {
    loadCards(categoryId);
  }, [categoryId, loadCards]);

  const handleCreate = useCallback(() => {
    setEditingCard(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((card: Card) => {
    setEditingCard(card);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (data: CardCreate) => {
      if (editingCard) {
        await updateCard({ id: editingCard.id, ...data });
      } else {
        await createCard(data);
      }
      // Reload to reflect category changes
      await loadCards(categoryId);
    },
    [editingCard, createCard, updateCard, loadCards, categoryId]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteCard(id);
    },
    [deleteCard]
  );

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setEditingCard(null);
  }, []);

  const handleImportCsv = useCallback(async () => {
    const result = await window.electronAPI.importCardsCsv();
    if (result.success && result.cards) {
      for (const card of result.cards) {
        await createCard({ ...card, categoryId });
      }
      await loadCards(categoryId);
    }
  }, [createCard, loadCards, categoryId]);

  /** Get last 4 digits of card number */
  const getLast4 = (num: string): string => {
    if (!num || num.length < 4) return '••••';
    return '••••' + num.slice(-4);
  };

  const allSelected = cards.length > 0 && selectedIds.size === cards.length;

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && cards.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <CreditCard size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Cards</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Add standalone payment cards that can be assigned to profiles or used independently.
          </p>
          <div className="flex items-center gap-3">
            <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
              Add Card
            </Button>
            <Button variant="secondary" size="lg" icon={<Upload size={20} />} onClick={handleImportCsv}>
              Import CSV
            </Button>
          </div>
        </div>

        <CardModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          onSave={handleSave}
          editCard={editingCard}
          categoryId={categoryId}
        />
      </>
    );
  }

  // ─── Card Table ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border-default">
        <h2 className="text-lg font-semibold text-white">
          Cards
          <span className="text-text-secondary font-normal ml-2 text-base">
            ({cards.length})
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={<Upload size={14} />} onClick={handleImportCsv}>
            Import CSV
          </Button>
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={handleCreate}>
            Add Card
          </Button>
        </div>
      </div>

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
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Nickname</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Type</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Cardholder</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Last 4</th>
              <th className="px-3 py-3 text-sm font-medium text-text-secondary">Exp</th>
              <th className="w-20 px-3 py-3 text-sm font-medium text-text-secondary">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cards.map((card) => {
              const isSelected = selectedIds.has(card.id);
              return (
                <tr
                  key={card.id}
                  onClick={() => toggleSelection(card.id)}
                  onDoubleClick={() => handleEdit(card)}
                  className={`
                    border-b border-border-default cursor-pointer transition-colors duration-100
                    ${isSelected ? 'bg-accent-teal/15 hover:bg-accent-teal/20' : 'hover:bg-navy-700/50'}
                  `}
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(card.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="accent-accent-teal w-4 h-4 cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-white font-medium truncate max-w-[180px]">
                    {card.nickname || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary">
                    {CARD_TYPE_LABELS[card.cardType] || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary truncate max-w-[180px]">
                    {card.cardholderName || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary font-mono">
                    {getLast4(card.cardNumber)}
                  </td>
                  <td className="px-3 py-2.5 text-[15px] text-text-secondary">
                    {card.cardExpMonth && card.cardExpYear
                      ? `${card.cardExpMonth}/${card.cardExpYear}`
                      : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEdit(card); }}
                        className="p-1.5 text-text-secondary hover:text-accent-teal rounded hover:bg-navy-600 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(card.id); }}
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
      </div>

      <CardModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSave={handleSave}
        editCard={editingCard}
        categoryId={categoryId}
      />
    </div>
  );
};

export default CardsPage;
