import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuthState();
  const location = useLocation();
  if (status === 'restoring') return <p className="muted">로그인 확인 중…</p>;
  if (status === 'signedOut') return <Navigate to="/login" replace state={{ from: location }} />;
  return <>{children}</>;
}
