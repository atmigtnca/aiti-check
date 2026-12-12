import { GENRES, type Genre } from '../engine/types';
import { useAnalysisState, useStore } from '../state/useAnalysisStore';
import { ComparePanel } from './ComparePanel';
import { Highlighter } from './Highlighter';
import { HitList } from './HitList';
import { PromptPanel } from './PromptPanel';
import { SavePanel } from './SavePanel';

export function CheckPage() {
  const store = useStore();
  const state = useAnalysisState();
  const r = state.result;
  return (
    <>
      <section className="card">
        <p className="muted">한국어 글의 AI 티를 규칙으로 찾고, 고쳐 쓰기 프롬프트를 만듭니다. 검사는 브라우저 안에서만 돕니다.</p>
        <textarea value={state.text} onChange={(e) => store.setText(e.target.value)} rows={10} placeholder="검사할 글을 붙여 넣으세요." aria-label="검사할 글" />
        <div className="row">
          <label>
            장르{' '}
            <select value={state.genre} onChange={(e) => store.setGenre(e.target.value as Genre)}>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <button type="button" className="primary" onClick={() => store.check()} disabled={!state.text.trim()}>
            검사
          </button>
          <button type="button" onClick={() => store.history.undo()} disabled={!state.canUndo}>
            되돌리기
          </button>
        </div>
      </section>
      <section className="card">
        <h2>기록</h2>
        <SavePanel result={r} />
      </section>
      {r && (
        <>
          <section className="card score" data-testid="score">
            점수 <strong>{r.score.per100}</strong> / 100자 · 등급 <strong className={`grade-${r.score.grade}`}>{r.score.grade}</strong> · 걸린 곳 {r.spans.length}개
            {r.warnings.length > 0 && (
              <ul className="warnings">
                {r.warnings.map((w) => (
                  <li key={w.id}>
                    {w.name}: {w.message}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="grid">
            <section className="card">
              <h2>결과</h2>
              <Highlighter result={r} ignored={state.ignored} />
            </section>
            <section className="card">
              <h2>걸린 항목</h2>
              <HitList result={r} ignored={state.ignored} />
            </section>
          </div>
          <PromptPanel state={state} />
        </>
      )}
      <ComparePanel state={state} />
    </>
  );
}
