import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { extractApiError } from '../../../lib/apiClient.js';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import PageContainer from '../../../components/common/PageContainer.jsx';

const POPULAR_CITIES = [
  'Islamabad',
  'Rawalpindi',
  'Lahore',
  'Karachi',
  'Peshawar',
  'Faisalabad',
  'Multan'
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'buyer',
    phone: '',
    city: ''
  });
  const [errorState, setErrorState] = useState({ message: '', errors: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateClientForm = () => {
    const errors = [];
    const nameLen = formData.fullName.trim().length;
    if (nameLen < 3 || nameLen > 80) {
      errors.push('Full name must be between 3 and 80 characters.');
    }
    if (!formData.email.trim()) {
      errors.push('Email address is required.');
    }
    if (formData.password.length < 8) {
      errors.push('Password must be at least 8 characters.');
    }
    if (formData.password !== formData.confirmPassword) {
      errors.push('Password confirmation does not match.');
    }
    if (!['buyer', 'seller'].includes(formData.role)) {
      errors.push('Role must be buyer or seller.');
    }
    if (!formData.phone.trim()) {
      errors.push('Phone number is required.');
    }
    if (!formData.city.trim()) {
      errors.push('City is required.');
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorState({ message: '', errors: [] });

    const clientErrors = validateClientForm();
    if (clientErrors.length > 0) {
      setErrorState({
        message: 'Please fix the following fields:',
        errors: clientErrors
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        phone: formData.phone.trim(),
        city: formData.city.trim()
      });
      navigate('/', { replace: true });
    } catch (err) {
      setErrorState(extractApiError(err, 'Unable to create your account.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer narrow>
      <div className="rm-auth-wrapper rm-auth-wrapper-wide mx-auto">
        <div className="card rm-card p-4 p-md-5">
          <div className="mb-4">
            <span className="rm-eyebrow text-uppercase">Join RigMarket</span>
            <h1 className="h3 fw-bold mt-1 mb-1">Create your account</h1>
            <p className="text-secondary small mb-0">
              Buy verified used PC parts, test build compatibility, or list your hardware.
            </p>
          </div>

          <ErrorAlert
            message={errorState.message}
            errors={errorState.errors}
            onDismiss={() => setErrorState({ message: '', errors: [] })}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-3">
              <div className="col-12">
                <label htmlFor="regFullName" className="form-label fw-medium small">
                  Full Name
                </label>
                <input
                  id="regFullName"
                  name="fullName"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Ali Raza"
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-12">
                <label htmlFor="regEmail" className="form-label fw-medium small">
                  Email Address
                </label>
                <input
                  id="regEmail"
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

              <div className="col-md-6">
                <label htmlFor="regPassword" className="form-label fw-medium small">
                  Password
                </label>
                <input
                  id="regPassword"
                  name="password"
                  type="password"
                  className="form-control"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="regConfirmPassword" className="form-label fw-medium small">
                  Confirm Password
                </label>
                <input
                  id="regConfirmPassword"
                  name="confirmPassword"
                  type="password"
                  className="form-control"
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="regPhone" className="form-label fw-medium small">
                  Phone Number
                </label>
                <input
                  id="regPhone"
                  name="phone"
                  type="tel"
                  className="form-control"
                  placeholder="0300-1234567"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />
                <div className="form-text">
                  Shared only after an offer is accepted.
                </div>
              </div>

              <div className="col-md-6">
                <label htmlFor="regCity" className="form-label fw-medium small">
                  City
                </label>
                <input
                  id="regCity"
                  name="city"
                  type="text"
                  list="rmCityOptions"
                  className="form-control"
                  placeholder="e.g. Islamabad"
                  value={formData.city}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />
                <datalist id="rmCityOptions">
                  {POPULAR_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              <div className="col-12">
                <label className="form-label fw-medium small d-block">
                  Account Type
                </label>
                <div className="row g-2">
                  {[
                    {
                      value: 'buyer',
                      title: 'Buyer',
                      desc: 'Browse parts, assemble builds, and send offers.'
                    },
                    {
                      value: 'seller',
                      title: 'Seller',
                      desc: 'List used PC hardware and respond to buyer offers.'
                    }
                  ].map((option) => (
                    <div className="col-sm-6" key={option.value}>
                      <label
                        className={`rm-role-card d-block p-3 rounded border ${
                          formData.role === option.value ? 'rm-role-card-active' : ''
                        }`}
                      >
                        <div className="form-check mb-1">
                          <input
                            className="form-check-input"
                            type="radio"
                            name="role"
                            value={option.value}
                            checked={formData.role === option.value}
                            onChange={handleChange}
                            disabled={isSubmitting}
                          />
                          <span className="form-check-label fw-semibold">
                            {option.title}
                          </span>
                        </div>
                        <div className="small text-secondary ps-4">{option.desc}</div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-dark w-100 py-2 mt-4 fw-semibold"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <hr className="my-4" />

          <p className="text-center text-secondary small mb-0">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold text-dark text-decoration-none">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
