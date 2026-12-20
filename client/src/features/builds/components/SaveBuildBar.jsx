import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';

export default function SaveBuildBar({
  isAuthenticated,
  canSave,
  isValidating,
  isSaving,
  saveError,
  savedBuild,
  onSave,
  onDismissError,
  onDismissConfirmation
}) {
  const location = useLocation();
  const [buildName, setBuildName] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const created = await onSave(buildName);
    if (created) {
      setBuildName('');
    }
  };

  return (
    <div className="card rm-card p-3 p-md-4">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h2 className="h6 fw-bold mb-0">Save Build Snapshot</h2>
        {isAuthenticated && (
          <Link
            to="/builds/my"
            className="small fw-medium text-decoration-none"
          >
            View My Builds &rarr;
          </Link>
        )}
      </div>

      {!isAuthenticated ? (
        <div className="p-3 rounded border bg-light">
          <p className="small text-secondary mb-2">
            Sign in to save this configuration and its compatibility snapshot to
            your account. Your selected parts will stay preserved.
          </p>
          <Link
            to="/login"
            state={{ from: location }}
            className="btn btn-dark btn-sm w-100 fw-semibold"
          >
            Sign In to Save Build
          </Link>
        </div>
      ) : (
        <>
          {savedBuild && (
            <div className="alert alert-success alert-dismissible small mb-3" role="status">
              <div className="fw-semibold">
                Build &ldquo;{savedBuild.buildName}&rdquo; saved!
              </div>
              <div className="mt-1 d-flex gap-3">
                <Link
                  to={`/builds/${savedBuild._id}`}
                  className="alert-link"
                >
                  Open Saved Build
                </Link>
                <Link to="/builds/my" className="alert-link">
                  All Saved Builds
                </Link>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={onDismissConfirmation}
              />
            </div>
          )}

          <ErrorAlert
            message={saveError.message}
            errors={saveError.errors}
            onDismiss={onDismissError}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-2">
              <label htmlFor="saveBuildName" className="form-label small fw-medium mb-1">
                Build Name
              </label>
              <input
                id="saveBuildName"
                type="text"
                maxLength={80}
                className="form-control form-control-sm"
                placeholder="e.g. 1440p AM5 Gaming Rig"
                value={buildName}
                onChange={(e) => setBuildName(e.target.value)}
                disabled={isSaving || !canSave}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-dark btn-sm w-100 py-2 fw-semibold"
              disabled={!canSave || isValidating || isSaving}
            >
              {isSaving ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Saving Build...
                </>
              ) : (
                'Save Build Snapshot'
              )}
            </button>
            {!canSave && (
              <div className="form-text">
                Select between 2 and 6 components to enable saving.
              </div>
            )}
          </form>
        </>
      )}
    </div>
  );
}
