import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';

import { LandingPage } from './pages/public/LandingPage';
import { DiscoverPage } from './pages/public/DiscoverPage';
import { ListingDetailPage } from './pages/public/ListingDetailPage';
import { PublicProfilePage } from './pages/public/PublicProfilePage';
import {
  ContactSupportPage,
  HowItWorksPage,
  TermsPrivacyPage,
  TrustSafetyPage,
} from './pages/public/InfoPages';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/public/AuthPages';

import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage';
import { MyListingsPage } from './pages/dashboard/MyListingsPage';
import { ListingFormPage } from './pages/dashboard/ListingFormPage';
import {
  ActiveRentalsPage,
  IncomingRequestsPage,
  MyBookingsPage,
} from './pages/dashboard/BookingListsPages';
import { BookingDetailPage } from './pages/dashboard/BookingDetailPage';
import { AvailabilityCalendarPage } from './pages/dashboard/AvailabilityCalendarPage';
import { MessagesPage } from './pages/dashboard/MessagesPage';
import {
  NotificationsPage,
  ReviewsPage,
  SavedItemsPage,
} from './pages/dashboard/CommunityActivityPages';
import { VerificationCentrePage } from './pages/dashboard/VerificationCentrePage';
import { SupportTicketsPage } from './pages/dashboard/SupportTicketsPage';
import { ProfileSettingsPage } from './pages/dashboard/ProfileSettingsPage';

import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import {
  AdminCategoriesPage,
  AdminListingsPage,
  AdminUsersPage,
} from './pages/admin/AdminCorePages';
import {
  AdminBookingsPage,
  AdminDisputesPage,
  AdminSettingsPage,
  AdminSupportPage,
  AdminVerificationsPage,
} from './pages/admin/AdminOperationsPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/discover" element={<DiscoverPage />} />
                <Route path="/listings/:id" element={<ListingDetailPage />} />
                <Route path="/users/:id" element={<PublicProfilePage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/trust-and-safety" element={<TrustSafetyPage />} />
                <Route path="/terms-and-privacy" element={<TermsPrivacyPage />} />
                <Route path="/support" element={<ContactSupportPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* User Dashboard Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardOverviewPage />} />
                <Route path="listings" element={<MyListingsPage />} />
                <Route path="listings/new" element={<ListingFormPage />} />
                <Route path="listings/:id/edit" element={<ListingFormPage />} />
                <Route path="incoming" element={<IncomingRequestsPage />} />
                <Route path="bookings" element={<MyBookingsPage />} />
                <Route path="active" element={<ActiveRentalsPage />} />
                <Route path="bookings/:id" element={<BookingDetailPage />} />
                <Route path="calendar" element={<AvailabilityCalendarPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="saved" element={<SavedItemsPage />} />
                <Route path="reviews" element={<ReviewsPage />} />
                <Route path="verification" element={<VerificationCentrePage />} />
                <Route path="support" element={<SupportTicketsPage />} />
                <Route path="settings" element={<ProfileSettingsPage />} />
              </Route>

              {/* Admin / Operations Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['ADMIN', 'MODERATOR', 'SUPPORT_AGENT']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="listings" element={<AdminListingsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="verifications" element={<AdminVerificationsPage />} />
                <Route path="disputes" element={<AdminDisputesPage />} />
                <Route path="support" element={<AdminSupportPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
