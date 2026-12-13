import { type FormEvent, useRef, useState } from 'react';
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
import { PATTERN_SNIPPETS, insertPatternSnippet } from '../rules/patternSnippets';
import { describeRuleSetError } from '../rules/ruleSetRepository';
import { filterRuleSets } from '../rules/ruleSetSearch';
import { memberEmails, RuleShareError } from '../rules/ruleSharing';
import { useRuleSetRepository } from '../rules/useRuleSets';
import { LoadFailure } from './LoadFailure';
import { RulePreview } from './RulePreview';
import { SearchText } from './SearchText';
import { useToast } from './toast';

const EMPTY_DRAFT: RuleSetDraft = {
  name: '',
  pattern: '',
  prescription: '',
  genre: '전체',
  goodExample: '',
  badExample: '',
};

const NO_RULES: RuleSetRecord[] = [];

const RULE_FIND_THRESHOLD = 4;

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
  const { notify } = useToast();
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
  const [savedId, setSavedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const patternInput = useRef<HTMLInputElement>(null);
  const saved = state.status === 'ready' ? state.value : NO_RULES;
  const visible = filterRuleSets(saved, query);
  const searching = query.trim() !== '';

  const update = (patch: Partial<RuleSetDraft>): void => setDraft({ ...draft, ...patch });

  function revealSaved(id: string): void {
    setQuery('');
    setSavedId(id);
  }

  function insertSnippet(snippet: string): void {
    const input = patternInput.current;
    const next = insertPatternSnippet(draft.pattern, snippet, input?.selectionStart ?? draft.pattern.length, input?.selectionEnd ?? draft.pattern.length);
    update({ pattern: next.pattern });
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(next.caret, next.caret);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true);
    setMessage(null);
    try {
      if (editing) {
        const updated = await repository.update(user.uid, editing.id, editFromRule(editing, draft));
        change((list) => list.map((item) => (item.id === updated.id ? updated : item)));
        revealSaved(updated.id);
        setEditing(null);
        setDraft(EMPTY_DRAFT);
        notify('규칙을 고쳤습니다. 다음 검사부터 바뀐 규칙이 적용됩니다.');
      } else {
        const created = await repository.create(user.uid, draft);
        change((list) => [created, ...list.filter((item) => item.id !== created.id)]);
        revealSaved(created.id);
        setDraft(EMPTY_DRAFT);
        notify('규칙을 저장했습니다. 다음 검사부터 함께 적용됩니다.');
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
      if (savedId === rule.id) setSavedId(null);
      setConfirmId(null);
      notify('규칙을 삭제했습니다.');
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeRuleSetError(caught) });
    } finally {
      setRemoving(null);
    }
  }

  function startEdit(rule: RuleSetRecord): void {
    setEditing(rule);
    setSavedId(null);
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
    <section className="panel panel--flat" aria-labelledby="user-rules-title">
      <h2 id="user-rules-title">내 규칙</h2>
      <p className="muted">
        정규식을 직접 만들어 검사에 더합니다. 정답 예문은 걸리고 오답 예문은 걸리지 않아야 저장됩니다. 저장한 규칙은 기본 규칙과 함께 형광펜과 걸린 항목에 표시됩니다.
      </p>
      {state.status === 'loading' && <p className="muted">규칙을 불러오는 중…</p>}
      {state.status === 'error' && <LoadFailure message={state.message} code={state.code} onRetry={retry} />}
      {state.status === 'ready' && saved.length === 0 && <p className="muted">아직 만든 규칙이 없습니다.</p>}
      {saved.length > RULE_FIND_THRESHOLD && (
        <div className="row">
          <label htmlFor="user-rule-search">내 규칙 찾기</label>
          <input
            id="user-rule-search"
            type="search"
            value={query}
            placeholder="이름·정규식·처방에 있는 말"
            onChange={(event) => setQuery(event.target.value)}
          />
          {searching && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setQuery('')}>
              찾기 지우기
            </button>
          )}
        </div>
      )}
      {saved.length > 0 && visible.length < saved.length && (
        <p className="muted" aria-live="polite">
          규칙 {saved.length}개 중 {visible.length}개
        </p>
      )}
      {saved.length > 0 && visible.length === 0 && (
        <p className="muted">‘{query.trim()}’에 맞는 규칙이 없습니다. 이름·정규식·처방에 있는 말로 찾아보세요.</p>
      )}
      {visible.length > 0 && (
        <ul className="rule-list" aria-label="내 규칙 목록">
          {visible.map((rule) => (
            <li key={rule.id}>
              <p>
                <strong>
                  <SearchText text={rule.name} query={query} />
                </strong>{' '}
                <span className="muted">{rule.genre}</span>
                {rule.ownerId !== user?.uid && <span className="badge"> 공유받음</span>}
                {rule.id === savedId && <span className="badge"> 방금 저장</span>}
              </p>
              <p className="rx">
                <code>
                  <SearchText text={rule.pattern} query={query} />
                </code>
              </p>
              <p className="rule-prescription">{rule.prescription}</p>
              <p className="muted">
                정답: {rule.goodExample} · 오답: {rule.badExample}
              </p>
              {rule.ownerId === user?.uid && (
                <RuleSharing
                  rule={rule}
                  uid={user.uid}
                  ownerEmail={user.email}
                  onSaved={(next) => change((list) => list.map((item) => (item.id === next.id ? next : item)))}
                  onError={(text) => setMessage({ tone: 'warn', text })}
                />
              )}
              {rule.ownerId === user?.uid &&
                (confirmId === rule.id ? (
                  <div className="row" role="group" aria-label="규칙 삭제 확인">
                    <p>이 규칙을 지울까요?</p>
                    <button type="button" className="btn btn--danger-solid btn--sm" onClick={() => void remove(rule)} disabled={removing === rule.id}>
                      {removing === rule.id ? '삭제 중…' : '삭제'}
                    </button>
                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => setConfirmId(null)} disabled={removing === rule.id}>
                      취소
                    </button>
                  </div>
                ) : (
                  <div className="row">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => startEdit(rule)} aria-label={`${rule.name} 수정`}>
                      수정
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmId(rule.id)} aria-label={`${rule.name} 삭제`}>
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
          ref={patternInput}
          value={draft.pattern}
          placeholder="예: 또한,"
          onChange={(event) => update({ pattern: event.target.value })}
          required
        />
        <div className="row" role="group" aria-label="조각 넣기">
          {PATTERN_SNIPPETS.map((snippet) => (
            <button key={snippet.label} type="button" className="btn btn--secondary btn--sm" title={snippet.hint} onClick={() => insertSnippet(snippet.text)}>
              {snippet.label}
            </button>
          ))}
        </div>
        <label htmlFor="rule-prescription">처방</label>
        <input
          id="rule-prescription"
          value={draft.prescription}
          placeholder="고칠 방법을 적습니다."
          onChange={(event) => update({ prescription: event.target.value })}
          required
        />
        <label htmlFor="rule-set-genre">규칙 장르</label>
        <select id="rule-set-genre" value={draft.genre} onChange={(event) => update({ genre: event.target.value as RuleGenre })}>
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
          <button type="submit" className="btn btn--primary" disabled={pending}>
            {pending ? '저장 중…' : editing ? '수정 저장' : '규칙 저장'}
          </button>
          {editing && (
            <button type="button" className="btn btn--secondary" onClick={stopEdit} disabled={pending}>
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
  ownerEmail,
  onSaved,
  onError,
}: {
  rule: RuleSetRecord;
  uid: string;
  ownerEmail: string | null;
  onSaved: (next: RuleSetRecord) => void;
  onError: (message: string) => void;
}) {
  const repository = useRuleSetRepository();
  const { notify } = useToast();
  const [shared, setShared] = useState(rule.shared);
  const [emails, setEmails] = useState(rule.memberIds.join(', '));
  const [pending, setPending] = useState(false);

  async function save(): Promise<void> {
    if (pending) return;
    setPending(true);
    try {
      const members = memberEmails(emails, ownerEmail);
      const next = await repository.update(uid, rule.id, editOf(rule, shared, members));
      onSaved(next);
      notify('공유 설정을 저장했습니다.');
    } catch (caught) {
      onError(caught instanceof RuleShareError ? caught.message : describeRuleSetError(caught));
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
      <button type="button" className="btn btn--secondary btn--sm" onClick={() => void save()} disabled={pending}>
        {pending ? '저장 중…' : '공유 설정 저장'}
      </button>
    </div>
  );
}
