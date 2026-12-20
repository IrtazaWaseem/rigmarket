import { Link, Route, Routes } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleRoute from './RoleRoute.jsx';
import GuestOnlyRoute from './GuestOnlyRoute.jsx';
import PageContainer from '../components/common/PageContainer.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import RegisterPage from '../features/auth/pages/RegisterPage.jsx';
import MarketplacePage from '../features/marketplace/pages/MarketplacePage.jsx';
import ListingDetailPage from '../features/marketplace/pages/ListingDetailPage.jsx';
import CreateListingPage from '../features/marketplace/pages/CreateListingPage.jsx';
import EditListingPage from '../features/marketplace/pages/EditListingPage.jsx';
import BuildAssemblerPage from '../features/builds/pages/BuildAssemblerPage.jsx';
import SavedBuildsPage from '../features/builds/pages/SavedBuildsPage.jsx';
import SavedBuildDetailPage from '../features/builds/pages/SavedBuildDetailPage.jsx';
import OffersDashboardPage from '../features/offers/pages/OffersDashboardPage.jsx';
import SentOffersPage from '../features/offers/pages/SentOffersPage.jsx';
import ReceivedOffersPage from '../features/offers/pages/ReceivedOffersPage.jsx';
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage.jsx';
import UserManagementPage from '../features/admin/pages/UserManagementPage.jsx';
import ListingModerationPage from '../features/admin/pages/ListingModerationPage.jsx';

function NotFoundPage() {
  return (
    <PageContainer narrow>
      <div className="card rm-card p-4 p-md-5 text-center">
        <h1 className="h3 fw-bold mb-2">404 — Page Not Found</h1>
        <p className="text-secondary mb-4">
          The page you requested does not exist on RigMarket.
        </p>
        <div>
          <Link to="/" className="btn btn-dark px-4">
            Back to Marketplace
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Public Marketplace & Builder Routes */}
        <Route path="/" element={<MarketplacePage />} />
        <Route path="/listings" element={<MarketplacePage />} />
        <Route path="/listings/:id" element={<ListingDetailPage />} />
        <Route path="/builds" element={<BuildAssemblerPage />} />

        {/* Guest-Only Auth Routes */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Authenticated User Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/builds/my" element={<SavedBuildsPage />} />
          <Route path="/builds/:id" element={<SavedBuildDetailPage />} />
          <Route path="/offers" element={<OffersDashboardPage />} />
          <Route path="/offers/sent" element={<SentOffersPage />} />
          <Route path="/offers/received" element={<ReceivedOffersPage />} />
        </Route>

        {/* Seller / Admin Routes */}
        <Route element={<RoleRoute allowedRoles={['seller', 'admin']} />}>
          <Route path="/seller/listings/new" element={<CreateListingPage />} />
          <Route path="/listings/:id/edit" element={<EditListingPage />} />
        </Route>

        {/* Admin-Only Routes */}
        <Route element={<RoleRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/listings" element={<ListingModerationPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
