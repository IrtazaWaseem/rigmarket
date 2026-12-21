import { useState } from 'react';
import ErrorAlert from '../../../components/common/ErrorAlert.jsx';
import HardwareCategorySelector from './HardwareCategorySelector.jsx';
import DynamicSpecFields from './DynamicSpecFields.jsx';
import {
  LISTING_CONDITIONS,
  LISTING_STATUSES
} from '../constants/listingConstants.js';

const EMPTY_SPECS = {
  socket: '',
  memoryType: '',
  capacityGB: '',
  tdpWatts: '',
  wattage: '',
  performanceScore: ''
};

const toInitialFormState = (initialListing) => {
  if (!initialListing) {
    return {
      title: '',
      category: 'CPU',
      brand: '',
      condition: 'Used - Good',
      price: '',
      description: '',
      status: 'available',
      specs: { ...EMPTY_SPECS }
    };
  }

  const s = initialListing.specs || {};
  return {
    title: initialListing.title || '',
    category: initialListing.category || 'CPU',
    brand: initialListing.brand || '',
    condition: initialListing.condition || 'Used - Good',
    price: initialListing.price !== undefined ? String(initialListing.price) : '',
    description: initialListing.description || '',
    status: initialListing.status || 'available',
    specs: {
      socket: s.socket || '',
      memoryType: s.memoryType && s.memoryType !== 'N/A' ? s.memoryType : '',
      capacityGB: s.capacityGB !== undefined && s.capacityGB !== null ? String(s.capacityGB) : '',
      tdpWatts: s.tdpWatts > 0 ? String(s.tdpWatts) : '',
      wattage: s.wattage > 0 ? String(s.wattage) : '',
      performanceScore:
        s.performanceScore !== undefined && s.performanceScore !== null
          ? String(s.performanceScore)
          : ''
    }
  };
};

const buildCategorySpecsPayload = (category, specs) => {
  const payload = {};

  const parseOptionalPositiveInt = (raw) => {
    if (raw === '' || raw === null || raw === undefined) return undefined;
    const num = Number(raw);
    return Number.isFinite(num) ? num : undefined;
  };

  if (category === 'CPU') {
    payload.socket = specs.socket.trim().toUpperCase();
    payload.tdpWatts = parseOptionalPositiveInt(specs.tdpWatts);
    const score = parseOptionalPositiveInt(specs.performanceScore);
    if (score !== undefined) payload.performanceScore = score;
  } else if (category === 'Motherboard') {
    payload.socket = specs.socket.trim().toUpperCase();
    payload.memoryType = specs.memoryType;
  } else if (category === 'RAM') {
    payload.memoryType = specs.memoryType;
    const cap = parseOptionalPositiveInt(specs.capacityGB);
    if (cap !== undefined) payload.capacityGB = cap;
  } else if (category === 'GPU') {
    payload.tdpWatts = parseOptionalPositiveInt(specs.tdpWatts);
    payload.memoryType = specs.memoryType || 'N/A';
    const cap = parseOptionalPositiveInt(specs.capacityGB);
    if (cap !== undefined) payload.capacityGB = cap;
    const score = parseOptionalPositiveInt(specs.performanceScore);
    if (score !== undefined) payload.performanceScore = score;
  } else if (category === 'PSU') {
    payload.wattage = parseOptionalPositiveInt(specs.wattage);
  } else if (category === 'Storage') {
    const cap = parseOptionalPositiveInt(specs.capacityGB);
    if (cap !== undefined) payload.capacityGB = cap;
  }

  return payload;
};

