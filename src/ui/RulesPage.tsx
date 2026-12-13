import { useMemo, useState } from 'react';
import { CopyIcon } from './icons';
import { useAuthState } from '../auth/useAuth';
import { useSearchParams } from 'react-router-dom';
import { GENRES, type Genre } from '../engine/types';
import { RULE_WINDOW_SIZE, type RuleKindFilter, ruleCatalog, ruleWindow, searchRules } from '../engine/rules/catalog';
import { describeCheckError } from '../history/checkRepository';
import { useLoadable } from '../history/useLoadable';
import { useCheckRepository } from '../history/useChecks';
import { historyRuleTally } from '../rules/historyRules';
import { NO_RULE_HITS, ruleHitCounts, rulesWithHits, totalHits } from '../rules/ruleHits';
import { useAnalysisState } from '../state/useAnalysisStore';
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
  const [limit, setLimit] = useState(() => (params.get('rule') ? Number.MAX_SAFE_INTEGER : RULE_WINDOW_SIZE));
  const [onlyHits, setOnlyHits] = useState(false);
  const { copy } = useClipboard();
  const { user } = useAuthState();
  const analysis = useAnalysisState();
  const checks = useCheckRepository();
  const records = useLoadable(user ? () => checks.list(user.uid) : null, [checks, user], describeCheckError);
  const history = records.state.status === 'ready' ? historyRuleTally(records.state.value) : null;
  const live = analysis.result && !analysis.stale ? analysis.result : null;
  const counts = useMemo(() => (live ? ruleHitCounts(live.spans) : NO_RULE_HITS), [live]);
  const rules = useMemo(() => ruleCatalog(genre), [genre]);
  const shown = useMemo(() => searchRules(rules, query, kind), [rules, query, kind]);
  const scoped = onlyHits ? rulesWithHits(shown, counts) : shown;
  const { visible, remaining } = ruleWindow(scoped, limit);
  const patternCount = rules.filter((rule) => rule.kind === '패턴').length;

  const narrow = (change: () => void): void => {
    change();
    setLimit(RULE_WINDOW_SIZE);
  };

  return (
    <>
      {user && <UserRulesPanel />}
      <section className="panel panel--flat" aria-labelledby="rules-title">
        <div className="panel-head">
          <h2 id="rules-title">검사 규칙</h2>
          <p className="panel-note">
            패턴 {patternCount}개와 어휘 {rules.length - patternCount}개로 글을 검사합니다. 처방은 장르에 따라 달라지며, 장르를 고르면 그 장르의 처방을 보여 줍니다.
          </p>
        </div>
        <div className="rule-filters">
          <label htmlFor="rule-search">규칙 찾기</label>
          <input
            id="rule-search"
            type="search"
            value={query}
            placeholder="이름·번호·처방으로 찾기"
            onChange={(event) => narrow(() => setQuery(event.target.value))}
          />
          <label htmlFor="rule-kind">종류</label>
          <select id="rule-kind" value={kind} onChange={(event) => narrow(() => setKind(event.target.value as RuleKindFilter))}>
            {KIND_FILTERS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <label htmlFor="rule-genre">장르</label>
          <select id="rule-genre" value={genre} onChange={(event) => narrow(() => setGenre(event.target.value as Genre))}>
            {GENRES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        {live && counts.size > 0 && (
          <div className="row">
            <p className="muted" data-testid="live-rule-hits">지금 검사한 글에서 규칙 {counts.size}개가 {totalHits(counts)}번 걸렸습니다.</p>
            <label>
              <input type="checkbox" checked={onlyHits} onChange={() => narrow(() => setOnlyHits(!onlyHits))} />
              걸린 규칙만 보기
            </label>
          </div>
        )}
        {history && history.rules.length > 0 && (
          <div className="rule-history" data-testid="history-rules">
            <p className="muted">저장한 기록에서 자주 걸린 규칙</p>
            <div className="row">
              {history.rules.map((rule) => (
                <button key={rule.ruleId} type="button" className="btn btn--ghost btn--sm" onClick={() => narrow(() => setQuery(rule.ruleId))}>
                  {rule.ruleId} {rule.name} · {rule.count}회
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="muted rule-count" aria-live="polite">
          보이는 규칙 {scoped.length}개{remaining > 0 ? ` 중 ${visible.length}개 표시` : ''}
        </p>
        {scoped.length === 0 ? (
          <p className="muted">
            {shown.length === 0 ? '맞는 규칙이 없습니다. 다른 말로 찾아보세요.' : '지금 글에 걸린 규칙이 고른 조건에 없습니다. 종류나 장르를 바꿔 보세요.'}
          </p>
        ) : (
          <ul className="rule-list">
            {visible.map((rule) => (
              <li key={rule.id}>
                <div className="rule-head">
                  <p>
                    <strong>{rule.id}</strong> {rule.name} <span className="rule-meta">{rule.kind} · {rule.level}</span>
                  </p>
                  <div className="rule-badges">
                    {(counts.get(rule.id) ?? 0) > 0 && <span className="badge">내 글 {counts.get(rule.id)}회</span>}
                    {history && (history.counts.get(rule.id) ?? 0) > 0 && <span className="badge">기록 {history.counts.get(rule.id)}회</span>}
                  </div>
                </div>
                <p className="rule-prescription">{rule.prescription}</p>
                {rule.skipGenres.length > 0 && <p className="muted rule-meta">건너뛰는 장르: {rule.skipGenres.join(', ')}</p>}
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    void copy(`[${rule.id}] ${rule.name}\n${rule.prescription}`, {
                      done: '규칙 처방을 복사했습니다.',
                      failed: '복사하지 못했습니다. 처방을 직접 선택해 복사해 주세요.',
                    })
                  }
                >
                  <CopyIcon size={15} />
                  처방 복사
                </button>
              </li>
            ))}
          </ul>
        )}
        {remaining > 0 && (
          <button type="button" className="btn btn--secondary rule-more" onClick={() => setLimit((current) => current + RULE_WINDOW_SIZE)}>
            남은 규칙 {remaining}개 더 보기
          </button>
        )}
      </section>
    </>
  );
}
