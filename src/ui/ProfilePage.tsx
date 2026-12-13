import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { purgeAndDeleteAccount } from '../auth/accountDeletion';
import { changePassword, PasswordChangeError } from '../auth/passwordChange';
import { useAuthState, useAuthStore } from '../auth/useAuth';
import { AuthError, authErrorMessage } from '../firebase/errors';
import { GENRES, type Genre } from '../engine/types';
import { formatDay } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { recordStats } from '../history/recordStats';
import { useLoadable } from '../history/useLoadable';
import { useCheckRepository } from '../history/useChecks';
import { TARGETS, type Target } from '../prompt/promptBuilder';
import {
  DEFAULT_PROFILE,
  MAX_DISPLAY_NAME_LENGTH,
  normalizeProfile,
  type ProfileDraft,
  ProfileValidationError,
} from '../profile/profileModel';
import { describeProfileError } from '../profile/profileRepository';
import { useProfile } from '../profile/useProfile';
import { useProfileRepository } from '../profile/profileContext';
import { historyRuleTally } from '../rules/historyRules';
import { useRuleSetRepository } from '../rules/useRuleSets';
import { TrashIcon } from './icons';
import { useDocumentTitle } from './documentTitle';
import { useToast } from './toast';
import { scoreText } from './scoreText';

type Notice = { tone: 'good' | 'warn'; text: string };

