import { prioritySentences } from '../engine/priority';
import { repeatedRules } from '../engine/ruleFrequency';
import { GENRES, type Genre, type Span } from '../engine/types';
import { hiddenSpans, ignoringRule, visibleResult } from '../engine/ignored';
import { MAX_TEXT_LENGTH } from '../history/checkModel';
import { clearDraft } from '../state/draftStorage';
import { useEffect, useMemo, useState } from 'react';
import { useAnalysisState, useStore } from '../state/useAnalysisStore';
import { ComparePanel } from './ComparePanel';
import { Highlighter } from './Highlighter';
import { HighlightLegend } from './HighlightLegend';
import { HitDigestCopy } from './HitDigestCopy';
import { HitList } from './HitList';
import { IgnoredHits } from './IgnoredHits';
import { PriorityList } from './PriorityList';
import { PromptPanel } from './PromptPanel';
import { ReportDownload } from './ReportDownload';
import { SavePanel } from './SavePanel';
import { ScoreExplainer } from './ScoreExplainer';
import { useUserRules } from '../rules/useUserRules';
import { FirstVisitIntro } from './FirstVisitIntro';
import { useDocumentTitle } from './documentTitle';
import './first-visit.css';
import { useProfile } from '../profile/useProfile';

const EXAMPLE_TEXT = '이 문제에 있어 가장 중요한 것은 효율성이다. 또한, 이를 통해 우리는 결론적으로 더 나은 결과를 얻을 수 있다.';

