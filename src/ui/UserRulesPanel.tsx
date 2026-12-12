import { type FormEvent, useState } from 'react';
import { useAuthState } from '../auth/useAuth';
import { useLoadable } from '../history/useLoadable';
import {
  RULE_GENRES,
  type RuleGenre,
  type RuleSetDraft,
  type RuleSetEdit,
  type RuleSetRecord,
  draftFromRule,
  editFromRule,
} from '../rules/ruleSetModel';
import { describeRuleSetError } from '../rules/ruleSetRepository';
import { useRuleSetRepository } from '../rules/useRuleSets';
import { RulePreview } from './RulePreview';

const EMPTY_DRAFT: RuleSetDraft = {
  name: '',
  pattern: '',
  prescription: '',
  genre: '전체',
  goodExample: '',
  badExample: '',
};

const NO_RULES: RuleSetRecord[] = [];

function editOf(rule: RuleSetRecord, shared: boolean, memberIds: string[]): RuleSetEdit {
  return {
    name: rule.name,
    pattern: rule.pattern,
    prescription: rule.prescription,
    genre: rule.genre,
    goodExample: rule.goodExample,
    badExample: rule.badExample,
    shared,
    memberIds,
  };
}

export function UserRulesPanel() {
  const { user } = useAuthState();
  const repository = useRuleSetRepository();
  const { state, retry, change } = useLoadable(
    user ? () => repository.list(user.uid, user.email) : null,
    [repository, user],
    describeRuleSetError,
  );
  const [draft, setDraft] = useState<RuleSetDraft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState<RuleSetRecord | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const saved = state.status === 'ready' ? state.value : NO_RULES;

  const update = (patch: Partial<RuleSetDraft>): void => setDraft({ ...draft, ...patch });

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true);
    setMessage(null);
    try {
      if (editing) {
        const updated = await repository.update(user.uid, editing.id, editFromRule(editing, draft));
        change((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        setEditing(null);
        setDraft(EMPTY_DRAFT);
        setMessage({ tone: 'good', text: '규칙을 고쳤습니다. 다음 검사부터 바뀐 규칙이 적용됩니다.' });
      } else {
        const created = await repository.create(user.uid, draft);
        change((list) => [created, ...list.filter((item) => item.id !== created.id)]);
        setDraft(EMPTY_DRAFT);
        setMessage({ tone: 'good', text: '규칙을 저장했습니다. 다음 검사부터 함께 적용됩니다.' });
      }
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeRuleSetError(caught) });
    } finally {
      setPending(false);
    }
  }

  async function remove(rule: RuleSetRecord): Promise<void> {
    if (!user || removing !== null) return;
    setRemoving(rule.id);
    setMessage(null);
    try {
      await repository.remove(user.uid, rule.id);
      change((list) => list.filter((item) => item.id !== rule.id));
      if (editing?.id === rule.id) {
        setEditing(null);
        setDraft(EMPTY_DRAFT);
      }
      setConfirmId(null);
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeRuleSetError(caught) });
    } finally {
      setRemoving(null);
    }
  }

  function startEdit(rule: RuleSetRecord): void {
    setEditing(rule);
    setDraft(draftFromRule(rule));
    setConfirmId(null);
    setMessage(null);
  }

  function stopEdit(): void {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setMessage(null);
  }

  return (
    <section className="card" aria-labelledby="user-rules-title">
      <h2 id="user-rules-title">내 규칙</h2>
      <p className="muted">
        정규식을 직접 만들어 검사에 더합니다. 정답 예문은 걸리고 오답 예문은 걸리지 않아야 저장됩니다. 저장한 규칙은 기본 규칙과 함께 형광펜과 걸린 항목에 표시됩니다.
      </p>
      {state.status === 'loading' && <p className="muted">규칙을 불러오는 중…</p>}
      {state.status === 'error' && (
        <>
          <p role="alert" className="warn">
            {state.message}
          </p>
          <button type="button" onClick={retry}>
            다시 시도
          </button>
        </>
      )}
      {state.status === 'ready' && saved.length === 0 && <p className="muted">아직 만든 규칙이 없습니다.</p>}
      {saved.length > 0 && (
        <ul className="rule-list">
          {saved.map((rule) => (
            <li key={rule.id}>
              <p>
                <strong>{rule.name}</strong> <span className="muted">{rule.genre}</span>
                {rule.ownerId !== user?.uid && <span className="badge"> 공유받음</span>}
              </p>
              <p className="rx">
                <code>{rule.pattern}</code>
              </p>
              <p className="rule-prescription">{rule.prescription}</p>
              <p className="muted">
                정답: {rule.goodExample} · 오답: {rule.badExample}
              </p>
              {rule.ownerId === user?.uid && (
                <RuleSharing
                  rule={rule}
                  uid={user.uid}
                  onSaved={(next) => change((list) => list.map((item) => (item.id === next.id ? next : item)))}
                  onError={(text) => setMessage({ tone: 'warn', text })}
                />
              )}
              {rule.ownerId === user?.uid &&
                (confirmId === rule.id ? (
                  <div className="row" role="group" aria-label="규칙 삭제 확인">
                    <p>이 규칙을 지울까요?</p>
                    <button type="button" className="danger" onClick={() => void remove(rule)} disabled={removing === rule.id}>
                      {removing === rule.id ? '삭제 중…' : '삭제'}
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)} disabled={removing === rule.id}>
                      취소
                    </button>
                  </div>
                ) : (
                  <div className="row">
                    <button type="button" onClick={() => startEdit(rule)} aria-label={`${rule.name} 수정`}>
                      수정
                    </button>
                    <button type="button" onClick={() => setConfirmId(rule.id)} aria-label={`${rule.name} 삭제`}>
                      삭제
                    </button>
                  </div>
                ))}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(event) => void submit(event)}>
        <h3>{editing ? '규칙 고치기' : '새 규칙'}</h3>
        {editing && (
          <p className="muted">
            <strong>{editing.name}</strong> 규칙의 내용을 고칩니다. 저장하면 공유 설정은 그대로 두고 내용만 바뀝니다.
          </p>
        )}
        <label htmlFor="rule-name">규칙 이름</label>
        <input id="rule-name" value={draft.name} onChange={(event) => update({ name: event.target.value })} required />
        <label htmlFor="rule-pattern">정규식</label>
        <input
          id="rule-pattern"
          value={draft.pattern}
          placeholder="예: 또한,"
          onChange={(event) => update({ pattern: event.target.value })}
          required
        />
        <label htmlFor="rule-prescription">처방</label>
        <input
          id="rule-prescription"
          value={draft.prescription}
          placeholder="고칠 방법을 적습니다."
          onChange={(event) => update({ prescription: event.target.value })}
          required
        />
        <label htmlFor="rule-genre">규칙 장르</label>
        <select id="rule-genre" value={draft.genre} onChange={(event) => update({ genre: event.target.value as RuleGenre })}>
          {RULE_GENRES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <label htmlFor="rule-good">정답 예문</label>
        <input
          id="rule-good"
          value={draft.goodExample}
          placeholder="이 규칙에 걸려야 하는 문장"
          onChange={(event) => update({ goodExample: event.target.value })}
          required
        />
        <label htmlFor="rule-bad">오답 예문</label>
        <input
          id="rule-bad"
          value={draft.badExample}
          placeholder="이 규칙에 걸리지 않아야 하는 문장"
          onChange={(event) => update({ badExample: event.target.value })}
          required
        />
        <RulePreview pattern={draft.pattern} goodExample={draft.goodExample} badExample={draft.badExample} />
        {message && (
          <p role={message.tone === 'warn' ? 'alert' : 'status'} className={message.tone}>
            {message.text}
          </p>
        )}
        <div className="row">
          <button type="submit" className="primary" disabled={pending}>
            {pending ? '저장 중…' : editing ? '수정 저장' : '규칙 저장'}
          </button>
          {editing && (
            <button type="button" onClick={stopEdit} disabled={pending}>
              고치기 취소
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function RuleSharing({
  rule,
  uid,
  onSaved,
  onError,
}: {
  rule: RuleSetRecord;
  uid: string;
  onSaved: (next: RuleSetRecord) => void;
  onError: (message: string) => void;
}) {
  const repository = useRuleSetRepository();
  const [shared, setShared] = useState(rule.shared);
  const [emails, setEmails] = useState(rule.memberIds.join(', '));
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save(): Promise<void> {
    if (pending) return;
    setPending(true);
    setSaved(false);
    try {
      const members = emails
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      const next = await repository.update(uid, rule.id, editOf(rule, shared, members));
      onSaved(next);
      setSaved(true);
    } catch (caught) {
      onError(describeRuleSetError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="sharing">
      <label>
        <input type="checkbox" checked={shared} onChange={(event) => setShared(event.target.checked)} /> 공유
      </label>
      <label htmlFor={`rule-members-${rule.id}`}>공유할 이메일</label>
      <input
        id={`rule-members-${rule.id}`}
        value={emails}
        placeholder="member@example.com, other@example.com"
        onChange={(event) => setEmails(event.target.value)}
      />
      <button type="button" onClick={() => void save()} disabled={pending}>
        {pending ? '저장 중…' : '공유 설정 저장'}
      </button>
      {saved && <span role="status">공유 설정을 저장했습니다.</span>}
    </div>
  );
}
