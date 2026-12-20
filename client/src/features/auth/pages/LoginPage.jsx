import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import PageContainer from '../../../components/common/PageContainer.jsx';

export default function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/';

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorState({ message: '', errors: [] });
    clearSessionNotice();

    const email = formData.email.trim();
    const password = formData.password;

    if (!email || !password) {
      setErrorState({
        message: 'Please enter both your email address and password.',
        errors: []
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to sign in.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer narrow>
      <div className="rm-auth-wrapper mx-auto">
        <div className="card rm-card p-4 p-md-5">
          <div className="mb-4">
            <span className="rm-eyebrow text-uppercase">Account Access</span>
            <h1 className="h3 fw-bold mt-1 mb-1">Sign in to RigMarket</h1>
            <p className="text-secondary small mb-0">
              Manage your listings, saved PC builds, and hardware offers.
            </p>
          </div>

          {sessionNotice && (
            <ErrorAlert
              variant="warning"
              message={sessionNotice}
              onDismiss={clearSessionNotice}
            />
          )}

          <ErrorAlert
            message={errorState.message}
            errors={errorState.errors}
            onDismiss={() => setErrorState({ message: '', errors: [] })}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="loginEmail" className="form-label fw-medium small">
                Email Address
              </label>
              <input
                id="loginEmail"
                name="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="loginPassword" className="form-label fw-medium small">
                Password
              </label>
              <input
                id="loginPassword"
                name="password"
                type="password"
                className="form-control"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                disabled={isSubmitting}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-dark w-100 py-2 fw-semibold"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <hr className="my-4" />

          <p className="text-center text-secondary small mb-0">
            New to RigMarket?{' '}
            <Link to="/register" className="fw-semibold text-dark text-decoration-none">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
