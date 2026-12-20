import { useAuth } from '../../../hooks/useAuth.js';
import PageContainer from '../../../components/common/PageContainer.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';

export default function AdminPlaceholderPage() {
  const { user } = useAuth();

  return (
    <PageContainer
      title="Admin Moderation Console"
      subtitle="Admin-only route guard verified."
    >
      <div className="card rm-card p-4">
        <div className="d-flex align-items-center gap-2 mb-2">
          <span className="fw-semibold">Administrator: {user.fullName}</span>
          <StatusBadge value={user.role} />
        </div>
        <p className="mb-0 text-secondary">
          User activation controls and listing moderation views will be mounted here in the Admin UI phase.
        </p>
      </div>
    </PageContainer>
  );
}
