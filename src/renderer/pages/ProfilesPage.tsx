import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { BookUser, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import ProfileTable from '../components/profiles/ProfileTable';
import ProfileModal from '../components/profiles/ProfileModal';
import AssignCardModal from '../components/profiles/AssignCardModal';
import AssignEmailModal from '../components/profiles/AssignEmailModal';
import JigModal from '../components/profiles/JigModal';
import { useProfileStore } from '../stores/useProfileStore';
import type { Profile, ProfileCreate, ProfileUpdate, Card, Email } from '../../shared/types';

/**
 * Profiles section — main page.
 *
 * Shows:
 * - Empty state when no profiles exist
 * - Profile table when profiles are loaded
 * - Create/Edit modal for CRUD operations
 * - Right-click context menu with "Assign Card" option
 */

interface ProfilesPageProps {
  categoryId: string;
  externalModalOpen?: boolean;
  onExternalModalClose?: () => void;
}

const ProfilesPage: React.FC<ProfilesPageProps> = ({
  categoryId,
  externalModalOpen,
  onExternalModalClose,
}) => {
  const {
    profiles,
    selectedIds,
    loading,
    loadProfiles,
    createProfile,
    updateProfile,
    deleteProfile,
    toggleSelection,
    selectAll,
    clearSelection,
    selectRange,
    filteredProfiles,
  } = useProfileStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  // Assign Card modal state
  const [assignCardOpen, setAssignCardOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<Profile | null>(null);

  // Assign Email modal state
  const [assignEmailOpen, setAssignEmailOpen] = useState(false);
  const [assignEmailTarget, setAssignEmailTarget] = useState<Profile | null>(null);

  // Jig modal state
  const [jigOpen, setJigOpen] = useState(false);
  const [jigTargets, setJigTargets] = useState<Profile[]>([]);

  // Collect emails already assigned to profiles (excluding the current assign target)
  const usedEmails = useMemo(() => {
    const used = new Set<string>();
    for (const p of profiles) {
      if (assignEmailTarget && p.id === assignEmailTarget.id) continue;
      if (p.shippingEmail) used.add(p.shippingEmail.toLowerCase());
    }
    return used;
  }, [profiles, assignEmailTarget]);

  // Load profiles when category changes
  useEffect(() => {
    loadProfiles(categoryId);
  }, [categoryId, loadProfiles]);

  // Sync external modal open (from ButtonBar's File → Create) to internal state
  useEffect(() => {
    if (externalModalOpen) {
      setEditingProfile(null);
      setModalOpen(true);
    }
  }, [externalModalOpen]);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    onExternalModalClose?.();
  }, [onExternalModalClose]);

  const handleCreate = useCallback(() => {
    setEditingProfile(null);
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((profile: Profile) => {
    setEditingProfile(profile);
    setModalOpen(true);
  }, []);

  const handleSave = useCallback(
    async (data: ProfileCreate) => {
      if (editingProfile) {
        await updateProfile({ id: editingProfile.id, ...data });
      } else {
        await createProfile(data);
      }
      // Reload to reflect category changes
      await loadProfiles(categoryId);
    },
    [editingProfile, createProfile, updateProfile, loadProfiles, categoryId]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteProfile(id);
    },
    [deleteProfile]
  );

  // ─── Assign Card ────────────────────────────────────────────────────────

  const handleAssignCard = useCallback((profile: Profile) => {
    setAssignTarget(profile);
    setAssignCardOpen(true);
  }, []);

  const handleCardSelected = useCallback(
    async (card: Card) => {
      if (!assignTarget) return;
      await updateProfile({
        id: assignTarget.id,
        cardType: card.cardType,
        cardNumber: card.cardNumber,
        cardExpMonth: card.cardExpMonth,
        cardExpYear: card.cardExpYear,
        cardCvv: card.cardCvv,
        cardholderName: card.cardholderName,
      });
      await loadProfiles(categoryId);
    },
    [assignTarget, updateProfile, loadProfiles, categoryId]
  );

  // ─── Assign Email ──────────────────────────────────────────────────────

  const handleAssignEmail = useCallback((profile: Profile) => {
    setAssignEmailTarget(profile);
    setAssignEmailOpen(true);
  }, []);

  const handleEmailSelected = useCallback(
    async (email: Email) => {
      if (!assignEmailTarget) return;
      // Set shipping email; if sameAsShipping, billing email will mirror it
      await updateProfile({
        id: assignEmailTarget.id,
        shippingEmail: email.email,
      });
      await loadProfiles(categoryId);
    },
    [assignEmailTarget, updateProfile, loadProfiles, categoryId]
  );

  // ─── Jig ───────────────────────────────────────────────────────────────

  const handleJig = useCallback((targets: Profile[]) => {
    setJigTargets(targets);
    setJigOpen(true);
  }, []);

  const handleJigApply = useCallback(
    async (update: ProfileUpdate) => {
      await updateProfile(update);
      await loadProfiles(categoryId);
    },
    [updateProfile, loadProfiles, categoryId]
  );

  // ─── Duplicate ──────────────────────────────────────────────────────────

  const handleDuplicate = useCallback(
    async (targets: Profile[]) => {
      for (const profile of targets) {
        const { id, createdAt, updatedAt, ...rest } = profile;
        await createProfile({
          ...rest,
          profileName: rest.profileName + ' (Copy)',
        });
      }
      await loadProfiles(categoryId);
    },
    [createProfile, loadProfiles, categoryId]
  );

  // ─── Bulk Delete ────────────────────────────────────────────────────────

  const handleBulkDelete = useCallback(
    async (ids: string[]) => {
      for (const id of ids) {
        await deleteProfile(id);
      }
      clearSelection();
    },
    [deleteProfile, clearSelection]
  );

  // ─── Empty State ─────────────────────────────────────────────────────
  if (!loading && profiles.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-full text-center px-8">
          <div className="w-20 h-20 rounded-full bg-navy-700 flex items-center justify-center mb-5">
            <BookUser size={40} className="text-accent-teal opacity-60" />
          </div>
          <h2 className="text-2xl font-medium text-white mb-3">No Profiles Yet</h2>
          <p className="text-lg text-text-secondary mb-7 max-w-lg">
            Click <span className="text-accent-teal font-medium">Create Profile</span> to add
            your first profile, or use File &rarr; Create in the button bar.
          </p>
          <Button variant="primary" size="lg" icon={<Plus size={20} />} onClick={handleCreate}>
            Create Profile
          </Button>
        </div>

        <ProfileModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          onSave={handleSave}
          editProfile={editingProfile}
          categoryId={categoryId}
        />
      </>
    );
  }

  // ─── Table View ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      <ProfileTable
        profiles={filteredProfiles()}
        selectedIds={selectedIds}
        onToggleSelection={toggleSelection}
        onSelectRange={selectRange}
        onSelectAll={selectAll}
        onClearSelection={clearSelection}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onBulkDelete={handleBulkDelete}
        onAssignCard={handleAssignCard}
        onAssignEmail={handleAssignEmail}
        onJig={handleJig}
        onDuplicate={handleDuplicate}
      />

      <ProfileModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        onSave={handleSave}
        editProfile={editingProfile}
        categoryId={categoryId}
      />

      <AssignCardModal
        isOpen={assignCardOpen}
        onClose={() => {
          setAssignCardOpen(false);
          setAssignTarget(null);
        }}
        onSelect={handleCardSelected}
        profileName={assignTarget?.profileName}
      />

      <AssignEmailModal
        isOpen={assignEmailOpen}
        onClose={() => {
          setAssignEmailOpen(false);
          setAssignEmailTarget(null);
        }}
        onSelect={handleEmailSelected}
        targetName={assignEmailTarget?.profileName}
        targetType="Profile"
        excludeEmails={usedEmails}
      />

      <JigModal
        isOpen={jigOpen}
        onClose={() => {
          setJigOpen(false);
          setJigTargets([]);
        }}
        onJig={handleJigApply}
        profiles={jigTargets}
      />
    </div>
  );
};

export default ProfilesPage;
