import { useCallback, useEffect, useMemo, useState } from 'react';
import { HARDWARE_CATEGORIES } from '../../marketplace/constants/listingConstants.js';
import { extractApiError } from '../../../lib/apiClient.js';
import {
  createSavedBuildRequest,
  validateBuildRequest
} from '../services/buildService.js';

const DRAFT_STORAGE_KEY = 'rigmarket_build_assembler_draft';
export const MIN_BUILD_PARTS = 2;
export const MAX_BUILD_PARTS = 6;

const createEmptySlots = () =>
  Object.fromEntries(HARDWARE_CATEGORIES.map((category) => [category, null]));

const loadDraftSlots = () => {
  const empty = createEmptySlots();
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;

    for (const category of HARDWARE_CATEGORIES) {
      const item = parsed[category];
      if (item && typeof item === 'object' && item._id && item.category === category) {
        empty[category] = item;
      }
    }
    return empty;
  } catch {
    return empty;
  }
};

export const useBuildAssembler = () => {
  const [slots, setSlots] = useState(() => loadDraftSlots());
  const [validationResult, setValidationResult] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState({ message: '', errors: [] });
  const [validationNonce, setValidationNonce] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState({ message: '', errors: [] });
  const [savedBuild, setSavedBuild] = useState(null);

  // Persist current draft in sessionStorage (survives redirect to /login and back)
  useEffect(() => {
    try {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(slots));
    } catch {
      // Ignore storage restrictions
    }
  }, [slots]);

  const selectedParts = useMemo(
    () => HARDWARE_CATEGORIES.map((cat) => slots[cat]).filter(Boolean),
    [slots]
  );

  const selectedIds = useMemo(
    () => selectedParts.map((part) => part._id),
    [selectedParts]
  );

  const selectedIdsKey = selectedIds.join(',');
  const selectedCount = selectedParts.length;
  const canValidate =
    selectedCount >= MIN_BUILD_PARTS && selectedCount <= MAX_BUILD_PARTS;

  // Displayed price: backend totalPrice when validated, running sum while < 2 parts
  const displayedTotalPrice = useMemo(() => {
    if (validationResult && typeof validationResult.totalPrice === 'number') {
      return validationResult.totalPrice;
    }
    return selectedParts.reduce((sum, part) => sum + (Number(part.price) || 0), 0);
  }, [validationResult, selectedParts]);

  const selectedPsuPart = slots.PSU || null;
  const selectedPsuWatts =
    selectedPsuPart && typeof selectedPsuPart.specs?.wattage === 'number'
      ? selectedPsuPart.specs.wattage
      : null;

  // Trigger POST /api/builds/validate whenever 2-6 parts are selected
  useEffect(() => {
    if (!canValidate) {
      setValidationResult(null);
      setValidationError({ message: '', errors: [] });
      setIsValidating(false);
      return undefined;
    }

    const controller = new AbortController();

    const runValidation = async () => {
      setIsValidating(true);
      setValidationError({ message: '', errors: [] });

      try {
        const idsToValidate = selectedIdsKey.split(',').filter(Boolean);
        const data = await validateBuildRequest(idsToValidate, controller.signal);
        setValidationResult(data);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setValidationResult(null);
        setValidationError(
          extractApiError(err, 'Unable to validate build compatibility.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsValidating(false);
        }
      }
    };

    runValidation();

    return () => controller.abort();
  }, [canValidate, selectedIdsKey, validationNonce]);

  const selectPart = useCallback((category, listing) => {
    if (!HARDWARE_CATEGORIES.includes(category) || !listing) {
      return;
    }
    setSlots((prev) => ({ ...prev, [category]: listing }));
    setSavedBuild(null);
    setSaveError({ message: '', errors: [] });
  }, []);

  const removePart = useCallback((category) => {
    setSlots((prev) => ({ ...prev, [category]: null }));
    setSavedBuild(null);
    setSaveError({ message: '', errors: [] });
  }, []);

  const clearBuild = useCallback(() => {
    setSlots(createEmptySlots());
    setValidationResult(null);
    setValidationError({ message: '', errors: [] });
    setSavedBuild(null);
    setSaveError({ message: '', errors: [] });
    try {
      window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const revalidate = useCallback(() => {
    if (canValidate) {
      setValidationNonce((n) => n + 1);
    }
  }, [canValidate]);

  const saveBuild = useCallback(
    async (buildName) => {
      const trimmedName = String(buildName || '').trim();
      setSaveError({ message: '', errors: [] });
      setSavedBuild(null);

      if (!canValidate) {
        setSaveError({
          message: `Select between ${MIN_BUILD_PARTS} and ${MAX_BUILD_PARTS} components before saving.`,
          errors: []
        });
        return null;
      }

      if (!trimmedName || trimmedName.length > 80) {
        setSaveError({
          message: 'Please provide a build name (1 to 80 characters).',
          errors: []
        });
        return null;
      }

      setIsSaving(true);
      try {
        const data = await createSavedBuildRequest({
          buildName: trimmedName,
          listingIds: selectedIds
        });
        setSavedBuild(data.savedBuild);
        return data.savedBuild;
      } catch (err) {
        setSaveError(extractApiError(err, 'Unable to save this build.'));
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [canValidate, selectedIds]
  );

  const dismissSaveError = useCallback(() => {
    setSaveError({ message: '', errors: [] });
  }, []);

  const dismissSavedConfirmation = useCallback(() => {
    setSavedBuild(null);
  }, []);

  return {
    slots,
    selectedParts,
    selectedCount,
    canValidate,
    displayedTotalPrice,
    selectedPsuPart,
    selectedPsuWatts,
    validationResult,
    compatibilityReport: validationResult?.compatibilityReport || null,
    isValidating,
    validationError,
    isSaving,
    saveError,
    savedBuild,
    selectPart,
    removePart,
    clearBuild,
    revalidate,
    saveBuild,
    dismissSaveError,
    dismissSavedConfirmation
  };
};
