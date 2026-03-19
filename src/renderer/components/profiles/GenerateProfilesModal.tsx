/**
 * Modal for generating multiple profiles from an expression template.
 *
 * Users select a template, set the count, optionally pick a base profile
 * to jig from, and click Generate. The engine evaluates all expression
 * fields for each profile and creates them in the database.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { X, Wand2 } from 'lucide-react';
import Button from '../ui/Button';
import { useTemplateStore } from '../../stores/useTemplateStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { applyExpressions } from '../../engine/expressions';
import type { ExpressionTemplate, ProfileCreate, CardType } from '../../../shared/types';

/** Build a default empty ProfileCreate */
function getEmptyProfile(categoryId: string): ProfileCreate {
  return {
    categoryId,
    profileName: '',
    profileGroup: '',
    billingFirstName: '',
    billingLastName: '',
    billingEmail: '',
    billingPhone: '',
    billingAddress1: '',
    billingAddress2: '',
    billingAddress3: '',
    billingCity: '',
    billingState: '',
    billingZip: '',
    billingCountry: 'United States',
    sameAsShipping: true,
    shippingFirstName: '',
    shippingLastName: '',
    shippingEmail: '',
    shippingPhone: '',
    shippingAddress1: '',
    shippingAddress2: '',
    shippingAddress3: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
    shippingCountry: 'United States',
    cardType: 'americanexpress' as CardType,
    cardNumber: '',
    cardExpMonth: '',
    cardExpYear: '',
    cardCvv: '',
    cardholderName: '',
    onlyCheckoutOnce: false,
  };
}

interface GenerateProfilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: string;
}

