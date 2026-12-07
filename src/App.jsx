import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { useApp } from './context/useApp';

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));
const HistoryDetailPage = lazy(() => import('./pages/HistoryDetailPage'));
const HistoryListPage = lazy(() => import('./pages/HistoryListPage'));
const KioskuDashboardPage = lazy(() => import('./pages/KioskuDashboardPage'));
const KioskuEditPage = lazy(() => import('./pages/KioskuEditPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const MainDashboardPage = lazy(() => import('./pages/MainDashboardPage'));
const NotificationPage = lazy(() => import('./pages/NotificationPage'));
const OtpVerificationPage = lazy(() => import('./pages/OtpVerificationPage'));
const PaymentConfirmationPage = lazy(() => import('./pages/PaymentConfirmationPage'));
const PayRetributionPage = lazy(() => import('./pages/PayRetributionPage'));
const PengaturanPage = lazy(() => import('./pages/PengaturanPage'));
const TagihanPage = lazy(() => import('./pages/TagihanPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function RequireAuth({ children }) {
  const { auth } = useApp();
  if (!auth.isLoggedIn) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function PublicOnly({ children }) {
  const { auth } = useApp();
  if (auth.isLoggedIn) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-app-canvas text-sm font-semibold text-slate-500">
      Memuat halaman...
    </div>
  );
}

function AppRoutes() {
  const { auth } = useApp();

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route
            path="/"
            element={
              <PublicOnly>
                <LoginPage />
              </PublicOnly>
            }
          />
          <Route
            path="/otp"
            element={
              <PublicOnly>
                <OtpVerificationPage />
              </PublicOnly>
            }
          />

          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <MainDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/kiosku"
            element={
              <RequireAuth>
                <KioskuDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/kiosku/edit"
            element={
              <RequireAuth>
                <KioskuEditPage />
              </RequireAuth>
            }
          />
          <Route
            path="/tagihan"
            element={
              <RequireAuth>
                <TagihanPage />
              </RequireAuth>
            }
          />
          <Route
            path="/pay-retribution"
            element={
              <RequireAuth>
                <PayRetributionPage />
              </RequireAuth>
            }
          />
          <Route
            path="/payment-confirmation"
            element={
              <RequireAuth>
                <PaymentConfirmationPage />
              </RequireAuth>
            }
          />
          <Route
            path="/history"
            element={
              <RequireAuth>
                <HistoryListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/history/:id"
            element={
              <RequireAuth>
                <HistoryDetailPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationPage />
              </RequireAuth>
            }
          />
          <Route
            path="/guide"
            element={
              <RequireAuth>
                <GuidePage />
              </RequireAuth>
            }
          />
          <Route
            path="/pengaturan"
            element={
              <RequireAuth>
                <PengaturanPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <AdminDashboardPage />
              </RequireAuth>
            }
          />

          <Route
            path="*"
            element={<Navigate to={auth.isLoggedIn ? '/dashboard' : '/'} replace />}
          />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
