import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDownIcon, LogOutIcon, MenuIcon, SettingsIcon, XIcon } from './icons';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { authErrorMessage } from '../firebase/errors';
import { SITE_TITLE } from './documentTitle';
import { NewVersionNotice } from './NewVersionNotice';

const NAV = [
  { to: '/', label: '검사', end: true },
  { to: '/rules', label: '검사 규칙', end: false },
  { to: '/me', label: '내 기록', end: false },
] as const;

const navClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'nav-link nav-link--current' : 'nav-link');

export function TopBar() {
  const { status, user } = useAuthState();
  const store = useAuthStore();
  const location = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutside = (event: PointerEvent): void => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  async function leave(): Promise<void> {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);
    try {
      await store.signOut();
      setMenuOpen(false);
      setMobileOpen(false);
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setSigningOut(false);
    }
  }

  const account = user?.email ?? null;
  const initial = account?.trim().charAt(0).toUpperCase() || '?';

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <h1 className="brand">
            <NavLink to="/" className="brand-link">
              <span className="brand-mark" aria-hidden="true">
                티
              </span>
              <span className="brand-name">{SITE_TITLE}</span>
            </NavLink>
          </h1>

          <nav className="primary-nav" aria-label="주요 화면">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {status === 'restoring' && <span className="muted header-status">로그인 확인 중…</span>}
            {status === 'signedOut' && (
              <NavLink to="/login" className="btn btn--secondary btn--sm header-login">
                로그인
              </NavLink>
            )}
            {status === 'signedIn' && account && (
              <div className="user-menu" ref={menuRef}>
                <button
                  ref={triggerRef}
                  type="button"
                  className="user-trigger"
                  aria-label={account}
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <span className="avatar" aria-hidden="true">
                    {initial}
                  </span>
                  <ChevronDownIcon className="user-chevron" size={16} />
                </button>
                {menuOpen && (
                  <div className="user-popover">
                    <p className="user-popover-name">{account}</p>
                    <NavLink to="/settings" className="user-menu-item">
                      <SettingsIcon size={18} />
                      설정
                    </NavLink>
                    <button type="button" className="user-menu-item" onClick={() => void leave()} disabled={signingOut}>
                      <LogOutIcon size={18} />
                      {signingOut ? '로그아웃 중…' : '로그아웃'}
                    </button>
                    {error && (
                      <p role="alert" className="warn user-menu-error">
                        {error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              className="menu-toggle"
              aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <XIcon size={22} /> : <MenuIcon size={22} />}
              <span className="menu-toggle-label">메뉴</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mobile-menu">
            <nav aria-label="주요 화면">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
            {status === 'signedOut' && (
              <NavLink to="/login" className="mobile-menu-item">
                로그인
              </NavLink>
            )}
            {status === 'signedIn' && account && (
              <>
                <NavLink to="/settings" className="mobile-menu-item">
                  설정
                </NavLink>
                <button type="button" className="mobile-menu-item" onClick={() => void leave()} disabled={signingOut}>
                  {signingOut ? '로그아웃 중…' : '로그아웃'}
                </button>
                {error && (
                  <p role="alert" className="warn">
                    {error}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </header>
      <NewVersionNotice />
    </>
  );
}
