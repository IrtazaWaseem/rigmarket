import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import CompatibilityReportPanel from '../components/CompatibilityReportPanel.jsx';
import {
  deleteSavedBuildRequest,
  fetchSavedBuildByIdRequest
} from '../services/buildService.js';

export default function SavedBuildDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [savedBuild, setSavedBuild] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadBuild = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const data = await fetchSavedBuildByIdRequest(id, controller.signal);
        setSavedBuild(data.savedBuild);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(extractApiError(err, 'Unable to load saved build.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadBuild();

    return () => controller.abort();
  }, [id]);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorState({ message: '', errors: [] });

    try {
      await deleteSavedBuildRequest(id);
      navigate('/builds/my', {
        replace: true,
        state: { notice: 'Saved build removed.' }
      });
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to delete saved build.'));
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading saved build snapshot..." fullPage />;
  }

  if (!savedBuild) {
    return (
      <PageContainer narrow>
        <ErrorAlert message={errorState.message} errors={errorState.errors} />
        <Link to="/builds/my" className="btn btn-dark">
          &larr; Back to My Saved Builds
        </Link>
      </PageContainer>
    );
  }

  const parts = Array.isArray(savedBuild.listingIds) ? savedBuild.listingIds : [];
  const psuPart = parts.find((part) => part?.category === 'PSU') || null;
  const savedDate = savedBuild.createdAt
    ? new Date(savedBuild.createdAt).toLocaleString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  return (
    <PageContainer
      title={savedBuild.buildName}
      subtitle={`Saved snapshot from ${savedDate} — stored compatibility report preserved as recorded.`}
      actions={
        <>
          <Link to="/builds/my" className="btn btn-outline-dark">
            &larr; My Saved Builds
          </Link>
          <Link to="/builds" className="btn btn-dark">
            Open Builder
          </Link>
        </>
      }
    >
      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      <div className="row g-4 align-items-start">
        {/* Saved Parts Breakdown */}
        <div className="col-lg-7">
          <div className="card rm-card p-4 mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
              <h2 className="h5 fw-bold mb-0">
                Components ({parts.length})
              </h2>
              <span className="fw-bold text-dark">
                Snapshot Total: {formatPKR(savedBuild.totalPrice)}
              </span>
            </div>

            <div className="d-flex flex-column gap-3">
              {parts.map((part) => (
                <div
                  key={part._id}
                  className="p-3 rounded border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"
                >
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span className="badge rm-slot-category-badge">
                        {part.category}
                      </span>
                      <StatusBadge value={part.status} />
                    </div>
                    <div className="fw-semibold">
                      {part.status !== 'removed' ? (
                        <Link
                          to={`/listings/${part._id}`}
                          className="text-dark text-decoration-none"
                        >
                          {part.title}
                        </Link>
                      ) : (
                        <span className="text-secondary">{part.title}</span>
                      )}
                    </div>
                    <div className="small text-secondary">
                      {part.brand} &middot; {part.condition}
                      {part.sellerId?.fullName
                        ? ` · ${part.sellerId.fullName} (${part.sellerId.city || 'Pakistan'})`
                        : ''}
                    </div>
                  </div>
                  <div className="fw-bold text-dark flex-shrink-0">
                    {formatPKR(part.price)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delete Snapshot Card */}
          <div className="card rm-card p-4 border-danger border-opacity-25">
            <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
              <div>
                <h3 className="h6 fw-bold mb-1">Delete Saved Build</h3>
                <p className="small text-secondary mb-0">
                  Permanently remove this saved build snapshot from your account.
                </p>
              </div>
              {!confirmDelete ? (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm px-3"
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete Build
                </button>
              ) : (
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stored Compatibility Snapshot */}
        <div className="col-lg-5">
          <CompatibilityReportPanel
            report={savedBuild.compatibilityReport}
            totalPrice={savedBuild.totalPrice}
            selectedCount={parts.length}
            selectedPsuWatts={psuPart?.specs?.wattage ?? null}
            hasPsu={Boolean(psuPart)}
            isSnapshot
          />
        </div>
      </div>
    </PageContainer>
  );
}
