import { useAuth } from '../../../hooks/useAuth.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';

export default function OffersPlaceholderPage() {
  const { user } = useAuth();

  return (
    <PageContainer
      title="Offers & Negotiation"
      subtitle="Protected route verified — accessible to authenticated users."
    >
      <div className="card rm-card p-4">
        <div className="d-flex align-items-center gap-2 mb-2">
          <span className="fw-semibold">Authenticated as {user.fullName}</span>
          <StatusBadge value={user.role} />
        </div>
        <p className="mb-0 text-secondary">
          Sent and received hardware offers will be rendered here in the Offers UI phase.
        </p>
      </div>
    </PageContainer>
  );
}
