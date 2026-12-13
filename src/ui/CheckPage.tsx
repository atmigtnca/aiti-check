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
        <section className="panel restored" role="status">
          <p>이전에 쓰던 글을 이어서 불러왔습니다. 이 브라우저에만 남아 있고 서버로 보내지 않습니다.</p>
          <button type="button" className="btn btn--secondary btn--sm" onClick={startFresh}>
            새로 시작
          </button>
        </section>
      )}
      <section className="panel panel--flat" aria-label="글 입력">
        <div className="panel-head">
          <h2 id="check-input-title">검사할 글</h2>
          {!firstVisit && <p className="panel-note">규칙으로 AI 티를 찾고, 고쳐 쓰기 프롬프트를 만듭니다. 검사는 브라우저 안에서만 돕니다.</p>}
        </div>
        <textarea
          id="check-text"
          aria-labelledby="check-input-title"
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
        <div className="input-actions">
          <label>
            장르{' '}
            <select value={state.genre} onChange={(e) => store.setGenre(e.target.value as Genre)}>
              {GENRES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={live ? 'btn btn--secondary' : 'btn btn--primary'}
            onClick={() => store.check()}
            disabled={!state.text.trim()}
          >
            검사
          </button>
          <span className="muted hint">Ctrl+Enter</span>
          {state.text.trim() === '' && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => store.setText(EXAMPLE_TEXT)}>
              예시 글 넣기
            </button>
          )}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => store.history.undo()} disabled={!state.canUndo}>
            되돌리기
          </button>
          {clearing ? (
            <div className="row confirm" role="group" aria-label="작업 비우기 확인">
              <p>입력한 글·결과·고친 글을 모두 비울까요? 되돌릴 수 없습니다.</p>
              <button type="button" className="btn btn--danger" onClick={startFresh}>
                비우기
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => setClearing(false)}>
                취소
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setClearing(true)} disabled={!hasWork}>
              모두 지우기
            </button>
          )}
        </div>
      </section>
      {state.result && state.stale && (
        <section className="panel stale" role="status">
          <p>검사한 뒤 글이 바뀌었습니다. 다시 검사하면 새 글에 맞는 결과·프롬프트·비교를 보여 줍니다.</p>
          <button type="button" className="btn btn--primary" onClick={() => store.check()}>
            다시 검사
          </button>
        </section>
      )}
      {live && counted && (
        <>
          <section className="panel panel--score score" data-testid="score">
            <div className="score-hero">
              <div>
                <p className="score-counts">점수</p>
                <div className="score-amount">
                  <span className="score-value">{counted.score.per100}</span>
                  <span className="score-unit">/ 100자</span>
                </div>
              </div>
              <div className="score-grade">
                <span className="score-grade-label">등급</span>
                <span className={`grade-badge grade-${counted.score.grade}`}>{counted.score.grade}</span>
              </div>
              <p className="score-line sr-only" role="status">
                점수 <strong>{counted.score.per100}</strong> / 100자 · 등급{' '}
                <strong className={`grade-${counted.score.grade}`}>{counted.score.grade}</strong> · 걸린 곳 {counted.spans.length}개
                {ignoredCount > 0 ? ` · 무시 ${ignoredCount}곳 뺌` : ''}
              </p>
              <p className="score-counts">
                걸린 곳 {counted.spans.length}개{ignoredCount > 0 ? ` · 무시 ${ignoredCount}곳 뺌` : ''}
              </p>
              <div className="score-actions">
                <ReportDownload result={live} ignored={state.ignored} />
              </div>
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
            <section className="panel panel--result" aria-labelledby="result-title">
              <div className="panel-head">
                <h2 id="result-title">형광펜 결과</h2>
              </div>
              <HighlightLegend />
              <Highlighter result={live} ignored={state.ignored} />
            </section>
            <section className="panel panel--hits" aria-labelledby="hits-title">
              <div className="panel-head">
                <h2 id="hits-title">걸린 항목</h2>
                <HitDigestCopy result={live} ignored={state.ignored} />
              </div>
              {repeated.length > 0 && (
                <div className="repeated" data-testid="repeated-rules">
                  <p>반복된 규칙</p>
                  <ul className="repeat-list">
                    {repeated.map((rule) => (
                      <li key={rule.ruleId} className="repeat-row">
                        <span>
                          <span className="rule-ref">
                            {rule.ruleId} {rule.name}
                          </span>{' '}
                          {rule.count}회
                        </span>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          aria-label={`${rule.ruleId} ${rule.name} 모두 무시`}
                          onClick={() => store.setIgnored(ignoringRule(state.ignored, live.spans, rule.ruleId))}
                        >
                          모두 무시
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <HitList result={live} ignored={state.ignored} />
              <IgnoredHits hidden={hiddenSpans(live, state.ignored)} />
            </section>
          </div>
          <PromptPanel state={state} />
          <section className="panel panel--quiet" aria-labelledby="save-heading">
            <div className="panel-head">
              <h2 id="save-heading">기록 저장</h2>
              <p className="panel-note">로그인한 계정에 이 검사와 원문을 저장합니다.</p>
            </div>
            <SavePanel result={counted} />
          </section>
        </>
      )}
      <ComparePanel state={state} />
    </>
  );
}
