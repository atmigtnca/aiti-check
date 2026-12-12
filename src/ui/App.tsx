import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useDraftAutosave } from '../state/useDraftAutosave';
import { useStore } from '../state/useAnalysisStore';
import { CheckDetailPage } from './CheckDetailPage';
import { CheckPage } from './CheckPage';
import { LoginPage } from './LoginPage';
import { MePage } from './MePage';
import { NotFoundPage } from './NotFoundPage';
import { ProfilePage } from './ProfilePage';
import { RequireAuth } from './RequireAuth';
import { RulesPage } from './RulesPage';
import { SiteFooter } from './SiteFooter';
import { TopBar } from './TopBar';
import { VerifyEmailNotice } from './VerifyEmailNotice';
import { CrashBoundary } from './CrashBoundary';
import './trust.css';

const TrustPage = lazy(() => import('./TrustPage').then((module) => ({ default: module.TrustPage })));

export function App() {
  useDraftAutosave(useStore());
  const location = useLocation();
  return (
    <>
      <main id="main" tabIndex={-1}>
        <a className="skip-link" href="#main">
          본문으로 건너뛰기
        </a>
        <TopBar />
        <VerifyEmailNotice />
        <CrashBoundary key={location.pathname}>
          <Suspense fallback={<p className="muted">문서를 불러오는 중…</p>}>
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
    </>
  );
}
