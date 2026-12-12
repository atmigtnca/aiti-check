import { Navigate, Route, Routes } from 'react-router-dom';
import { CheckDetailPage } from './CheckDetailPage';
import { CheckPage } from './CheckPage';
import { LoginPage } from './LoginPage';
import { MePage } from './MePage';
import { RequireAuth } from './RequireAuth';
import { TopBar } from './TopBar';

export function App() {
  return (
    <main>
      <TopBar />
      <Routes>
        <Route path="/" element={<CheckPage />} />
        <Route path="/login" element={<LoginPage />} />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  );
}
