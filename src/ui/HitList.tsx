import { useMemo, useState } from 'react';
import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { ToggleIgnoreCommand } from '../state/commands';
import { useStore } from '../state/useAnalysisStore';
import { flashOnce, hitId, markId } from './markAnchor';
import {
  collectHits,
  EVERY_HIT,
  type HitFilter,
  isNarrowed,
  type LevelChoice,
  levelTotals,
  normalizeFilter,
  ruleTotals,
  selectHits,
} from './hitFilter';
import { HitRow } from './HitRow';
import './hit-filter.css';

export function HitList({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const store = useStore();
  const [filter, setFilter] = useState<HitFilter>(EVERY_HIT);
  const entries = useMemo(() => collectHits(result, ignored), [result, ignored]);
  const active = normalizeFilter(filter, entries);
  const shown = selectHits(entries, active);
  const rules = useMemo(() => ruleTotals(entries), [entries]);
  const levels = levelTotals(entries);
  const remaining = levels.priority + levels.conditional;
  const hidden = entries.length - remaining;
  const shownRemaining = shown.filter((entry) => !entry.ignored).length;

  const jump = (span: Span, sentence: number) => {
    const target = document.getElementById(markId(span)) ?? document.getElementById(`sentence-${sentence}`);
    flashOnce(target);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (!entries.length) return <p className="muted">걸린 곳이 없습니다.</p>;

  return (
    <>
      <div className="hit-filter" data-testid="hit-filter">
        {rules.length > 1 && (
          <label>
            규칙{' '}
            <select
              value={active.ruleId ?? ''}
              onChange={(event) => setFilter({ ...active, ruleId: event.target.value || null })}
            >
              <option value="">전체 규칙 {remaining}곳</option>
              {rules.map((rule) => (
                <option key={rule.ruleId} value={rule.ruleId}>
                  {rule.ruleId} {rule.name} · {rule.remaining}곳
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          수준{' '}
          <select
            value={active.level}
            onChange={(event) => setFilter({ ...active, level: event.target.value as LevelChoice })}
          >
            <option value="all">전체 {remaining}곳</option>
            <option value="priority">우선 {levels.priority}곳</option>
            <option value="conditional">조건부 {levels.conditional}곳</option>
          </select>
        </label>
        {hidden > 0 && (
          <label>
            <input
              type="checkbox"
              checked={active.hideIgnored}
              onChange={(event) => setFilter({ ...active, hideIgnored: event.target.checked })}
            />{' '}
            무시한 지적 숨기기
          </label>
        )}
      </div>
      <p className="muted hit-filter-summary" aria-live="polite" data-testid="hit-filter-summary">
        남은 지적 {remaining}곳
        {hidden > 0 ? ` · 무시 ${hidden}곳` : ''}
        {isNarrowed(active) ? ` · 지금 조건 ${shownRemaining}곳` : ''}
      </p>
      {shown.length === 0 ? (
        <p className="muted hit-filter-empty" data-testid="hit-filter-empty">
          이 조건에 맞는 지적이 없습니다.{' '}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setFilter(EVERY_HIT)}>
            조건 지우기
          </button>
        </p>
      ) : (
        <ol className="hits">
          {shown.map((entry) => {
            const off = entry.ignored;
            const toggle = () => store.history.run(new ToggleIgnoreCommand(store, entry.key));
            return (
              <HitRow
                key={entry.key}
                anchorId={hitId(entry.span)}
                sentence={entry.sentence}
                sentenceText={entry.sentenceText}
                span={entry.span}
                ignored={off}
                onJump={() => jump(entry.span, entry.sentence)}
                action={
                  <button type="button" className={off ? 'btn btn--ghost btn--sm' : 'btn btn--secondary btn--sm'} onClick={toggle}>
                    {off ? '되살리기' : '무시'}
                  </button>
                }
              />
            );
          })}
        </ol>
      )}
    </>
  );
}