export function ProfilePage() {
  useDocumentTitle('설정');
  const { user } = useAuthState();
  const store = useAuthStore();
  const navigate = useNavigate();
  const profile = useProfile();
  const { notify } = useToast();
  const checks = useCheckRepository();
  const ruleSets = useRuleSetRepository();
  const profiles = useProfileRepository();
  const records = useLoadable(
    user ? () => checks.list(user.uid) : null,
    [checks, user],
    describeCheckError,
  );
  const [form, setForm] = useState<ProfileDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (profile.state.status === 'ready' && form === null) setForm(profile.state.value);
  }, [profile.state, form]);

  if (!user) return null;

  const current = form ?? DEFAULT_PROFILE;
  const summaries = records.state.status === 'ready' ? records.state.value : [];
  const stats = recordStats(summaries);
  const topRules = historyRuleTally(summaries).rules;

  const save = async (): Promise<void> => {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const next = normalizeProfile(current);
      await profile.save(next);
      setForm(next);
      notify('프로필을 저장했습니다. 다음 검사부터 기본 설정을 씁니다.');
    } catch (caught) {
      setNotice({
        tone: 'warn',
        text: caught instanceof ProfileValidationError ? caught.message : describeProfileError(caught),
      });
    } finally {
      setSaving(false);
    }
  };

  const changeOwnPassword = async (): Promise<void> => {
    if (!user || passwordPending) return;
    setPasswordPending(true);
    setPasswordNotice(null);
    try {
      await changePassword({
        current: currentPassword,
        next: nextPassword,
        confirm: confirmPassword,
        reauthenticate: (password) => store.reauthenticate(password),
        update: (password) => store.updatePassword(password),
      });
      setPasswordNotice({ tone: 'good', text: '비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 쓰세요.' });
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
    } catch (caught) {
      setPasswordNotice({
        tone: 'warn',
        text: caught instanceof PasswordChangeError ? caught.message : authErrorMessage(caught),
      });
    } finally {
      setPasswordPending(false);
    }
  };

  const removeAccount = async (): Promise<void> => {
    if (!user || deleting || deletePassword === '') return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await purgeAndDeleteAccount({
        uid: user.uid,
        email: user.email ?? '',
        password: deletePassword,
        purgeChecks: (uid) => checks.removeAll(uid),
        purgeRuleSets: (uid) => ruleSets.removeOwned(uid),
        purgeProfile: (uid) => profiles.remove(uid),
        reauthenticate: (_email, password) => store.reauthenticate(password),
        deleteUser: () => store.deleteAccount(),
      });
      navigate('/login', { replace: true, state: { notice: '계정과 저장한 기록, 내 규칙을 모두 지웠습니다.' } });
    } catch (caught) {
      setDeleteError(caught instanceof AuthError ? authErrorMessage(caught) : describeCheckError(caught));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="panel panel--flat">
      <div className="panel-head">
        <h2>설정</h2>
      </div>

      <section className="profile-section">
        <h2>계정</h2>
        <dl className="account-facts">
          <dt>이메일</dt>
          <dd>{user.email ?? '없음'}</dd>
          <dt>이메일 인증</dt>
          <dd>{user.emailVerified ? '인증됨' : '인증 전 — 화면 위 안내에서 메일을 보내 확인할 수 있습니다.'}</dd>
          <dt>가입일</dt>
          <dd>{user.createdAt ? formatDay(user.createdAt) : '알 수 없음'}</dd>
        </dl>
      </section>

      <section className="account-settings" aria-labelledby="password-heading">
        <h2 id="password-heading">비밀번호 변경</h2>
        <label htmlFor="current-password">지금 비밀번호</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
        <label htmlFor="next-password">새 비밀번호</label>
        <input
          id="next-password"
          type="password"
          autoComplete="new-password"
          value={nextPassword}
          onChange={(event) => setNextPassword(event.target.value)}
        />
        <label htmlFor="confirm-password">새 비밀번호 확인</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        {passwordNotice && (
          <p role={passwordNotice.tone === 'warn' ? 'alert' : 'status'} className={passwordNotice.tone}>
            {passwordNotice.text}
          </p>
        )}
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => void changeOwnPassword()}
          disabled={passwordPending || currentPassword === '' || nextPassword === '' || confirmPassword === ''}
        >
          {passwordPending ? '바꾸는 중…' : '비밀번호 변경'}
        </button>
      </section>

      <form
        className="profile-section"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <h2>검사 기본값</h2>
        <label>
          표시 이름{' '}
          <input
            value={current.displayName}
            onChange={(event) => setForm({ ...current, displayName: event.target.value })}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            placeholder="비워 두어도 됩니다"
          />
        </label>
        {current.displayName.length > MAX_DISPLAY_NAME_LENGTH * 0.8 && (
          <p className="muted char-count">
            {current.displayName.length}자 / {MAX_DISPLAY_NAME_LENGTH}자
          </p>
        )}
        <div className="row">
          <label>
            기본 장르{' '}
            <select value={current.defaultGenre} onChange={(event) => setForm({ ...current, defaultGenre: event.target.value as Genre })}>
              {GENRES.map((genre) => (
                <option key={genre}>{genre}</option>
              ))}
            </select>
          </label>
          <label>
            기본 대상 AI{' '}
            <select value={current.defaultTarget} onChange={(event) => setForm({ ...current, defaultTarget: event.target.value as Target })}>
              {TARGETS.map((target) => (
                <option key={target}>{target}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="row">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? '저장 중…' : '프로필 저장'}
          </button>
          <Link className="btn btn--secondary" to="/">
            글 검사로
          </Link>
        </div>
        {notice && (
          <p role="alert" className="warn">
            {notice.text}
          </p>
        )}
        {profile.state.status === 'error' && (
          <p role="alert" className="warn">
            {profile.state.message}{' '}
            <button type="button" className="btn btn--secondary btn--sm" onClick={profile.retry}>
              다시 시도
            </button>
          </p>
        )}
      </form>

      <section className="profile-section">
        <h2>내 사용 요약</h2>
        {records.state.status === 'loading' && <p className="muted">기록을 불러오는 중…</p>}
        {records.state.status === 'error' && (
          <p role="alert" className="warn">
            {records.state.message}{' '}
            <button type="button" className="btn btn--secondary btn--sm" onClick={records.retry}>
              다시 시도
            </button>
          </p>
        )}
        {records.state.status === 'ready' && stats === null && (
          <p className="muted">아직 저장한 검사가 없습니다. 글을 검사하고 저장하면 여기에 요약이 쌓입니다.</p>
        )}
        {stats && (
          <p>
            저장한 검사 {stats.count}건 · 평균 <strong>{scoreText(stats.averageScore)}</strong>점 · 가장 낮은 점수 <strong>{scoreText(stats.worstScore)}</strong>점 · 걸린 곳 합계 {stats.totalHits}개
          </p>
        )}
        {topRules.length > 0 && (
          <ul className="top-rules">
            {topRules.map((rule) => (
              <li key={rule.ruleId}>
                {rule.name} — {rule.count}회
              </li>
            ))}
          </ul>
        )}
        <p>
          <Link className="btn btn--secondary btn--sm" to="/me">
            내 기록 열기
          </Link>
        </p>
      </section>

      <section className="account-danger" aria-labelledby="account-danger-heading">
        <h2 id="account-danger-heading">계정 삭제</h2>
        {deleteOpen ? (
          <>
            <p>
              기록 {summaries.length}개와 내가 만든 규칙이 함께 지워지고, 같은 이메일로 다시 로그인할 수 없습니다. 되돌릴 수 없습니다.
            </p>
            <label htmlFor="delete-password">계정 비밀번호</label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
            />
            {deleteError && (
              <p role="alert" className="warn">
                {deleteError}
              </p>
            )}
            <div className="row">
              <button type="button" className="btn btn--danger-solid" onClick={() => void removeAccount()} disabled={deleting || deletePassword === ''}>
                <TrashIcon size={16} />
                {deleting ? '지우는 중…' : '계정 영구 삭제'}
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setDeleteOpen(false);
                  setDeletePassword('');
                  setDeleteError(null);
                }}
                disabled={deleting}
              >
                취소
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">계정을 지우면 기록과 내 규칙도 함께 지워지고 되돌릴 수 없습니다.</p>
            <button type="button" className="btn btn--danger" onClick={() => setDeleteOpen(true)}>
              <TrashIcon size={16} />
              계정 삭제
            </button>
          </>
        )}
      </section>
    </section>
  );
}
