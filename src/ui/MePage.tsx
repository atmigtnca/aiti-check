import { useAuthState } from '../auth/useAuth';

export function MePage() {
  const { user } = useAuthState();
  return (
    <section className="card">
      <h2>내 기록</h2>
      <p>{user?.email}</p>
      <p className="muted">내 기록은 다음 단계에서 열립니다.</p>
    </section>
  );
}