export default function ListingForm({
  mode = 'create',
  initialListing = null,
  onSubmit,
  onCancel,
  isSubmitting = false,
  apiError = { message: '', errors: [] },
  onDismissError
}) {
  const [formData, setFormData] = useState(() => toInitialFormState(initialListing));
  const [clientError, setClientError] = useState({ message: '', errors: [] });

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCategoryChange = (nextCategory) => {
    setFormData((prev) => ({
      ...prev,
      category: nextCategory,
      // Reset category-specific fields cleanly when switching category
      specs: { ...EMPTY_SPECS }
    }));
  };

  const handleSpecChange = (specField, value) => {
    setFormData((prev) => ({
      ...prev,
      specs: { ...prev.specs, [specField]: value }
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setClientError({ message: '', errors: [] });
    onDismissError?.();

    const errors = [];
    const trimmedTitle = formData.title.trim();
    const trimmedBrand = formData.brand.trim();
    const trimmedDesc = formData.description.trim();
    const numericPrice = Number(formData.price);

    if (!trimmedTitle || trimmedTitle.length > 120) {
      errors.push('Title is required (max 120 characters).');
    }
    if (!formData.category) {
      errors.push('Hardware category is required.');
    }
    if (!trimmedBrand) {
      errors.push('Brand is required.');
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 500) {
      errors.push('Price must be at least PKR 500.');
    }
    if (!trimmedDesc || trimmedDesc.length > 1000) {
      errors.push('Description is required (max 1000 characters).');
    }

    if (errors.length > 0) {
      setClientError({
        message: 'Please check the required listing details:',
        errors
      });
      return;
    }

    const payload = {
      title: trimmedTitle,
      category: formData.category,
      brand: trimmedBrand,
      condition: formData.condition,
      price: numericPrice,
      description: trimmedDesc,
      specs: buildCategorySpecsPayload(formData.category, formData.specs)
    };

    if (mode === 'edit' && formData.status !== initialListing?.status) {
      payload.status = formData.status;
    }

    onSubmit(payload);
  };

  const activeError = clientError.message ? clientError : apiError;

  return (
    <form onSubmit={handleSubmit} className="card rm-card p-4 p-md-5" noValidate>
      <ErrorAlert
        message={activeError.message}
        errors={activeError.errors}
        onDismiss={() => {
          setClientError({ message: '', errors: [] });
          onDismissError?.();
        }}
      />

      <div className="row g-3">
        <div className="col-md-8">
          <label htmlFor="listingTitle" className="form-label small fw-medium">
            Listing Title <span className="text-danger">*</span>
          </label>
          <input
            id="listingTitle"
            type="text"
            maxLength={120}
            className="form-control"
            placeholder="e.g. AMD Ryzen 7 7700 AM5 Processor"
            value={formData.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="col-md-4">
          <label htmlFor="listingCategory" className="form-label small fw-medium">
            Hardware Category <span className="text-danger">*</span>
          </label>
          <HardwareCategorySelector
            id="listingCategory"
            variant="select"
            includeAll={false}
            value={formData.category}
            onChange={handleCategoryChange}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="col-md-4">
          <label htmlFor="listingBrand" className="form-label small fw-medium">
            Brand <span className="text-danger">*</span>
          </label>
          <input
            id="listingBrand"
            type="text"
            className="form-control"
            placeholder="e.g. AMD, NVIDIA, MSI, Corsair"
            value={formData.brand}
            onChange={(e) => handleFieldChange('brand', e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="col-md-4">
          <label htmlFor="listingCondition" className="form-label small fw-medium">
            Condition <span className="text-danger">*</span>
          </label>
          <select
            id="listingCondition"
            className="form-select"
            value={formData.condition}
            onChange={(e) => handleFieldChange('condition', e.target.value)}
            disabled={isSubmitting}
            required
          >
            {LISTING_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label htmlFor="listingPrice" className="form-label small fw-medium">
            Asking Price (PKR) <span className="text-danger">*</span>
          </label>
          <input
            id="listingPrice"
            type="number"
            min="500"
            step="100"
            className="form-control"
            placeholder="Minimum 500"
            value={formData.price}
            onChange={(e) => handleFieldChange('price', e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        {mode === 'edit' && (
          <div className="col-md-4">
            <label htmlFor="listingStatus" className="form-label small fw-medium">
              Lifecycle Status
            </label>
            <select
              id="listingStatus"
              className="form-select"
              value={formData.status}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              disabled={isSubmitting}
            >
              {LISTING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="col-12">
          <label htmlFor="listingDescription" className="form-label small fw-medium">
            Description <span className="text-danger">*</span>
          </label>
          <textarea
            id="listingDescription"
            rows={4}
            maxLength={1000}
            className="form-control"
            placeholder="Include usage history, warranty/box status, temperatures, and testing notes..."
            value={formData.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            disabled={isSubmitting}
            required
          />
          <div className="form-text text-end">
            {formData.description.length}/1000
          </div>
        </div>

        <div className="col-12 mt-2">
          <DynamicSpecFields
            category={formData.category}
            specs={formData.specs}
            onSpecChange={handleSpecChange}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-end gap-2 mt-4 pt-3 border-top">
        {onCancel && (
          <button
            type="button"
            className="btn btn-outline-secondary px-4"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="btn btn-dark px-4 fw-semibold"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                aria-hidden="true"
              />
              {mode === 'edit' ? 'Saving Changes...' : 'Publishing Listing...'}
            </>
          ) : mode === 'edit' ? (
            'Save Changes'
          ) : (
            'Publish Listing'
          )}
        </button>
      </div>
    </form>
  );
}