export function CheckPage() {
  useDocumentTitle(null);
  const store = useStore();
  const state = useAnalysisState();
  const userRules = useUserRules();
  const profile = useProfile();
  const [appliedDefaults, setAppliedDefaults] = useState(false);
  useEffect(() => {
    store.setRules(userRules);
  }, [store, userRules]);
  useEffect(() => {
    if (appliedDefaults || profile.state.status !== 'ready' || state.text !== '') return;
    setAppliedDefaults(true);
    if (state.genre !== profile.state.value.defaultGenre) store.setGenre(profile.state.value.defaultGenre);
    if (state.target !== profile.state.value.defaultTarget) store.setTarget(profile.state.value.defaultTarget);
  }, [appliedDefaults, profile.state, state.text, state.genre, state.target, store]);
  const live = state.result && !state.stale ? state.result : null;
  const counted = useMemo(() => (live ? visibleResult(live, state.ignored) : null), [live, state.ignored]);
  const ignoredCount = live && counted ? live.spans.length - counted.spans.length : 0;
  const repeated = counted ? repeatedRules(counted.spans) : [];
  const priorities = live ? prioritySentences(live, state.ignored, Number.POSITIVE_INFINITY) : [];
  const spansBySentence = new Map<number, Span[]>();
  if (live) {
    for (const sentence of live.doc.sentences()) spansBySentence.set(sentence.index, sentence.spans());
  }
  const [clearing, setClearing] = useState(false);
  const startFresh = () => {
    clearDraft(window.localStorage);
    store.clearAll();
    setClearing(false);
  };
  const hasWork = state.text.trim() !== '' || state.result !== null || state.revised.trim() !== '';
  const firstVisit = !hasWork && !state.restoredDraft;
  return (
    <>
      {firstVisit && <FirstVisitIntro />}
      {state.restoredDraft && (
        <section className="card restored" role="status">
          <p>이전에 쓰던 글을 이어서 불러왔습니다. 이 브라우저에만 남아 있고 서버로 보내지 않습니다.</p>
          <button type="button" onClick={startFresh}>
            새로 시작
          </button>
        </section>
      )}
      <section className="card">
        {!firstVisit && (
          <p className="muted">한국어 글의 AI 티를 규칙으로 찾고, 고쳐 쓰기 프롬프트를 만듭니다. 검사는 브라우저 안에서만 돕니다.</p>
        )}
        <label className="field-label" htmlFor="check-text">
          검사할 글
        </label>
        <textarea
          id="check-text"
          value={state.text}
          onChange={(e) => store.setText(e.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              if (state.text.trim()) store.check();
            }
          }}
          rows={10}
          placeholder="검사할 글을 붙여 넣으세요."
        />
        <p className={`muted char-count${state.text.length > MAX_TEXT_LENGTH ? ' warn' : ''}`} aria-live="polite">
          {state.text.length.toLocaleString('en-US')}자 · 저장 한도 {MAX_TEXT_LENGTH.toLocaleString('en-US')}자
        </p>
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
          <span className="muted hint">Ctrl+Enter</span>
          {state.text.trim() === '' && (
            <button type="button" onClick={() => store.setText(EXAMPLE_TEXT)}>
              예시 글 넣기
            </button>
          )}
          <button type="button" onClick={() => store.history.undo()} disabled={!state.canUndo}>
            되돌리기
          </button>
          {clearing ? (
            <div className="row confirm" role="group" aria-label="작업 비우기 확인">
              <p>입력한 글·결과·고친 글을 모두 비울까요? 되돌릴 수 없습니다.</p>
              <button type="button" className="danger" onClick={startFresh}>
                비우기
              </button>
              <button type="button" onClick={() => setClearing(false)}>
                취소
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setClearing(true)} disabled={!hasWork}>
              모두 지우기
            </button>
          )}
        </div>
      </section>
      {state.result && state.stale && (
        <section className="card stale" role="status">
          <p>검사한 뒤 글이 바뀌었습니다. 다시 검사하면 새 글에 맞는 결과·프롬프트·비교를 보여 줍니다.</p>
          <button type="button" className="primary" onClick={() => store.check()}>
            다시 검사
          </button>
        </section>
      )}
      <section className="card">
        <h2>기록</h2>
        <SavePanel result={counted} />
      </section>
      {live && counted && (
        <>
          <section className="card score" data-testid="score">
            <div className="row spread score-row">
              <p className="score-line" role="status">
                점수 <strong>{counted.score.per100}</strong> / 100자 · 등급 <strong className={`grade-${counted.score.grade}`}>{counted.score.grade}</strong> · 걸린 곳{' '}
                {counted.spans.length}개{ignoredCount > 0 ? ` · 무시 ${ignoredCount}곳 뺌` : ''}
              </p>
              <ReportDownload result={live} ignored={state.ignored} />
            </div>
            <ScoreExplainer result={counted} all={live} />
            <PriorityList sentences={priorities} spansBySentence={spansBySentence} target={state.target} intensity={state.intensity} />
            {live.warnings.length > 0 && (
              <ul className="warnings">
                {live.warnings.map((w) => (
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
              <HighlightLegend />
              <Highlighter result={live} ignored={state.ignored} />
            </section>
            <section className="card">
              <div className="row spread">
                <h2>걸린 항목</h2>
                <HitDigestCopy result={live} ignored={state.ignored} />
              </div>
              {repeated.length > 0 && (
                <p className="muted" data-testid="repeated-rules">
                  반복된 규칙:{' '}
                  {repeated.map((rule, index) => (
                    <span key={rule.ruleId}>
                      {index > 0 ? ' · ' : ''}
                      {rule.ruleId} {rule.name} {rule.count}회{' '}
                      <button
                        type="button"
                        className="link"
                        aria-label={`${rule.ruleId} ${rule.name} 모두 무시`}
                        onClick={() => store.setIgnored(ignoringRule(state.ignored, live.spans, rule.ruleId))}
                      >
                        모두 무시
                      </button>
                    </span>
                  ))}
                </p>
              )}
              <HitList result={live} ignored={state.ignored} />
              <IgnoredHits hidden={hiddenSpans(live, state.ignored)} />
            </section>
          </div>
          <PromptPanel state={state} />
        </>
      )}
      <ComparePanel state={state} />
    </>
  );
}
