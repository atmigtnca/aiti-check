import type { AnalysisState } from '../state/analysisStore';
import { useStore } from '../state/useAnalysisStore';

export function ComparePanel({ state }: { state: AnalysisState }) {
  const store = useStore();
  const c = state.comparison;
  return (
    <section className="card">
      <h2>전후 비교</h2>
      <textarea
        value={state.revised}
        onChange={(e) => store.setRevised(e.target.value)}
        rows={6}
        placeholder="AI가 고쳐 온 글을 붙여 넣으세요."
        aria-label="고친 글"
      />
      <button type="button" onClick={() => store.compareRevised()} disabled={!state.revised.trim() || !state.text.trim()}>
        비교
      </button>
      {c && (
        <div className="compare" data-testid="compare-result">
          <p>
            점수 {c.before.score.per100} → {c.after.score.per100} ({c.scoreDelta > 0 ? '+' : ''}
            {c.scoreDelta}) · 변경률 {c.changeRateEstimated ? '약 ' : ''}
            {Math.round(c.changeRate * 100)}%{' '}
            {c.changeLevel !== '정상' && <span className="warn">{c.changeLevel === '과윤문' ? '과윤문(50% 초과)' : '변경 많음(30% 초과)'}</span>}
          </p>
          <p>{c.improved ? <span className="good">개선</span> : <span className="warn">개선으로 보지 않음</span>}</p>
          {c.meaningChanges.length > 0 && (
            <p className="warn">의미 변경 의심: {c.meaningChanges.map((m) => `${m.kind} "${m.original}"`).join(', ')}</p>
          )}
          {c.newRestoreTells.length > 0 && (
            <p className="warn">새로 생긴 AI 티: {c.newRestoreTells.map((t) => `${t.text}(${t.ruleId})`).join(', ')}</p>
          )}
          <p>줄어든 항목: {c.reduced.map((d) => `${d.ruleId} ${d.before}→${d.after}`).join(', ') || '없음'}</p>
          <p>새로 생긴 항목: {c.added.map((d) => `${d.ruleId} ${d.before}→${d.after}`).join(', ') || '없음'}</p>
        </div>
      )}
    </section>
  );
}
