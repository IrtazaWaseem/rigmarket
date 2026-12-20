import { useAuth } from '../../../hooks/useAuth.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';

export default function CreateListingPlaceholderPage() {
  const { user } = useAuth();

  return (
    <PageContainer
      title="Create Hardware Listing"
      subtitle="Seller / Admin role guard verified."
    >
      <div className="card rm-card p-4">
        <div className="d-flex align-items-center gap-2 mb-2">
          <span className="fw-semibold">Authorized Seller Session: {user.fullName}</span>
          <StatusBadge value={user.role} />
        </div>
        <p className="mb-0 text-secondary">
          Category-aware listing creation form will be mounted here in the Marketplace UI phase.
        </p>
      </div>
    </PageContainer>
  );
}