const GenerateProfilesModal: React.FC<GenerateProfilesModalProps> = ({
  isOpen,
  onClose,
  categoryId,
}) => {
  const { templates, loadTemplates } = useTemplateStore();
  const { profiles, createProfile } = useProfileStore();

  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [count, setCount] = useState(5);
  const [baseProfileId, setBaseProfileId] = useState('');
  const [profileGroup, setProfileGroup] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedCount, setGeneratedCount] = useState(0);

  // Load templates on open
  useEffect(() => {
    if (isOpen) {
      loadTemplates();
      setError(null);
      setGeneratedCount(0);
    }
  }, [isOpen, loadTemplates]);

  // Auto-select first template
  useEffect(() => {
    if (templates.length > 0 && !selectedTemplateId) {
      setSelectedTemplateId(templates[0].id);
    }
  }, [templates, selectedTemplateId]);

  const handleGenerate = useCallback(async () => {
    if (!selectedTemplateId) {
      setError('Please select a template.');
      return;
    }
    if (count < 1 || count > 1000) {
      setError('Count must be between 1 and 1000.');
      return;
    }

    const template = templates.find((t) => t.id === selectedTemplateId);
    if (!template) {
      setError('Template not found.');
      return;
    }

    setGenerating(true);
    setError(null);
    setGeneratedCount(0);

    try {
      // Get base profile data (if selected)
      const baseProfile = baseProfileId
        ? profiles.find((p) => p.id === baseProfileId)
        : null;

      for (let i = 0; i < count; i++) {
        // Start with empty profile or base profile
        const profileData: ProfileCreate = baseProfile
          ? {
              ...baseProfile,
              categoryId,
              profileName: '',
            }
          : getEmptyProfile(categoryId);

        // Delete id/timestamp fields that came from base
        // (they're not on ProfileCreate but TypeScript spread might include them)
        const clean = { ...profileData } as Record<string, unknown>;
        delete clean.id;
        delete clean.createdAt;
        delete clean.updatedAt;

        // Build current values map for jig support
        const currentValues: Record<string, string> = {};
        for (const [key, val] of Object.entries(clean)) {
          if (typeof val === 'string') {
            currentValues[key] = val;
          }
        }

        // Apply template expressions
        const generated = applyExpressions(template.fieldExpressions, currentValues);

        // Merge generated values into profile
        const finalProfile: ProfileCreate = { ...clean } as ProfileCreate;
        for (const [key, val] of Object.entries(generated)) {
          (finalProfile as Record<string, unknown>)[key] = val;
        }

        // Set profile name and group
        finalProfile.profileName = finalProfile.profileName || `Generated ${i + 1}`;
        if (profileGroup) {
          finalProfile.profileGroup = profileGroup;
        }

        // Ensure categoryId is set
        finalProfile.categoryId = categoryId;

        // If sameAsShipping, copy shipping to billing
        if (finalProfile.sameAsShipping) {
          finalProfile.billingFirstName = finalProfile.shippingFirstName;
          finalProfile.billingLastName = finalProfile.shippingLastName;
          finalProfile.billingEmail = finalProfile.shippingEmail;
          finalProfile.billingPhone = finalProfile.shippingPhone;
          finalProfile.billingAddress1 = finalProfile.shippingAddress1;
          finalProfile.billingAddress2 = finalProfile.shippingAddress2;
          finalProfile.billingAddress3 = finalProfile.shippingAddress3;
          finalProfile.billingCity = finalProfile.shippingCity;
          finalProfile.billingState = finalProfile.shippingState;
          finalProfile.billingZip = finalProfile.shippingZip;
          finalProfile.billingCountry = finalProfile.shippingCountry;
        }

        await createProfile(finalProfile);
        setGeneratedCount(i + 1);
      }

      // Done — close after a brief delay
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  }, [selectedTemplateId, count, baseProfileId, profileGroup, categoryId, templates, profiles, createProfile, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-navy-800 border border-border-default rounded-lg shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-default">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Wand2 size={20} className="text-accent-teal" />
            Generate Profiles
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-text-secondary hover:text-white rounded hover:bg-navy-600 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {error && (
            <div className="text-accent-red text-sm bg-accent-red/10 px-3 py-2 rounded">{error}</div>
          )}

          {/* Template selection */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Expression Template
            </label>
            {templates.length === 0 ? (
              <p className="text-sm text-text-muted">
                No templates found. Create one in Expression Templates first.
              </p>
            ) : (
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                           focus:border-accent-teal outline-none cursor-pointer"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Count */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Number of Profiles
            </label>
            <input
              type="number"
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(1000, parseInt(e.target.value) || 1)))}
              min={1}
              max={1000}
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none"
            />
          </div>

          {/* Base profile (optional) */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Base Profile (optional)
            </label>
            <select
              value={baseProfileId}
              onChange={(e) => setBaseProfileId(e.target.value)}
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none cursor-pointer"
            >
              <option value="">None (empty profiles)</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.profileName}</option>
              ))}
            </select>
            <p className="text-xs text-text-muted mt-1">
              If selected, generated profiles will start from this profile&apos;s data (useful for {'{{jig}}'}).
            </p>
          </div>

          {/* Group name */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Profile Group (optional)
            </label>
            <input
              type="text"
              value={profileGroup}
              onChange={(e) => setProfileGroup(e.target.value)}
              placeholder="e.g. Generated Batch 1"
              className="w-full bg-navy-900 border border-border-default rounded px-3 py-2 text-[15px] text-white
                         focus:border-accent-teal outline-none placeholder:text-text-secondary/50"
            />
          </div>

          {/* Progress */}
          {generating && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-secondary">Generating profiles...</span>
                <span className="text-white font-medium">{generatedCount} / {count}</span>
              </div>
              <div className="w-full bg-navy-900 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-accent-teal rounded-full transition-all duration-200"
                  style={{ width: `${(generatedCount / count) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border-default">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={generating}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Wand2 size={16} />}
            onClick={handleGenerate}
            disabled={generating || templates.length === 0}
          >
            {generating ? `Generating (${generatedCount}/${count})...` : `Generate ${count} Profiles`}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default GenerateProfilesModal;
