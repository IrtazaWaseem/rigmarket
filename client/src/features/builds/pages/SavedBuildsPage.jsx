import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import { formatPKR } from '../../marketplace/constants/listingConstants.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';
import {
  deleteSavedBuildRequest,
  fetchMyBuildsRequest
} from '../services/buildService.js';

export default function SavedBuildsPage() {
  const location = useLocation();
  const [builds, setBuilds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [flashNotice, setFlashNotice] = useState(location.state?.notice || '');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadBuilds = async () => {
      setIsLoading(true);
      setErrorState({ message: '', errors: [] });

      try {
        const data = await fetchMyBuildsRequest(controller.signal);
        setBuilds(data.builds || []);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') {
          return;
        }
        setErrorState(extractApiError(err, 'Unable to load your saved builds.'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadBuilds();

    return () => controller.abort();
  }, []);

  const handleDelete = async (buildId) => {
    setDeletingId(buildId);
    setErrorState({ message: '', errors: [] });

    try {
      await deleteSavedBuildRequest(buildId);
      setBuilds((prev) => prev.filter((item) => item._id !== buildId));
      setFlashNotice('Saved build deleted.');
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to delete saved build.'));
    } finally {
      setDeletingId(null);
      setPendingDeleteId(null);
    }
  };

  return (
    <PageContainer
      title="My Saved Builds"
      subtitle="Review your saved PC configurations and their recorded compatibility snapshots."
      actions={
        <Link to="/builds" className="btn btn-dark fw-semibold">
          + Assemble New Build
        </Link>
      }
    >
      {flashNotice && (
        <ErrorAlert
          variant="success"
          message={flashNotice}
          onDismiss={() => setFlashNotice('')}
        />
      )}

      <ErrorAlert
        message={errorState.message}
        errors={errorState.errors}
        onDismiss={() => setErrorState({ message: '', errors: [] })}
      />

      {isLoading ? (
        <div className="card rm-card py-5">
          <LoadingSpinner label="Loading your saved builds..." />
        </div>
      ) : builds.length === 0 ? (
        <div className="card rm-card p-5 text-center">
          <h2 className="h5 fw-bold mb-2">No saved builds yet</h2>
          <p className="text-secondary mb-3">
            Select 2 to 6 components in the PC Build Assembler to run a compatibility
            check and save a snapshot.
          </p>
          <div>
            <Link to="/builds" className="btn btn-dark px-4">
              Open PC Build Assembler
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {builds.map((build) => {
            const report = build.compatibilityReport || {};
            const savedDate = build.createdAt
              ? new Date(build.createdAt).toLocaleDateString('en-PK', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })
              : '';

            return (
              <div className="col-md-6" key={build._id}>
                <article className="card rm-card p-4 h-100 d-flex flex-column">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                    <StatusBadge
                      value={report.isCompatible ? 'available' : 'removed'}
                      label={report.isCompatible ? 'Compatible' : 'Conflict Detected'}
                    />
                    {report.bottleneckStatus && (
                      <StatusBadge value={report.bottleneckStatus} />
                    )}
                  </div>

                  <h2 className="h5 fw-bold mb-1">{build.buildName}</h2>
                  <div className="small text-secondary mb-3">
                    Saved {savedDate} &middot; {build.listingIds?.length || 0} parts &middot;{' '}
                    Est. {report.estimatedWattage ?? 0}W (Rec. {report.recommendedPsuWatts ?? 450}W PSU)
                  </div>

                  {Array.isArray(build.listingIds) && build.listingIds.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {build.listingIds.map((part) => (
                        <span key={part._id || part} className="rm-spec-chip">
                          {part.category ? `${part.category}: ${part.title}` : String(part)}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="fw-bold fs-5 text-dark">
                      {formatPKR(build.totalPrice)}
                    </div>

                    {pendingDeleteId === build._id ? (
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(build._id)}
                          disabled={deletingId === build._id}
                        >
                          {deletingId === build._id ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => setPendingDeleteId(null)}
                          disabled={deletingId === build._id}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="d-flex gap-2">
                        <Link
                          to={`/builds/${build._id}`}
                          className="btn btn-dark btn-sm px-3"
                        >
                          View Snapshot
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => setPendingDeleteId(build._id)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
