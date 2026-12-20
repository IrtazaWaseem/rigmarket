import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractApiError } from '../../../lib/apiClient.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import ListingForm from '../components/ListingForm.jsx';
import { createListingRequest } from '../api/listingsApi.js';

export default function CreateListingPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState({ message: '', errors: [] });

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setApiError({ message: '', errors: [] });

    try {
      const data = await createListingRequest(payload);
      navigate(`/listings/${data.listing._id}`, {
        replace: true,
        state: { notice: 'Hardware listing published successfully.' }
      });
    } catch (err) {
      setApiError(extractApiError(err, 'Unable to create listing.'));
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer
      title="Post Used PC Hardware"
      subtitle="Provide accurate category specifications so buyers can verify build compatibility."
      narrow
    >
      <ListingForm
        mode="create"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/')}
        isSubmitting={isSubmitting}
        apiError={apiError}
        onDismissError={() => setApiError({ message: '', errors: [] })}
      />
    </PageContainer>
  );
}
