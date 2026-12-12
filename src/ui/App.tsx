import { Route, Routes } from 'react-router-dom';
import { useDraftAutosave } from '../state/useDraftAutosave';
import { useStore } from '../state/useAnalysisStore';
import { CheckDetailPage } from './CheckDetailPage';
import { CheckPage } from './CheckPage';
import { LoginPage } from './LoginPage';
import { MePage } from './MePage';
import { NotFoundPage } from './NotFoundPage';
import { RequireAuth } from './RequireAuth';
import { RulesPage } from './RulesPage';
import { TopBar } from './TopBar';
import { VerifyEmailNotice } from './VerifyEmailNotice';

export function App() {
  useDraftAutosave(useStore());
  return (
    <main id="main" tabIndex={-1}>
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <TopBar />
      <VerifyEmailNotice />
      <Routes>
        <Route path="/" element={<CheckPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/rules" element={<RulesPage />} />
        <Route
          path="/me"
          element={
            <RequireAuth>
              <MePage />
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
    </main>
  );
}
