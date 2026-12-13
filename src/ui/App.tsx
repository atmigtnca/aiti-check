import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useDraftAutosave } from '../state/useDraftAutosave';
import { useStore } from '../state/useAnalysisStore';
import { CheckPage } from './CheckPage';
import { RequireAuth } from './RequireAuth';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';
import { VerifyEmailNotice } from './VerifyEmailNotice';
import { CrashBoundary } from './CrashBoundary';
import { ToastProvider } from './toast';
import './trust.css';

const TrustPage = lazy(() => import('./TrustPage').then((module) => ({ default: module.TrustPage })));
const CheckDetailPage = lazy(() => import('./CheckDetailPage').then((module) => ({ default: module.CheckDetailPage })));
const LoginPage = lazy(() => import('./LoginPage').then((module) => ({ default: module.LoginPage })));
const MePage = lazy(() => import('./MePage').then((module) => ({ default: module.MePage })));
const NotFoundPage = lazy(() => import('./NotFoundPage').then((module) => ({ default: module.NotFoundPage })));
const ProfilePage = lazy(() => import('./ProfilePage').then((module) => ({ default: module.ProfilePage })));
const RulesPage = lazy(() => import('./RulesPage').then((module) => ({ default: module.RulesPage })));

export function App() {
  useDraftAutosave(useStore());
  const location = useLocation();
  return (
    <ToastProvider>
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <TopBar />
      <main id="main" tabIndex={-1}>
        <VerifyEmailNotice />
        <CrashBoundary key={location.pathname}>
          <Suspense fallback={<p className="muted" role="status">화면을 불러오는 중…</p>}>
            <Routes>
              <Route path="/" element={<CheckPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/about" element={<TrustPage slug="about" />} />
              <Route path="/privacy" element={<TrustPage slug="privacy" />} />
              <Route path="/terms" element={<TrustPage slug="terms" />} />
              <Route path="/licenses" element={<TrustPage slug="licenses" />} />
              <Route
                path="/me"
                element={
                  <RequireAuth>
                    <MePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/settings"
                element={
                  <RequireAuth>
                    <ProfilePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/me/:id"
                element={
                  <RequireAuth>
                    <CheckDetailPage />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </CrashBoundary>
      </main>
      <SiteFooter />
    </ToastProvider>
  );
}
