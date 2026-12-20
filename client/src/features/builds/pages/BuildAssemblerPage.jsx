import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import { HARDWARE_CATEGORIES } from '../../marketplace/constants/listingConstants.js';
import { useBuildAssembler } from '../hooks/useBuildAssembler.js';
import BuildSlotCard from '../components/BuildSlotCard.jsx';
import PartPickerModal from '../components/PartPickerModal.jsx';
import SelectedPartsSummary from '../components/SelectedPartsSummary.jsx';
import CompatibilityReportPanel from '../components/CompatibilityReportPanel.jsx';
import SaveBuildBar from '../components/SaveBuildBar.jsx';

export default function BuildAssemblerPage() {
  const { isAuthenticated } = useAuth();
  const [activePickerCategory, setActivePickerCategory] = useState(null);

  const {
    slots,
    selectedCount,
    canValidate,
    displayedTotalPrice,
    selectedPsuPart,
    selectedPsuWatts,
    compatibilityReport,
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
  } = useBuildAssembler();

  return (
    <PageContainer
      title="PC Build Assembler"
      subtitle="Configure up to six used PC components and validate socket, memory, power headroom, and CPU/GPU balance in real time."
      actions={
        <>
          <Link to="/" className="btn btn-outline-dark">
            Browse Marketplace
          </Link>
          {isAuthenticated && (
            <Link to="/builds/my" className="btn btn-dark">
              My Saved Builds
            </Link>
          )}
        </>
      }
    >
      <div className="row g-4 align-items-start">
        {/* Left: 6 Hardware Slots */}
        <div className="col-lg-7">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h2 className="h5 fw-bold mb-0">Hardware Slots (2&ndash;6 Parts)</h2>
            {selectedCount > 0 && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={clearBuild}
              >
                Reset All Slots
              </button>
            )}
          </div>

          <div className="d-flex flex-column gap-3">
            {HARDWARE_CATEGORIES.map((category) => (
              <BuildSlotCard
                key={category}
                category={category}
                selectedPart={slots[category]}
                onPick={(cat) => setActivePickerCategory(cat)}
                onRemove={removePart}
              />
            ))}
          </div>
        </div>

        {/* Right: Compatibility Report, Summary & Save Bar */}
        <div className="col-lg-5 rm-builder-sidebar">
          <CompatibilityReportPanel
            report={compatibilityReport}
            totalPrice={displayedTotalPrice}
            selectedCount={selectedCount}
            selectedPsuWatts={selectedPsuWatts}
            hasPsu={Boolean(selectedPsuPart)}
            isValidating={isValidating}
            validationError={validationError}
            onRetry={revalidate}
          />

          <SelectedPartsSummary
            slots={slots}
            totalPrice={displayedTotalPrice}
            selectedCount={selectedCount}
            onPick={(cat) => setActivePickerCategory(cat)}
            onRemove={removePart}
            onClearAll={clearBuild}
          />

          <SaveBuildBar
            isAuthenticated={isAuthenticated}
            canSave={canValidate}
            isValidating={isValidating}
            isSaving={isSaving}
            saveError={saveError}
            savedBuild={savedBuild}
            onSave={saveBuild}
            onDismissError={dismissSaveError}
            onDismissConfirmation={dismissSavedConfirmation}
          />
        </div>
      </div>

      <PartPickerModal
        category={activePickerCategory}
        currentSelection={activePickerCategory ? slots[activePickerCategory] : null}
        onSelect={selectPart}
        onRemove={removePart}
        onClose={() => setActivePickerCategory(null)}
      />
    </PageContainer>
  );
}
