import { useMemo, useState } from 'react';
import { useAuthState } from '../auth/useAuth';
import { useSearchParams } from 'react-router-dom';
import { GENRES, type Genre } from '../engine/types';
import { type RuleKindFilter, ruleCatalog, searchRules } from '../engine/rules/catalog';
import { useDocumentTitle } from './documentTitle';
import { UserRulesPanel } from './UserRulesPanel';
import { useClipboard } from './useClipboard';

const KIND_FILTERS: RuleKindFilter[] = ['전체', '패턴', '어휘'];

export function RulesPage() {
  useDocumentTitle('검사 규칙');
  const [params] = useSearchParams();
  const [query, setQuery] = useState(() => params.get('rule') ?? '');
  const [kind, setKind] = useState<RuleKindFilter>('전체');
  const [genre, setGenre] = useState<Genre>('일반');
  const { status: copyStatus, copy } = useClipboard();
  const { user } = useAuthState();
  const rules = useMemo(() => ruleCatalog(genre), [genre]);
  const shown = useMemo(() => searchRules(rules, query, kind), [rules, query, kind]);
  const patternCount = rules.filter((rule) => rule.kind === '패턴').length;

  return (
    <>
      {user && <UserRulesPanel />}
      <section className="card">
      <h2>검사 규칙</h2>
      <p className="muted">
        패턴 {patternCount}개와 어휘 {rules.length - patternCount}개로 글을 검사합니다. 처방은 장르에 따라 달라지며, 장르를 고르면 그 장르의 처방을 보여 줍니다.
      </p>
      <div className="row">
        <label htmlFor="rule-search">규칙 찾기</label>
        <input
          id="rule-search"
          type="search"
          value={query}
          placeholder="이름·번호·처방으로 찾기"
          onChange={(event) => setQuery(event.target.value)}
        />
        <label htmlFor="rule-kind">종류</label>
        <select id="rule-kind" value={kind} onChange={(event) => setKind(event.target.value as RuleKindFilter)}>
          {KIND_FILTERS.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <label htmlFor="rule-genre">장르</label>
        <select id="rule-genre" value={genre} onChange={(event) => setGenre(event.target.value as Genre)}>
          {GENRES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
      <p className="muted" aria-live="polite">
        보이는 규칙 {shown.length}개
      </p>
      {copyStatus && (
        <p role={copyStatus.tone === 'warn' ? 'alert' : 'status'} className={copyStatus.tone}>
          {copyStatus.text}
        </p>
      )}
      {shown.length === 0 ? (
        <p className="muted">맞는 규칙이 없습니다. 다른 말로 찾아보세요.</p>
      ) : (
        <ul className="rule-list">
          {shown.map((rule) => (
            <li key={rule.id}>
              <p>
                <strong>{rule.id}</strong> {rule.name} <span className="muted">{rule.kind} · {rule.level}</span>
              </p>
               <p className="rule-prescription">{rule.prescription}</p>
               {rule.skipGenres.length > 0 && <p className="muted">건너뛰는 장르: {rule.skipGenres.join(', ')}</p>}
               <button
                 type="button"
                 onClick={() =>
                   void copy(`[${rule.id}] ${rule.name}\n${rule.prescription}`, {
                     done: '규칙 처방을 복사했습니다.',
                     failed: '복사하지 못했습니다. 처방을 직접 선택해 복사해 주세요.',
                   })
                 }
               >
                 처방 복사
               </button>
            </li>
          ))}
        </ul>
      )}
      </section>
    </>
  );
}
